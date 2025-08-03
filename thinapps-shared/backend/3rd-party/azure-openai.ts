import { HTTPService, HTTPServiceRequestOptions } from 'civkit';
import type OpenAI from 'openai';
import _ from 'lodash';

import { InputServerEventStream } from '../lib/transform-server-event-stream';
import { Agent } from 'undici';
import { HarmfulContentError } from '../lib';

const AZURE_OPENAI_MODELS = [
    { name: 'text-davinci-003', id: 0, type: 'completion' },
    { name: 'gpt-3.5-turbo', id: 1, type: 'chatCompletion' },
    { name: 'gpt-4', id: 2, type: 'chatCompletion' },
    { name: 'gpt-3.5-turbo-16k', id: 3, type: 'chatCompletion' },
    { name: 'gpt-4-32k', id: 4, type: 'chatCompletion' },
    { name: 'dalle2', id: 5, type: 'imageGeneration' },
] as const;

export class AzureOpenAIHTTP extends HTTPService {
    name = 'AzureOpenAI';

    get supportedCompletionModels() {
        const completionModels = AZURE_OPENAI_MODELS.filter(m => m.type === 'completion');

        const r = [];

        for (const x of completionModels) {
            if (this.profile & (1 << x.id)) {
                r.push(x.name);
            }
        }

        return r;
    };
    get supportedChatCompletionModels() {
        const completionModels = AZURE_OPENAI_MODELS.filter(m => m.type === 'chatCompletion');

        const r = [];

        for (const x of completionModels) {
            if (this.profile & (1 << x.id)) {
                r.push(x.name);
            }
        }

        return r;
    };

    functionCallingSupported = true;

    queryDeployment(model: string) {
        if (model.startsWith('gpt-3.5-turbo-16k')) {
            return 'gpt-35-16k';
        }

        if (model.startsWith('gpt-3.5-turbo')) {
            return 'gpt-35';
        }

        return model.replace('gpt-3.5-turbo', 'gpt-35');
    }

    static createFromKeys(keys: string) {
        const keyVecs: [string, string, number | undefined][] = JSON.parse(keys);

        return keyVecs.map(([srv, key, profile]) => new this(key, `https://${srv}.openai.azure.com`, profile));
    }

    constructor(
        public apiKey: string,
        public baseUri: string = 'https://openai-api-backup.openai.azure.com',
        public profile: number = 10
    ) {
        super(baseUri);

        this.baseHeaders['api-key'] = `${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 15;
        this.baseOptions.dispatcher = new Agent({
            connectTimeout: 1000 * 30,
            headersTimeout: 1000 * 60 * 15,
        });
    }

    completions<T extends OpenAI.CreateCompletionRequest>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJsonWithSearchParams<typeof payload['stream'] extends true ?
            InputServerEventStream : OpenAI.CreateCompletionResponse
        >(
            `/openai/deployments/${this.queryDeployment(payload.model)}/completions`, { 'api-version': '2022-12-01' },
            _.omit(payload, 'model'),
            { ...opts, responseType: payload.stream ? 'stream' : 'json' }
        );
    }

    chatCompletions<T extends OpenAI.CreateChatCompletionRequest>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJsonWithSearchParams<typeof payload['stream'] extends true ?
            InputServerEventStream : OpenAI.CreateChatCompletionResponse
        >(
            `/openai/deployments/${this.queryDeployment(payload.model)}/chat/completions`, { 'api-version': '2023-07-01-preview' },
            _.omit(payload, 'model'),
            { ...opts, responseType: payload.stream ? 'stream' : 'json' }
        );
    }

    override async __processResponse(options: HTTPServiceRequestOptions, r: Response): Promise<any> {
        if (r.status !== 200) {

            const err: any = await r.json();
            if (r.status === 400 && _.get(err, 'error.innererror.content_filter_result')) {
                const filterDetails = _.get(err, 'error.innererror.content_filter_result')!;
                for (const [k, v] of Object.entries<any>(filterDetails)) {
                    if (v?.filtered) {
                        throw new HarmfulContentError(`Your input is filtered because it provokes ${k}. Please change your input and try again.`);
                    }
                }
            }

            throw err;
        }
        const s = await super.__processResponse(options, r);
        if (options.responseType === 'stream') {
            const parseStream = new InputServerEventStream();
            s.pipe(parseStream);

            return parseStream;
        }

        return s;
    }
}
