import { ref } from 'vue';
import { EventEmitter } from 'eventemitter3';
import _ from 'lodash';
import * as lru from 'lru-cache';
import objhash from 'object-hash';

export interface Pagination<T> {
    by: T;
    pageSize: number;
    total?: number;

    pageIndex?: T extends 'index' ? number | undefined : never;
    pageAnchor?: T extends 'anchor' ? (string | number | Date) | (string | number | Date)[] | undefined : never;
}

export abstract class SmartRepository<T extends { _id: string | number | Date }> extends EventEmitter {

    static unMarshal(input?: string) {
        const repo = Reflect.construct(this, []) as SmartRepository<any>;

        if (!input) {
            return repo;
        }

        const { views, cache } = JSON.parse(input);
        repo.views = views;
        repo.lru.load(cache);

        return repo;
    }

    protected views: {
        [k: string]: {
            filter: object,
            sort: [keyof T, 'asc' | 'desc'][],
            pagination: Pagination<unknown>,
            collection: T['_id'][],
            loading?: boolean;
            bottomReached?: boolean;
            error?: unknown;
        }
    } = {};

    protected lru = new lru.LRUCache({ max: 1000 });

    abstract fetch<F extends object>(filter: F, sort: [keyof T, 'asc' | 'desc'][], pagination: Pagination<unknown>): Promise<T[]>;

    reIndex(records: T[]) {
        for (const x of records) {
            this.lru.set(x._id, x);
        }
    }

    hydrate(collection: T['_id'][]) {
        return collection.map((x) => this.lru.get(x)).filter(Boolean);
    }

    protected ensureView(filter: object = {}, sort: [keyof T, 'asc' | 'desc'][] = []) {
        const viewId = this.viewSignatureOf(filter, sort);

        if (!this.views[viewId]) {
            this.views[viewId] = {
                filter, sort,
                pagination: { by: 'index', pageSize: 20 },
                collection: [], loading: false, bottomReached: false
            };
        }

        return this.views[viewId];
    }

    updateView(filter: object, sort: [keyof T, 'asc' | 'desc'][], pagination: Pagination<unknown>, records: T[]) {
        const viewId = this.viewSignatureOf(filter, sort);

        const collection = _.map(records, '_id');

        this.reIndex(records);

        if (!this.views[viewId]) {
            const view = this.ensureView(filter, sort);
            view.collection = collection;
            view.pagination = pagination
            this.emit('updated', viewId, view);

            return view;
        }

        const current = this.views[viewId];
        const curCollection = current.collection;
        const filtered = collection.filter((x) => !curCollection.includes(x));
        do {
            if (pagination.by === 'anchor') {
                if (pagination.pageAnchor) {
                    curCollection.push(...filtered);
                } else {
                    curCollection.unshift(...filtered);
                }
            } else if (pagination.by === 'index') {
                if (pagination.pageIndex === 0 || pagination.pageIndex === undefined || pagination.pageIndex === 1) {
                    const curFirstIdentifier = curCollection[0];
                    const dIdx = filtered.indexOf(curFirstIdentifier);
                    if (dIdx !== -1) {
                        filtered.splice(0, dIdx + 1);
                    }
                    curCollection.unshift(...filtered);

                    break;
                }

                const curLastIdentifier = curCollection[curCollection.length - 1];
                const dIdx = collection.indexOf(curLastIdentifier);
                if (dIdx !== -1) {
                    filtered.splice(dIdx);
                }
                curCollection.push(...filtered);

                break;
            } else {
                const curFirstIdentifier = curCollection[0];
                const dIdx = filtered.indexOf(curFirstIdentifier);
                if (dIdx !== -1) {
                    filtered.splice(0, dIdx + 1);
                }
                curCollection.unshift(...filtered);

                break;
            }
        } while (false);

        Object.assign(current.pagination, pagination);
        if (filtered.length) {
            this.emit('updated', viewId, this.views[viewId]);
        }

        return current;
    }

    viewSignatureOf(filter: object = {}, sort: [keyof T, 'asc' | 'desc'][] = []) {
        return objhash({ filter, sort }, { algorithm: 'md5', encoding: 'hex', ignoreUnknown: true });
    }

    async load(opts?: {
        filter?: object,
        sort?: [keyof T, 'asc' | 'desc'][],
        pagination?: Pagination<unknown>
    }) {
        const filter = opts?.filter || {};
        const sort = opts?.sort || [];
        const pagination = opts?.pagination || ({ by: 'index', pageSize: 20 } as const);

        const sig = this.viewSignatureOf(filter, sort);
        const view = this.ensureView(filter, sort);
        if (view) {
            view.loading = true;
        }
        this.emit('loading', sig, true, view);
        const r = await this.fetch(filter, sort, pagination).catch((err) => {
            if (view) {
                view.loading = false;
            }
            this.emit('loading', sig, false, view);
            this.emit('error', sig, err);

            return Promise.reject(err);
        });

        this.updateView(filter, sort, pagination, r);
        if (!r.length) {
            view.bottomReached = true;
        }
        this.emit('loading', sig, false, view);

        this.emit('checkpoint', sig, view);

        return r;
    }

    marshal() {
        return JSON.stringify({
            views: this.views,
            cache: this.lru.dump()
        });
    }

    clear() {
        this.lru.clear();
        this.views = {};
        this.emit('checkpoint');
    }

    // Vue/React lack the ability to observe changes outside their own world.
    createVueStore(filter?: object, sort?: [keyof T, 'asc' | 'desc'][]): any {
        const viewId = this.viewSignatureOf(filter, sort);
        const view = this.ensureView(filter, sort);

        const store = ref({
            loading: false,
            bottomReached: false,
            error: undefined,
            ...view,
            hydrated: this.hydrate(view.collection) || [],
        });

        this.on('updated', (signature, view) => {
            if (signature !== viewId) {
                return;
            }
            Object.assign(store.value, view);
            store.value.hydrated = this.hydrate(view.collection);
        });

        this.on('loading', (signature, loading, view) => {
            if (signature !== viewId) {
                return;
            }
            if (loading) {
                store.value.error = undefined;
            }
            store.value.loading = loading;
            store.value.bottomReached = Boolean(view?.bottomReached);
        });

        this.on('error', (signature, err) => {
            if (signature !== viewId) {
                return;
            }
            store.value.error = err;
        });

        return store;
    }
}
