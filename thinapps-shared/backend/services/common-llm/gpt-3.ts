import { ArrayOf, AutoCastable, HTTPServiceRequestOptions, ParamValidationError, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { AzureOpenAIHTTP, OpenAIHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { Readable } from "stream";
import { injectable } from "tsyringe";
import { getFilteredTextStream } from "../../lib/filtered-text-stream";
import { countGPTToken } from "../../utils/openai";
import { Logger } from "../logger";
import { HarmfulContentError } from "../../lib/errors";


export class GPT3ModelOptions extends AutoCastable {
    @Prop({
        default: 'text-davinci-003',
    })
    model!: string;

    @Prop({
        validate: (val: string) => countGPTToken(val, 'text-davinci-003') <= 4096,
    })
    prompt?: string;

    @Prop({
        desc: 'The suffix that comes after a completion of inserted text.',
        validate: (val: string) => countGPTToken(val, 'text-davinci-003') <= 4096,
    })
    suffix?: string;

    @Prop({
        desc: 'The maximum number of [tokens](/tokenizer) to generate in the completion.  The token count of your prompt plus `max_tokens` cannot exceed the model\'s context length. Most models have a context length of 2048 tokens (except for the newest models, which support 4096).',
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    max_tokens?: number;

    @Prop({
        desc: 'What sampling temperature to use, between 0 and 2. Higher values like 0.8 will make the output more random, while lower values like 0.2 will make it more focused and deterministic.  We generally recommend altering this or `top_p` but not both.',
        validate: (val: number) => val >= 0.0 && val <= 2.0,
    })
    temperature?: number;

    @Prop({
        desc: 'An alternative to sampling with temperature, called nucleus sampling, where the model considers the results of the tokens with top_p probability mass. So 0.1 means only the tokens comprising the top 10% probability mass are considered.  We generally recommend altering this or `temperature` but not both.',
        validate: (val: number) => val >= 0.0 && val <= 1.0,
    })
    top_p?: number;

    @Prop({
        desc: 'How many completions to generate for each prompt.  **Note:** Because this parameter generates many completions, it can quickly consume your token quota. Use carefully and ensure that you have reasonable settings for `max_tokens` and `stop`.',
        validate: (val: number) => val >= 1 && val <= 64,
    })
    n?: number;

    @Prop({
        desc: 'Whether to stream back partial progress. If set, tokens will be sent as data-only [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format) as they become available, with the stream terminated by a `data: [DONE]` message.'
    })
    stream?: boolean;

    @Prop({
        desc: 'Include the log probabilities on the `logprobs` most likely tokens, as well the chosen tokens. For example, if `logprobs` is 5, the API will return a list of the 5 most likely tokens. The API will always return the `logprob` of the sampled token, so there may be up to `logprobs+1` elements in the response.  The maximum value for `logprobs` is 5. If you need more than this, please contact us through our [Help center](https://help.openai.com) and describe your use case.'
    })
    logprobs?: number;

    @Prop({
        desc: 'Echo back the prompt in addition to the completion'
    })
    echo?: boolean;

    @Prop({
        type: [ArrayOf(String), String],
    })
    stop?: string | string[];

    @Prop({
        desc: 'Number between -2.0 and 2.0. Positive values penalize new tokens based on whether they appear in the text so far, increasing the model\'s likelihood to talk about new topics.  [See more information about frequency and presence penalties.](/docs/api-reference/parameter-details)',
        validate: (val: number) => val >= -2.0 && val <= 2.0,
    })
    presence_penalty?: number;

    @Prop({
        desc: 'Number between -2.0 and 2.0. Positive values penalize new tokens based on their existing frequency in the text so far, decreasing the model\'s likelihood to repeat the same line verbatim.  [See more information about frequency and presence penalties.](/docs/api-reference/parameter-details)',
        validate: (val: number) => val >= -2.0 && val <= 2.0,
    })
    frequency_penalty?: number;

    @Prop({
        desc: 'Generates `best_of` completions server-side and returns the \"best\" (the one with the highest log probability per token). Results cannot be streamed.  When used with `n`, `best_of` controls the number of candidate completions and `n` specifies how many to return – `best_of` must be greater than `n`.  **Note:** Because this parameter generates many completions, it can quickly consume your token quota. Use carefully and ensure that you have reasonable settings for `max_tokens` and `stop`.',
        validate: (val: number) => val >= 1 && val <= 64,
    })
    best_of?: number;

    @Prop({
        desc: 'Modify the likelihood of specified tokens appearing in the completion.  Accepts a json object that maps tokens (specified by their token ID in the GPT tokenizer) to an associated bias value from -100 to 100. You can use this [tokenizer tool](/tokenizer?view=bpe) (which works for both GPT-2 and GPT-3) to convert text to token IDs. Mathematically, the bias is added to the logits generated by the model prior to sampling. The exact effect will vary per model, but values between -1 and 1 should decrease or increase likelihood of selection; values like -100 or 100 should result in a ban or exclusive selection of the relevant token.  As an example, you can pass `{\"50256\": -100}` to prevent the <|endoftext|> token from being generated.',
        dictOf: Number,
    })
    logit_bias?: Record<string, number>;

    @Prop({
        desc: 'A unique identifier representing your end-user, which can help OpenAI to monitor and detect abuse. [Learn more](/docs/guides/safety-best-practices/end-user-ids).',
    })
    user?: string;
}

@injectable()
export class GPT3 extends AbstractLLM<GPT3ModelOptions> {
    static override description = 'OpenAI GPT-3 Model';
    static override aliases = ['gpt3', 'text-davinci-003'];
    static override streamingSupported = true;
    static override windowSize = 4096;
    static override chatOptimized = false;
    static override modelOptionsType = GPT3ModelOptions;
    static override nSupported = true;
    static modelName = 'text-davinci-003';

    override clients: Array<AzureOpenAIHTTP | OpenAIHTTP> = [];

    logger = this.globalLogger.child({ class: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.clients = [
            ...(_.shuffle(AzureOpenAIHTTP.createFromKeys(this.secretExposer.AZURE_OPENAI_KEYS))),
            new OpenAIHTTP(this.secretExposer.OPENAI_API_KEY),
        ].filter((x) => x.supportedCompletionModels.includes((this.constructor as typeof GPT3).modelName));
        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<GPT3ModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const modelName = (this.constructor as typeof GPT3).modelName;
        const draftOptions = {
            top_k: modelOpts?.top_k,
            top_p: modelOpts?.top_p,
            max_tokens: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            n: modelOpts?.n || 1,
            stream: modelOpts?.stream,
            prompt,
            model: modelName,
        };

        if (modelOpts?.messages) {
            const messagesPrompt = modelOpts.messages.map((x) => {
                if (!x.content) {
                    return '';
                }

                if (x.role === 'assistant') {
                    return `\n\nAssistant: ${x.content}`;
                } else if (x.role === 'user') {
                    return `\n\nUser: ${x.content}`;
                }

                return '';

            }).join('');
            draftOptions.prompt = `${messagesPrompt}\n\nUser: ${draftOptions.prompt}\n\nAssistant:`;
        }

        if (modelOpts?.system) {
            draftOptions.prompt = `${modelOpts.system}\n\n${draftOptions.prompt}`;
        }
        const opts: GPT3ModelOptions = GPT3ModelOptions.from(draftOptions);

        const numTokens = countGPTToken(opts.prompt!, modelName as any);
        this.logger.debug(`Calling ${modelName} by ${client.name} approx ${numTokens} tokens`);

        if ((numTokens + (opts.max_tokens || 0)) >= this.windowSize) {
            const newMaxTokens = this.windowSize - numTokens - 5;
            if (newMaxTokens < 0) {
                throw new ParamValidationError(`Prompt too long for ${modelName} ${numTokens}/${this.windowSize}`);
            }
            this.logger.warn(`Prompt has ${numTokens} tokens, max_tokens is ${opts.max_tokens}, which is greater than the window size of ${this.windowSize}. Shrinking max_tokens to ${newMaxTokens}.`);
            opts.max_tokens = newMaxTokens;
        }
        const r = await client.completions(opts, requestOptions);

        if (opts.stream) {
            (r.data as any as Readable).on('data', console.log);

            const streams = _.range(0, opts.n || 1).map((i) => (r.data as any as Readable).pipe(
                getFilteredTextStream(`data.choices[0].text`, (x) => _.get(x, `data.choices[0].index`) === i)
            ) as any);

            if (opts.n && opts.n > 1) {
                return streams as any;
            }

            return streams[0];
        }

        this.logger.debug(`Received response from ${modelName} by ${client.name}, ${r.data.usage?.completion_tokens} tokens.`);

        const texts = _(r.data).get('choices', []).map((x) => {
            if (x.finish_reason === 'content_filter' || (x as any).content_filter_result) {
                this.logger.warn(`Received content triggers 'content_filter' restriction`)
                throw new HarmfulContentError('Output possibly includes harmful contents, please check your input.');
            }
            return x.text || '';
        });

        if (opts.n && opts.n > 1) {
            return texts as any;
        }

        return texts[0] || '' as any;
    }
}

@injectable()
export class GPT35Instruct extends GPT3 {
    static override description = 'OpenAI GPT-3.5 Instruct Model';
    static override aliases = ['gpt-3.5-turbo-instruct', 'gpt3.5-instruct', 'gpt35-instruct'];
    static override modelName = 'gpt-3.5-turbo-instruct';
}

@injectable()
export class GPTBaseBabbage2 extends GPT3 {
    static override description = 'OpenAI GPT-3.5 Base Model babbage-002';
    static override aliases = ['babbage-002', 'gpt-base-babbage-002'];
    static override modelName = 'babbage-002';
    static override windowSize = 16384;
}
@injectable()
export class GPTBaseDavinci2 extends GPT3 {
    static override description = 'OpenAI GPT-3.5 Base Model davinci-002';
    static override aliases = ['davinci-002', 'gpt-base-davinci-002'];
    static override modelName = 'davinci-002';
    static override windowSize = 16384;
}
