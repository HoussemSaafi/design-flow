import { HTTPService, HTTPServiceRequestOptions } from 'civkit';
import _ from 'lodash';

import { InputServerEventStream } from '../lib/transform-server-event-stream';
import { Agent } from 'undici';
import type OpenAI from 'openai';

export interface JinaChatParameters {
    chatId?: string;
    messages: { role: 'user' | 'assistant' | string, content?: string, image?: string, name?: string }[];
    stream?: boolean;
    temperature?: number;

    top_p?: number;
    stop?: string | string[];
    max_tokens?: number;
    presence_penalty?: number;
    frequency_penalty?: number;
    logit_bias?: { [k: string]: number };
};


export class JinaChatHTTP extends HTTPService {
    name = 'JinaChat';

    constructor(public apiKey: string) {
        super('https://api.chat.jina.ai');

        this.baseHeaders['Authorization'] = `Bearer ${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;

        this.baseOptions.timeout = 1000 * 60 * 15;
        this.baseOptions.dispatcher = new Agent({
            connectTimeout: 1000 * 30,
            headersTimeout: 1000 * 60 * 15,
        });
    }

    chatCompletions<T extends JinaChatParameters>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJson<typeof payload['stream'] extends true ?
            InputServerEventStream : OpenAI.CreateChatCompletionResponse
        >('/v1/chat/completions', payload,
            { ...opts, responseType: payload.stream ? 'stream' : 'json' }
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
