import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { BaiduErnieHTTP, ERNIE_MODELS } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { Readable } from "stream";
import { injectable } from "tsyringe";
import { Logger } from "../logger";
import { getFilteredTextStream } from '../../lib';

export enum BAIDU_ERNIE_ROLE {
    USER = 'user',
    ASSISTANT = 'assistant',
}


export class BaiduErnieMessage extends AutoCastable {
    @Prop({
        type: BAIDU_ERNIE_ROLE,
        required: true
    })
    role!: BAIDU_ERNIE_ROLE;

    @Prop({
        required: true,
    })
    content!: string;
}

export class BaiduErnieOptions extends AutoCastable {
    @Prop({
        default: ERNIE_MODELS.ERNIE_BOT,
    })
    model!: ERNIE_MODELS;

    @Prop({
        required: true,
        validateCollection: (messages: BaiduErnieMessage[]) => Boolean(messages.length)
    })
    messages!: BaiduErnieMessage[];


    @Prop({
        validate: (val: number) => val > 0.0 && val <= 1.0,
    })
    temperature?: number;

    @Prop({
        validate: (val: number) => val >= 0.0 && val <= 1.0,
    })
    top_p?: number;

    @Prop()
    stream?: boolean;

    @Prop()
    user_id?: string;
}

@injectable()
export class BaiduErnie extends AbstractLLM<BaiduErnieOptions> {
    static override description = 'Baidu ERNIE';
    static override aliases = ['ernie-bot', 'ernie', 'baidu-ernie'];
    static override streamingSupported = true;
    static override chatOptimized = true;
    static override windowSize = 2000;
    static override modelOptionsType = BaiduErnieOptions;

    override clients: Array<BaiduErnieHTTP> = [];

    static baiduModel = ERNIE_MODELS.ERNIE_BOT;

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.clients = [
            new BaiduErnieHTTP(
                this.secretExposer.BAIDU_WENXIN_CLIENT_ID,
                this.secretExposer.BAIDU_WENXIN_CLIENT_SECRET),
        ];
        this.emit('ready');
    }

    get baiduModel() {
        return (this.constructor as typeof BaiduErnie).baiduModel;
    }

    override async _run<U extends LLMModelOptions<BaiduErnieOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions: Partial<BaiduErnieOptions> = {
            top_p: modelOpts?.top_p,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            model: this.baiduModel,
        };
        if (modelOpts?.temperature) {
            draftOptions.temperature = modelOpts.temperature / 2;
        }

        draftOptions.messages ??= [];
        if (modelOpts?.messages?.length) {
            draftOptions.messages?.push(...modelOpts.messages!.map((x) => {
                if (!x.content) {
                    return '';
                }
                if (x.role === 'assistant') {
                    return { sender_type: BAIDU_ERNIE_ROLE.ASSISTANT, content: x.content };
                } else if (x.role === 'user') {
                    return { sender_type: BAIDU_ERNIE_ROLE.USER, content: x.content };
                } else if (x.role === 'system') {
                    return { sender_type: BAIDU_ERNIE_ROLE.USER, content: x.content };
                }

                return '';
            }).filter(Boolean) as any[]);
        }
        if (modelOpts?.system) {
            draftOptions.messages.unshift({ role: BAIDU_ERNIE_ROLE.ASSISTANT, content: modelOpts.system });
        }

        if (prompt) {
            draftOptions.messages!.push({ role: BAIDU_ERNIE_ROLE.USER, content: prompt });
        }

        const opts = BaiduErnieOptions.from(draftOptions);
        const msgLen = _.sumBy(opts.messages, (x) => x.content?.length || 0);
        this.logger.debug(`Calling Baidu ERNIE ${this.baiduModel} by ${client.name} ${msgLen} characters`);

        const r = await client.chatComplete(opts, requestOptions);

        if (opts.stream) {
            this.logger.debug(`Streaming response from  Baidu ERNIE ${this.baiduModel} by ${client.name}`);
            return (r.data as any as Readable).pipe(getFilteredTextStream('data.result')) as any;
        }

        this.logger.debug(`Received response from Baidu ERNIE ${this.baiduModel} by ${client.name}, total ${r.data.usage?.total_tokens} tokens.`);

        return _.get(r.data, 'result') || '' as any;
    }
}

@injectable()
export class BaiduErnieTurbo extends BaiduErnie {
    static override description = 'Baidu ERNIE turbo';
    static override aliases = ['ernie-bot-turbo', 'ernie-turbo', 'baidu-ernie-turbo'];
    static override windowSize = 11200;

    static override baiduModel = ERNIE_MODELS.ERNIE_BOT_TURBO;
}
