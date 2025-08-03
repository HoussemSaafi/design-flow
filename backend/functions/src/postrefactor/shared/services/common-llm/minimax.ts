import { ArrayOf, AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { MiniMaxHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { Readable, Transform, TransformCallback } from "stream";
import { injectable } from "tsyringe";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";

export enum MINIMAX_ROLE {
    USER = 'USER',
    ASSISTANT = 'BOT',
}

export class MiniMaxRoleMeta extends AutoCastable {
    @Prop({
        required: true
    })
    user_name!: string;

    @Prop({
        required: true,
    })
    bot_name!: string;
}

export class MiniMaxMessage extends AutoCastable {
    @Prop({
        desc: 'The role of the author of this message.',
        type: MINIMAX_ROLE,
        required: true
    })
    sender_type!: MINIMAX_ROLE;

    @Prop({
        desc: 'The contents of the message',
        required: true,
    })
    text!: string;
}

export class MiniMaxChatModelOptions extends AutoCastable {
    @Prop({
        default: 'abab5-chat',
    })
    model!: string;

    @Prop({
        desc: 'This is like the system prompt',
        required: true,
    })
    prompt!: string;

    @Prop({
        required: true,
    })
    role_meta!: MiniMaxRoleMeta;

    @Prop({
        required: true,
        validateCollection: (messages: MiniMaxMessage[]) => Boolean(messages.length)
    })
    messages!: MiniMaxMessage[];


    @Prop({
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    tokens_to_generate?: number;

    @Prop({
        desc: 'What sampling temperature to use, between 0 and 1. Higher values like 0.8 will make the output more random, while lower values like 0.2 will make it more focused and deterministic.  We generally recommend altering this or `top_p` but not both.',
        validate: (val: number) => val > 0.0 && val <= 1.0,
    })
    temperature?: number;

    @Prop({
        desc: 'An alternative to sampling with temperature, called nucleus sampling, where the model considers the results of the tokens with top_p probability mass. So 0.1 means only the tokens comprising the top 10% probability mass are considered.  We generally recommend altering this or `temperature` but not both.',
        validate: (val: number) => val > 0.0 && val <= 1.0,
    })
    top_p?: number;

    @Prop({
        desc: 'How many chat completion choices to generate for each input message.  **Note:** Because this parameter generates many completions, it can quickly consume your token quota. Use carefully and ensure that you have reasonable settings for `max_tokens` and `stop`.',
        validate: (val: number) => val >= 1 && val <= 4,
    })
    beam_width?: number;

    @Prop({
        desc: 'If set, partial message deltas will be sent, like in ChatGPT. Tokens will be sent as data-only [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format) as they become available, with the stream terminated by a `data: [DONE]` message.'
    })
    stream?: boolean;

    @Prop({
        default: true
    })
    use_standard_sse?: boolean;

    @Prop({
        type: [ArrayOf(String), String],
    })
    stop?: string | string[];

    @Prop({
        desc: 'Weather to invoke emotion detection',
    })
    with_emotion?: boolean;

    @Prop({
        desc: 'Weather to skip privacy protection',
    })
    skip_info_mask?: boolean;
}

class FilteredMiniMaxResponseStream extends Transform {
    constructor() {
        super({ writableObjectMode: true, encoding: 'utf-8' });
    }

    override _transform(chunk: any, _encoding: string, callback: TransformCallback) {
        const interest = _.get(chunk, 'data.choices[0].delta');

        if (typeof interest === 'string') {
            this.push(interest);
        }

        const status = _.get(chunk, 'data.base_resp.status_code');
        if (status && status === 1027) {
            this.push('(The model has refused to generate more output due to potentially harmful content)')
        }

        callback();
    }
}

@injectable()
export class MiniMaxChat extends AbstractLLM<MiniMaxChatModelOptions> {
    static override description = 'MiniMax abab5-chat Model';
    static override aliases = ['minimax', 'minimax-chat', 'abab5-chat'];
    static override streamingSupported = true;
    static override chatOptimized = true;
    static override windowSize = 4096;
    static override modelOptionsType = MiniMaxChatModelOptions;

    override clients: Array<MiniMaxHTTP> = [];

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
            new MiniMaxHTTP(this.secretExposer.MINIMAX_API_KEY, this.secretExposer.MINIMAX_GROUP_ID),
        ];
        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<MiniMaxChatModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions: Partial<MiniMaxChatModelOptions> = {
            prompt: `You are abab5-chat, a large language model trained by MiniMax. Answer as concisely as possible.`,
            messages: [],
            role_meta: {
                user_name: 'User',
                bot_name: 'Assistant',
            },
            top_p: modelOpts?.top_p,
            tokens_to_generate: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature ? (modelOpts.temperature / 2) : undefined,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            model: 'abab5-chat',
            use_standard_sse: true,
            beam_width: 1,
        };
        if (modelOpts?.system) {
            draftOptions.prompt = modelOpts.system;
        }

        if (modelOpts?.messages?.length) {
            draftOptions.messages?.push(...modelOpts.messages!.map((x) => {
                if (!x.content) {
                    return '';
                }
                if (x.role === 'assistant') {
                    return { sender_type: MINIMAX_ROLE.ASSISTANT, text: x.content };
                } else if (x.role === 'user') {
                    return { sender_type: MINIMAX_ROLE.USER, text: x.content };
                } else if (x.role === 'system') {
                    return { sender_type: MINIMAX_ROLE.USER, text: x.content };
                }

                return '';
            }).filter(Boolean) as any[]);
        }
        if (prompt) {
            draftOptions.messages!.push({ sender_type: MINIMAX_ROLE.USER, text: prompt });
        }

        const opts = MiniMaxChatModelOptions.from(draftOptions);
        const numTokens = _.sum([...opts.messages.map((x) => estimateBPEToken(x.text)), estimateBPEToken(opts.prompt)]);
        this.logger.debug(`Calling abab5-chat by ${client.name} approx ${numTokens} tokens`);

        const r = await client.chatCompletions(opts, requestOptions);

        if (opts.stream) {
            this.logger.debug(`Streaming response from abab5-chat by ${client.name}`);
            return (r.data as any as Readable).pipe(new FilteredMiniMaxResponseStream()) as any;
        }

        this.logger.debug(`Received response from abab5-chat by ${client.name}, total ${r.data.usage?.total_tokens} tokens.`);

        return _.get(r.data, 'choices[0].text') || '' as any;
    }
}

