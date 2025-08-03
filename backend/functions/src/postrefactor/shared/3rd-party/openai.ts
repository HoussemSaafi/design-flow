import { HTTPService, HTTPServiceRequestOptions } from 'civkit';
import type OpenAI from 'openai';
import { InputServerEventStream } from '../lib/transform-server-event-stream';
import _ from 'lodash';
import { ProxyAgent, Agent } from 'undici';

export class OpenAIHTTP extends HTTPService {
    name = 'OfficialOpenAI';

    supportedCompletionModels = [
        'text-davinci-003',
        'gpt-3.5-turbo-instruct',
        'babbage-002',
        'davinci-002',
    ];
    supportedChatCompletionModels = [
        'gpt-3.5-turbo',
        'gpt-3.5-turbo-0613',
        'gpt-3.5-turbo-16k',
        'gpt-4',
        'gpt-3.5-turbo-0301',
    ];

    supportedImageGenerationModels = [
        'dalle'
    ];

    functionCallingSupported = true;

    constructor(public apiKey: string, public organization?: string) {
        super('https://api.openai.com/v1');

        this.baseHeaders['Authorization'] = `Bearer ${apiKey}`;
        if (organization) {
            this.baseHeaders['OpenAI-Organization'] = organization;
        }

        let agent: ProxyAgent | Agent;
        const proxyUri = process.env.http_proxy;
        const proxyOptions: Omit<ProxyAgent.Options, 'uri'> = {
            connectTimeout: 1000 * 30,
            headersTimeout: 1000 * 60 * 15,
        };

        if (proxyUri) {
            agent = new ProxyAgent({
                ...proxyOptions,
                uri: proxyUri
            });
        } else {
            agent = new Agent(proxyOptions);
        }

        this.baseOptions.timeout = 1000 * 60 * 15;
        this.baseOptions.dispatcher = agent;
    }

    listModels() {
        return this.get<OpenAI.ListModelsResponse>('models');
    }

    getModelDetail(model: string, opts?: typeof this['baseOptions']) {
        return this.get<OpenAI.Model>(`/models/${model}`, opts);
    }

    completions<T extends OpenAI.CreateCompletionRequest>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJson<typeof payload['stream'] extends true ?
            InputServerEventStream : OpenAI.CreateCompletionResponse>('/completions', payload,
                { ...opts, responseType: payload.stream ? 'stream' : 'json' }
            );
    }

    chatCompletions<T extends OpenAI.CreateChatCompletionRequest>(payload: T, opts?: typeof this['baseOptions']) {

        return this.postJson<typeof payload['stream'] extends true ?
            InputServerEventStream : OpenAI.CreateChatCompletionResponse
        >('/chat/completions', payload,
            { ...opts, responseType: payload.stream ? 'stream' : 'json' }
        );
    }

    imagesGenerations<T extends OpenAI.CreateImageRequest>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJson<OpenAI.ImagesResponse>('/images/generations', payload,
            { ...opts, responseType: 'json' }
        );
    }
    imagesEdits<T extends OpenAI.CreateImageRequest & { image: File; mask?: File; prompt?: string; }>(payload: T, opts?: typeof this['baseOptions']) {
        const req: any[] = [];
        for (const [k, v] of Object.entries(payload)) {
            req.push([k, v]);
        }

        return this.postMultipart<OpenAI.ImagesResponse>('/images/edits', req,
            { ...opts, responseType: 'json' }
        );
    }
    imagesVariants<T extends OpenAI.CreateImageRequest>(payload: T & { image: File; prompt?: string; }, opts?: typeof this['baseOptions']) {
        const req: any[] = [];
        for (const [k, v] of Object.entries(payload)) {
            req.push([k, v]);
        }

        return this.postMultipart<OpenAI.ImagesResponse>('/images/variations', req,
            { ...opts, responseType: 'json' }
        );
    }

    override async __processResponse(options: HTTPServiceRequestOptions, r: Response): Promise<any> {
        if (r.status !== 200) {
            throw await r.json();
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
