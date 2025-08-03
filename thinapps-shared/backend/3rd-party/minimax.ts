import { HTTPService, HTTPServiceRequestOptions } from 'civkit';
import { InputServerEventStream } from '../lib/transform-server-event-stream';
import _ from 'lodash';

export interface MiniMaxChatCompletionsRequest {
    model: string | 'abab5-chat';
    prompt: string;
    with_emotion?: boolean;
    stream?: boolean;
    use_standard_sse?: boolean;
    beam_width?: number;
    role_meta: {
        user_name: string;
        bot_name: string;
    };
    messages: Array<{
        sender_type: 'USER' | 'BOT';
        text: string;
    }>;
    continue_last_message?: boolean;
    tokens_to_generate?: number;
    temperature?: number;
    top_p?: number;
    skip_info_mask?: boolean;
}

export enum MINIMAX_EMOTION_DETECTION_RESULT {
    SAD = '伤心',
    AWKWARD = '尴尬',
    HAPPY = '开心',
    SURPRISE = '惊讶',
    ANGER = '愤怒',
    PANIC = '慌张',
    CONFUSE = '疑惑',
    NATURAL = '自然',
}

export interface MiniMaxChatCompletionsResponse {
    created: number;
    model: string;
    reply: string;
    input_sensitive: boolean;
    output_sensitive: boolean;

    choices: Array<{
        text: string;
        index: number;
        logprobes: number;
        finish_reason: 'stop' | 'length';
        emotion: MINIMAX_EMOTION_DETECTION_RESULT;
        delta?: string;
    }>;

    usage: {
        total_tokens: number;
    };
    base_resp: {
        status_code: number;
        status_msg: string;
    }
}

export class MiniMaxHTTP extends HTTPService {
    name = 'MiniMax';

    constructor(public apiKey: string, public groupId: string) {
        super('https://api.minimax.chat');

        this.baseHeaders['Authorization'] = `Bearer ${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }

    chatCompletions<T extends MiniMaxChatCompletionsRequest>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJsonWithSearchParams<
            T['stream'] extends true ? InputServerEventStream : MiniMaxChatCompletionsResponse
        >('/v1/text/chatcompletion', { GroupId: this.groupId }, payload, { ...opts, responseType: payload.stream ? 'stream' : 'json' });
    }

    override async __processResponse(options: HTTPServiceRequestOptions, r: Response): Promise<any> {
        if (r.status !== 200) {
            throw await r.json();
        }
        if (options.responseType === 'stream') {
            if (r.headers.get('content-type')?.includes('event-stream')) {
                const s = await super.__processResponse(options, r);
                const parseStream = new InputServerEventStream();
                s.pipe(parseStream);

                return parseStream;
            }
        }

        const s: any = await r.json();
        if (s.base_resp?.status_code && s.base_resp.status_code !== 0) {
            const error: any = new Error(s.base_resp?.status_msg);
            switch (s.base_resp?.status_code) {
                case 1001:
                case 1002: {
                    error.code = 429;
                    break;
                }

                case 1027: {
                    error.code = 451;
                    break;
                }
                case 1000: {
                    error.code = 500;
                    break;
                }

                default: {
                    error.code = 400;
                }
            }

            throw new Error(s.base_resp?.status_msg);
        }

        return s;
    }
}
