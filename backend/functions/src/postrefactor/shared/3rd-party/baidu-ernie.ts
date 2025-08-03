import { HTTPService, HTTPServiceRequestOptions } from 'civkit';
import { InputServerEventStream } from '../lib/transform-server-event-stream';
import _ from 'lodash';
import { LiveConfig } from '../db/live-config';

export interface BaiduErnieMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface BaiduErnieParameters {
    model: ERNIE_MODELS;

    messages: BaiduErnieMessage[];
    stream?: boolean;

    temperature?: number;
    top_p?: number;
    penalty_score?: number;
    user_id?: string;
};

export interface BaiduErnieResponse {
    id: string;
    object: string | 'chat.completion';
    created: number;
    sentence_id?: number;
    is_end?: boolean;
    is_truncated?: boolean;

    result: string;

    need_clear_history: boolean;
    ban_round: number;
    usage: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
    };
};

export enum ERNIE_MODELS {

    ERNIE_BOT = 'completions',
    ERNIE_BOT_TURBO = 'eb-instant',
    BLOOMZ_7B = 'bloomz_7b1',

};

export class BaiduErnieHTTP extends HTTPService {
    name = 'Baidu';

    accessToken?: string;

    constructor(
        public clientId: string,
        public clientSecret: string,

    ) {
        super('https://aip.baidubce.com');

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }

    get cfgKey() {
        return `baidu-ernie-${this.clientId}`;
    }

    async authenticate() {
        let configObj;
        if (!this.hasOwnProperty('accessToken')) {
            configObj = await LiveConfig.fromFirestore(this.cfgKey);
            if (configObj?.expiresAt < new Date()) {
                this.accessToken = configObj!.access_token;
            }
        }

        if (!this.accessToken) {
            const r = await this.oAuth20GetToken();

            const nowDate = new Date();
            const doc = LiveConfig.from({
                _id: this.cfgKey,
                ...r.data,
                updatedAt: nowDate,
                expiresAt: new Date(nowDate.getTime() + r.data.expires_in * 1000),
                ...(configObj ? {} : { createdAt: nowDate })
            });

            await LiveConfig.save(doc);
            this.accessToken = r.data.access_token;
        }

        return this.accessToken;
    }

    oAuth20GetToken() {
        return this.postJsonWithSearchParams<{
            access_token: string;
            expires_in: number;
            refresh_token: string;
            scope: string;
        }>('/oauth/2.0/token', {
            grant_type: 'client_credentials',
            client_id: this.clientId,
            client_secret: this.clientSecret,
        }, {});
    }

    async chatComplete<T extends BaiduErnieParameters>(payload: T, opts?: typeof this['baseOptions']) {
        if (!this.accessToken) {
            await this.authenticate();
        }

        return this.postJsonWithSearchParams<typeof payload['stream'] extends true ?
            InputServerEventStream : BaiduErnieResponse>(
                `/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${payload.model}`,
                { access_token: this.accessToken }, payload,
                { ...opts, responseType: payload.stream ? 'stream' : 'json' }
            );
    }


    override async __processResponse(options: HTTPServiceRequestOptions, r: Response): Promise<any> {
        if (r.status !== 200) {
            throw await r.json();
        }

        if (options.responseType === 'stream' && !r.headers.get('content-type')?.startsWith('text/event-stream')) {
            const s: any = await r.json();
            if (s.error_code) {
                if (s.error_code === 110 || s.error_code === 111) {
                    this.accessToken = undefined;
                }
            }

            throw s;
        }

        const s = await super.__processResponse(options, r);

        if (options.responseType === 'stream') {
            const parseStream = new InputServerEventStream();
            s.pipe(parseStream);

            return parseStream;
        }

        if (s.error_code) {
            if (s.error_code === 110 || s.error_code === 111) {
                this.accessToken = undefined;
            }

            throw s;
        }

        return s;
    }
}
