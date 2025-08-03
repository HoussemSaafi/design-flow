import { HTTPServiceRequestOptions, ParamValidationError, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { JinaChatHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { Readable } from "stream";
import { injectable } from "tsyringe";

import { getFilteredTextStream } from "../../lib/filtered-text-stream";
import { countGPTToken } from "../../utils/openai";
import { Logger } from "../logger";
import { CHAT_GPT_FUNCTION_CALL_MODE, CHAT_GPT_ROLE, ChatGPTMessage, ChatGPTModelOptions } from "./gpt-35";


export class JinaChatMessage extends ChatGPTMessage {
    @Prop({
        desc: 'Url of image',
    })
    image?: string;
}

export class JinaChatModelOptions extends ChatGPTModelOptions {
    @Prop({
        default: 'jina-chat',
    })
    override model!: string;

    @Prop({
        required: true,
        desc: 'The messages to generate chat completions for, in the [chat format](/docs/guides/chat/introduction).',
        arrayOf: JinaChatMessage,
    })
    override messages!: JinaChatMessage[];
}


@injectable()
export class JinaChat extends AbstractLLM<JinaChatModelOptions> {
    static override description = 'Jina Chat';
    static override aliases = ['jina-chat', 'jinachat'];
    static override streamingSupported = true;
    static override chatOptimized = true;
    static override windowSize = 1000;
    static override modelOptionsType = JinaChatModelOptions;
    static override nSupported = false;

    override clients: Array<JinaChatHTTP> = [];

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
            new JinaChatHTTP(this.secretExposer.JINA_CHAT_API_KEY)
        ];

        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<JinaChatModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions: Partial<JinaChatModelOptions> = {
            top_p: modelOpts?.top_p,
            max_tokens: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            n: modelOpts?.n || 1,
            stream: modelOpts?.stream,
        };
        if (draftOptions.functions) {
            draftOptions.function_call = CHAT_GPT_FUNCTION_CALL_MODE.NONE;
        }
        draftOptions.messages ??= [];

        if (modelOpts?.system) {
            draftOptions.messages!.unshift({ role: CHAT_GPT_ROLE.SYSTEM, content: modelOpts.system });
        }

        if (modelOpts?.messages) {
            draftOptions.messages?.push(...modelOpts.messages as any);
        }
        if (prompt) {
            draftOptions.messages!.push({ role: CHAT_GPT_ROLE.USER, content: prompt });
        }

        const opts = (this.constructor as typeof JinaChat).modelOptionsType.from(draftOptions);

        const numTokens = _.sum(opts.messages.map((x) => countGPTToken(x.content)));
        this.logger.debug(`Calling JinaChat by ${client.name} approx ${numTokens} tokens`);

        if ((numTokens + (opts.max_tokens || 0)) >= this.windowSize) {
            const newMaxTokens = this.windowSize - numTokens - 2 - (opts.messages.length * 2);
            if (newMaxTokens < 0) {
                throw new ParamValidationError(`Prompt too long for JinaChat ${numTokens}/${this.windowSize}`);
            }
            this.logger.warn(`Prompt has ${numTokens} tokens, max_tokens is ${opts.max_tokens}, which is greater than the window size of ${this.windowSize}. Shrinking max_tokens to ${newMaxTokens}.`);
            opts.max_tokens = newMaxTokens;
        }

        const r = await client.chatCompletions(opts, requestOptions);

        if (opts.stream) {
            this.logger.debug(`Streaming response from JinaChat by ${client.name}`);
            const stream = (r.data as any as Readable).pipe(
                getFilteredTextStream(`data.choices[0].delta.content`)
            );

            return stream as any;
        }

        this.logger.debug(`Received response from JinaChat by ${client.name}, ${r.data.usage?.completion_tokens} tokens.`);
        const texts = _(r.data).get('choices', []).map((x) => _.get(x, 'message.content') || '');

        if (opts.n && opts.n > 1) {
            return texts as any;
        }

        return texts[0] || '' as any;
    }
}
