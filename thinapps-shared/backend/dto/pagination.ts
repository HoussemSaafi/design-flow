import { Also, AutoCastable, Prop, assignMeta, } from 'civkit';

const MAX_PAGE_SIZE = 50000;

const pageSizeLimits = (input: number) => {
    if (input > MAX_PAGE_SIZE) {
        return false;
    }
    if (input <= 0) {
        return false;
    }

    if (parseInt(input as any, 10) !== input) {
        return false;
    }

    return true;
};

const pageIndexLimits = (input: number) => {
    if (input < 0) {
        return false;
    }

    if (parseInt(input as any, 10) !== input) {
        return false;
    }

    return true;
};

export function parseSorting(text: string): [string, 'asc' | 'desc'][] | undefined {
    if (!text) {
        return undefined;
    }

    return text.split(',').map((x) => {
        const singleVec = x.trim();
        if (singleVec[0] === '+') {
            return [singleVec.substring(1), 'asc'];
        }
        if (singleVec[0] === '-') {
            return [singleVec.substring(1), 'desc'];
        }

        return [singleVec, 'asc'];
    });

}

export class Pagination extends AutoCastable {

    @Prop({
        desc: 'The page size',
        default: 20, validate: pageSizeLimits, ext: { openapi: { schema: { type: 'integer' } } }
    })
    pageSize!: number;

    @Prop({
        desc: 'Page index / page number when using number based paging',
        default: 1, validate: pageIndexLimits, ext: { openapi: { schema: { type: 'integer' } } }
    })
    pageIndex!: number;

    @Prop({ validate: pageSizeLimits, ext: { openapi: { omitted: true } } })
    pageLimit?: number;

    @Prop({ validate: pageIndexLimits, ext: { openapi: { omitted: true } } })
    pageOffset?: number;

    @Prop({
        desc: `Mongoose like sorting string, e.g. +name,-age\n\n` +
            `Another example: name,-age,address.city,address.street,-createdAt`,
        type: String
    })
    sort?: Array<[string, 'asc' | 'desc']>;

    getOffset() {
        return (Math.max(this.pageIndex, 1) - 1) * this.pageSize;
    }

    getLimit() {
        return this.pageSize;
    }

    getSort(...whiteListedFields: string[]) {
        if (!whiteListedFields.length) {
            return this.sort;
        }

        return this.sort?.filter(([field]) => {
            const fieldVec = field.split('.').filter(Boolean);

            for (const [i, _v] of fieldVec.entries()) {
                const vec = fieldVec.slice(0, i + 1).join('.');
                if (whiteListedFields.includes(vec)) {
                    return true;
                }
            }

            return false;
        });
    }

    setMeta<T extends object, P extends object>(data: T, extra?: P): T {
        return assignMeta(data, {
            pageSize: this.pageSize,
            pageIndex: this.pageIndex,
            ...extra
        }) as any;
    }

    static override from(input: { [k: string]: any; }): Pagination {

        const instance = super.from(input) as Pagination;

        instance.sort = parseSorting(instance.sort as any as string);

        return instance;
    }

}


@Also({ dictOf: Object })
export class PaginationOutput extends AutoCastable {

    @Prop({ required: true, ext: { openapi: { schema: { type: 'integer' } } } })
    pageSize!: number;

    @Prop({ required: true, ext: { openapi: { schema: { type: 'integer' } } } })
    pageIndex!: number;

    @Prop({ ext: { openapi: { schema: { type: 'integer' } } } })
    total?: number;

}


export class AnchorBasedPagination extends AutoCastable {

    @Prop({
        desc: 'The page size',
        default: 20, validate: pageSizeLimits, ext: { openapi: { schema: { type: 'integer' } } }
    })
    pageSize!: number;

    @Prop({
        validate: Boolean, arrayOf: [Date, Number, String],
        desc: 'Page anchor when using anchor based paging. \n\n' +
            'Anchor is typically a unique identifier for the document. \n\n' +
            'Document with identifier == anchor is not returned.',
        ext: { openapi: { schema: { type: 'string' } } }
    })
    pageAnchor?: Array<Date | number | string>;

    @Prop({
        desc: `Mongoose like sorting string, e.g. +name,-age\n\n` +
            `Another example: name,-age,address.city,address.street,-createdAt`,
        type: String
    })
    sort?: Array<[string, 'asc' | 'desc']>;


    getLimit() {
        return this.pageSize;
    }

    getAnchor() {
        return this.pageAnchor;
    }

    getSort(...whiteListedFields: string[]) {
        if (!whiteListedFields.length) {
            return this.sort;
        }

        return this.sort?.filter(([field]) => {
            const fieldVec = field.split('.').filter(Boolean);

            for (const [i, _v] of fieldVec.entries()) {
                const vec = fieldVec.slice(0, i + 1).join('.');
                if (whiteListedFields.includes(vec)) {
                    return true;
                }
            }

            return false;
        });
    }

    setMeta<T extends object, P extends object>(data: T, extra?: P): T {
        return assignMeta(data, {
            pageSize: this.pageSize,
            pageAnchor: this.pageAnchor,
            remaining: (extra as any)?.remaining,
            ...extra
        }) as any;
    }

    static override from(input: { [k: string]: any; }): Pagination {

        const instance = super.from(input) as Pagination;

        instance.sort = parseSorting(instance.sort as any as string);

        return instance;
    }

}

@Also({ dictOf: Object })
export class AnchorBasedPaginationOutput extends AutoCastable {

    @Prop({ required: true, ext: { openapi: { schema: { type: 'integer' } } } })
    pageSize!: number;

    @Prop({ required: true, type: [Number, String] })
    anchor!: string | number;

    @Prop({ ext: { openapi: { schema: { type: 'integer' } } } })
    remaining?: number;

    @Prop({ ext: { openapi: { schema: { type: 'integer' } } } })
    total?: number;
}
