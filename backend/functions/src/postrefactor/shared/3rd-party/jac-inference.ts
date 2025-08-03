import { Defer, Deferred, HTTPService, debounce } from 'civkit';
import _ from 'lodash';
import { randomUUID } from 'crypto';
import { Document, DocumentArray } from '../interfaces';
import { Agent } from 'undici';

export class JACInferenceHTTP extends HTTPService {
    name = 'JACInference';

    captionCache: [Document, Deferred<string>][] = [];
    protected __captionLastRunAt = 0;

    vqaCache: [Document, Deferred<string>][] = [];
    protected __vqaLastRunAt = 0;


    constructor(public token: string, public baseUri: string = 'https://closing-rhino-5dbda2dfe9-http.wolf.jina.ai') {
        super(baseUri);

        this.baseHeaders['Authorization'] = `${token}`;

        this.baseOptions.timeout = 1000 * 150;
        this.baseOptions.dispatcher = new Agent({
            connectTimeout: 1000 * 30,
            headersTimeout: 1000 * 60,
        });
    }

    caption(input: Partial<Document>) {
        const deferred = Defer<string>();
        if (!input.id) {
            input.id = randomUUID();
        }
        this.captionCache.push([input as Document, deferred]);

        if (this.captionCache.length >= 16) {
            this.execCaption().catch(_.noop);
        } else {
            this.execCaptionRoutine();
        }

        return deferred.promise;
    }

    @debounce(150)
    async execCaptionRoutine() {
        this.execCaption().catch(_.noop);
    }

    async execCaption() {
        if (!this.captionCache.length) {
            return;
        }

        const batch = [...this.captionCache];
        this.captionCache.length = 0;

        try {
            const response = await this.postJson<{ data: DocumentArray }>(`/post`, {
                data: batch.map(([doc]) => doc),
                execEndpoint: '/caption'
            });

            const results = response.data.data;

            const idx: Record<string, Deferred<string>> = {};
            for (const [doc, deferred] of batch) {
                idx[doc.id] = deferred;
            }

            for (const result of results) {
                const deferred = idx[result.id];
                if (!deferred) {
                    continue;
                }
                if (result.tags?.response) {
                    deferred.resolve(result.tags.response);
                } else {
                    deferred.resolve('');
                }
            }

        } catch (err) {
            for (const [, deferred] of batch) {
                deferred.reject(err);
            }
        }
    }


    vqa(input: Partial<Document> & { tags: { prompt: string } }) {
        const deferred = Defer<string>();
        if (!input.id) {
            input.id = randomUUID();
        }
        this.vqaCache.push([input as Document, deferred]);
        if (!input.tags.prompt.startsWith('Question:')) {
            input.tags.prompt = `Question: ${input.tags.prompt} Answer:`;
        }

        if (this.vqaCache.length >= 16) {
            this.execVqa().catch(_.noop);
        } else {
            this.execVqaRoutine();
        }

        return deferred.promise;
    }

    @debounce(150)
    async execVqaRoutine() {
        this.execVqa().catch(_.noop);
    }

    async execVqa() {
        if (!this.vqaCache.length) {
            return;
        }

        const batch = [...this.vqaCache];
        this.vqaCache.length = 0;

        try {
            const response = await this.postJson<{ data: DocumentArray }>(`/post`, {
                data: batch.map(([doc]) => doc),
                execEndpoint: '/vqa'
            });

            const results = response.data.data;

            const idx: Record<string, Deferred<string>> = {};
            for (const [doc, deferred] of batch) {
                idx[doc.id] = deferred;
            }

            for (const result of results) {
                const deferred = idx[result.id];
                if (!deferred) {
                    continue;
                }
                if (result.tags?.response) {
                    deferred.resolve(result.tags.response);
                } else {
                    deferred.resolve('');
                }
            }

        } catch (err) {
            for (const [, deferred] of batch) {
                deferred.reject(err);
            }
        }
    }
}
