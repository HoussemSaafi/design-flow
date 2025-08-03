import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { AnthropicHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { Readable } from "stream";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";
import { injectable } from "tsyringe";
import { getFilteredTextStream } from '../../lib';

export class ClaudeV1ModelOptions extends AutoCastable {
    @Prop({
        required: true
    })
    model!: string;

    @Prop({
        required: true,
        desc: 'The prompt you want Claude to complete.',
        validate: (val: string) => estimateBPEToken(val) <= 8000,
    })
    prompt!: string;

    @Prop({
        desc: 'A maximum number of tokens to generate before stopping.',
        validate: (val: number) => val >= 0 && val <= 8000,
        default: 1,
    })
    max_tokens_to_sample!: number;

    @Prop({
        desc: `A list of strings upon which to stop generating. You probably want ["\\n\\nHuman:"], as that's the cue for the next turn in the dialog agent.`,
        default: ['\n\nHuman:'],
        arrayOf: String,
    })
    stop_sequences!: string[];

    @Prop({
        desc: 'Amount of randomness injected into the response. Ranges from 0 to 1. Use temp closer to 0 for analytical / multiple choice, and temp closer to 1 for creative and generative tasks.',
        validate: (val: number) => val >= 0.0 && val <= 1.0,
    })
    temperature?: number;

    @Prop({
        desc: 'Only sample from the top K options for each subsequent token. Used to remove "long tail" low probability responses. Defaults to -1, which disables it. Learn more technical details here.',
        validate: (val: number) => val === -1 || (val >= 0.0 && _.isInteger(val)),
    })
    top_k?: number;

    @Prop({
        desc: 'Does nucleus sampling, in which we compute the cumulative distribution over all the options for each subsequent token in decreasing probability order and cut it off once it reaches a particular probability specified by top_p. Defaults to -1, which disables it. Note that you should either alter temperature or top_p, but not both.',
        validate: (val: number) => val === -1 || (val >= 0.0 && val <= 1.0),
    })
    top_p?: number;

    @Prop({
        desc: 'Whether to incrementally stream the response using SSE.'
    })
    stream?: boolean;

    @Prop({
        desc: 'An object describing metadata about the request. ',
        dictOf: String,
    })
    metadata?: { user_id: string, [k: string]: string; };
}

export class ClaudeV1W100kModelOptions extends ClaudeV1ModelOptions {
    @Prop({
        required: true,
        desc: 'The prompt you want Claude to complete.',
        validate: (val: string) => estimateBPEToken(val) <= 100_000,
    })
    override prompt!: string;

    @Prop({
        desc: 'A maximum number of tokens to generate before stopping.',
        validate: (val: number) => val >= 0 && val <= 100_000,
        default: 1,
    })
    override max_tokens_to_sample!: number;
}

@injectable()
export class ClaudeV1 extends AbstractLLM<ClaudeV1ModelOptions> {
    static override description = 'Anthropic Claude v1 Model';
    static override aliases = ['claude-v1'];
    static override streamingSupported = true;
    static override windowSize = 8000;
    static override chatOptimized = true;
    static override modelOptionsType = ClaudeV1ModelOptions;

    static modelName = 'claude-v1';

    override clients: Array<AnthropicHTTP> = [];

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
            new AnthropicHTTP(this.secretExposer.ANTHROPIC_API_KEY),
        ];
        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<ClaudeV1ModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const modelName = (this.constructor as typeof ClaudeV1).modelName;
        const draftOptions = {
            prompt,
            max_tokens_to_sample: modelOpts?.max_tokens || 500,
            top_k: modelOpts?.top_k,
            top_p: modelOpts?.top_p,
            // GPT temperature is 0.0 to 2.0, but Claude's is 0.0 to 1.0
            temperature: modelOpts?.temperature ? (modelOpts.temperature / 2) : undefined,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            model: modelName,
        };

        // GPT temperature is 0.0 to 2.0, but Claude's is 0.0 to 1.0
        if (modelOpts?.temperature) {
            draftOptions.temperature = modelOpts.temperature / 2;
        }
        if (!draftOptions.prompt.startsWith('\n\nHuman:')) {
            draftOptions.prompt = `\n\nHuman: ${draftOptions.prompt}\n\nAssistant:`;
        }

        if (modelOpts?.messages?.length) {
            const deltaPrompt = modelOpts.messages.map((x) => {
                if (!x.content) {
                    return '';
                }
                if (x.role === 'user' || x.role === 'system') {
                    return `\n\nHuman: ${x.content}`;
                }

                if (x.role === 'assistant') {
                    return `\n\nAssistant: ${x.content}`;
                }
                return '';
            }).join('');
            draftOptions.prompt = `${deltaPrompt}${draftOptions.prompt}`;
        }

        if (modelOpts?.system) {
            draftOptions.prompt = `\n\nHuman: ${modelOpts.system}${draftOptions.prompt}`;
        }

        const opts = (this.constructor as typeof ClaudeV1).modelOptionsType.from(draftOptions);
        const numTokens = estimateBPEToken(opts.prompt);
        this.logger.debug(`Calling ${modelName} by ${client.name} approx ${numTokens} tokens`);

        const r = await client.complete(opts, requestOptions);

        if (opts.stream) {
            this.logger.debug(`Streaming response from ${modelName} by ${client.name}`);

            return (r.data as any as Readable).pipe(getFilteredTextStream('data.completion')) as any;
        }

        this.logger.debug(`Received response from ${modelName} by ${client.name}. Text length ${r.data.completion?.length}`);

        return _.get(r.data, 'completion') || '' as any;
    }
}

@injectable()
export class ClaudeV1W100k extends ClaudeV1 implements AbstractLLM<ClaudeV1W100kModelOptions> {
    static override description = 'Anthropic Claude v1 Model with 100k window';
    static override aliases = ['claude-v1-100k'];
    static override streamingSupported = true;
    static override windowSize = 100_000;
    static override modelOptionsType = ClaudeV1W100kModelOptions;
    static override modelName = 'claude-v1-100k';
}

@injectable()
export class ClaudeInstantV1 extends ClaudeV1 {
    static override description = 'Anthropic Claude Instant v1 Model';
    static override aliases = ['claude-instant-v1'];
    static override streamingSupported = true;
    static override windowSize = 8000;
    static override modelName = 'claude-instant-v1';
}

@injectable()
export class ClaudeInstantV1W100k extends ClaudeV1W100k {
    static override description = 'Anthropic Claude Instant v1 Model with 100k window';
    static override aliases = ['claude-instant-v1-100k'];
    static override modelName = 'claude-instant-v1-100k';
}

@injectable()
export class ClaudeInstant1 extends ClaudeV1 {
    static override description = 'Anthropic Claude Instant 1 Model';
    static override aliases = ['claude-instant-1', 'claude', 'claude-instant'];
    static override streamingSupported = true;
    static override windowSize = 100_000;
    static override modelName = 'claude-instant-1';
    static override modelOptionsType = ClaudeV1W100kModelOptions;
}
@injectable()
export class Claude2 extends ClaudeV1 {
    static override description = 'Anthropic Claude 2 Model';
    static override aliases = ['claude-2'];
    static override streamingSupported = true;
    static override windowSize = 100_000;
    static override modelName = 'claude-2';
    static override modelOptionsType = ClaudeV1W100kModelOptions;
}