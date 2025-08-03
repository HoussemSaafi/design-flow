import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { ReplicateHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import { Readable } from "stream";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";
import _ from "lodash";
import { injectable } from "tsyringe";


export class Llama2ModelOptions extends AutoCastable {

    @Prop({
        validate: (val: string) => estimateBPEToken(val) <= 4096,
    })
    prompt?: string;

    @Prop({
        validate: (val: string) => estimateBPEToken(val) <= 4096,
        default: '',
    })
    system_prompt?: string;

    @Prop({
        desc: 'Maximum number of tokens to generate. A word is generally 2-3 tokens (minimum: 1)',
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    max_new_tokens?: number;

    @Prop({
        desc: 'Minimum number of tokens to generate. A word is generally 2-3 tokens (minimum: -1)',
        validate: (val: number) => val >= -1 && val <= 4096,
    })
    min_new_tokens?: number;

    @Prop({
        desc: 'Adjusts randomness of outputs, greater than 1 is random and 0 is deterministic, 0.75 is a good starting value. (minimum: 0.01; maximum: 5)',
        validate: (val: number) => val >= 0.1 && val <= 5.0,
    })
    temperature?: number;

    @Prop({
        desc: 'Valid if you choose top_p decoding. When decoding text, samples from the top p percentage of most likely tokens; lower to ignore less likely tokens (minimum: 0.01; maximum: 1)',
        validate: (val: number) => val >= 0.01 && val <= 1.0,
    })
    top_p?: number;

    @Prop({
        desc: 'When decoding text, samples from the top k most likely tokens; lower to ignore less likely tokens',
        validate: (val: number) => val >= 1,
    })
    top_k?: number;

    @Prop({
        desc: 'Whether to stream back partial progress. If set, tokens will be sent as data-only [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format) as they become available.'
    })
    stream?: boolean;

    @Prop({
        desc: 'Penalty for repeated words in generated text; 1 is no penalty, values greater than 1 discourage repetition, less than 1 encourage it. (minimum: 0.01; maximum: 5)',
        validate: (val: number) => val >= 0.01 && val <= 5.0,
    })
    repetition_penalty?: number;

    @Prop({
        desc: 'Number of most recent tokens to apply repetition penalty to, -1 to apply to whole context (minimum: -1)',
        validate: (val: number) => val >= -1,
    })
    repetition_penalty_sustain?: number;

    @Prop({
        desc: 'Gradually decrease penalty over this many tokens (minimum: 1)',
        validate: (val: number) => val >= 1,
    })
    token_repetition_penalty_decay?: number;
}

@injectable()
export class Llama2 extends AbstractLLM<Llama2ModelOptions> {
    static override description = 'Llama2 70b Chat';
    static override aliases = ['llama2-70b-chat', 'llama2', 'llama-2', 'llama-2-70b-chat',];
    static override streamingSupported = true;
    static override chatOptimized = true;
    static override windowSize = 4096;
    static override modelOptionsType = Llama2ModelOptions;

    static modelName = 'llama2-70b-chat';

    // https://replicate.com/meta/llama-2-70b-chat/versions
    static replicateImage = '02e509c789964a7ea8736978a43525956ef40397be9033abf9fd2badfe68c9e3';

    override clients: Array<ReplicateHTTP> = [];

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
            new ReplicateHTTP(this.secretExposer.REPLICATE_API_KEY),
        ];
        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<Llama2ModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions = {
            top_p: modelOpts?.top_p,
            max_new_tokens: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            prompt,
        };
        if (!draftOptions.prompt.startsWith('\n[INST]')) {
            draftOptions.prompt = `\n[INST]${draftOptions.prompt}[/INST]`;
        }
        if (modelOpts?.messages) {
            const messagesPrompt = modelOpts.messages.map((x) => {
                if (!x.content) {
                    return;
                }
                if (x.role === 'assistant') {
                    return `\n${x.content}`;
                } else if (x.role === 'user' || x.role === 'system') {
                    return `\n[INST] ${x.content} [/INST]`;
                }

                return '';
            }).join('');
            draftOptions.prompt = `${messagesPrompt}${draftOptions.prompt}`;
        }

        if (modelOpts?.system) {
            draftOptions.system_prompt = modelOpts.system;
        }

        const opts = Llama2ModelOptions.from(draftOptions);

        const numTokens = estimateBPEToken(opts.prompt!);
        this.logger.debug(`Calling ${(this.constructor as typeof Llama2).modelName} by ${client.name} approx ${numTokens} tokens`);

        if (!draftOptions.stream) {
            const p = await client.createPrediction(
                (this.constructor as typeof Llama2).replicateImage,
                opts, undefined, undefined, requestOptions
            );
            const r = await client.pollPrediction(p.data.id, undefined, undefined, requestOptions);

            this.logger.debug(`Received response from ${(this.constructor as typeof Llama2).modelName} by ${client.name}, ${r.output?.length} tokens.`);

            return r.output?.join('') || '' as any;
        }

        this.logger.debug(`Streaming response from ${(this.constructor as typeof Llama2).modelName} by ${client.name}`);
        const stream = new Readable({ encoding: 'utf-8', highWaterMark: 1024 * 1024 });
        stream._read = () => undefined;

        const p = await client.createStreamPrediction(
            (this.constructor as typeof Llama2).replicateImage,
            opts, undefined, undefined, requestOptions
        );

        const upstream = await client.expectStream(p.parsed.urls.stream!, requestOptions);


        upstream.on('data', (sse) => {
            if (sse.event === 'output') {
                stream.push(`${sse.data}`);
            }
        });
        upstream.on('error', (err) => stream.destroy(err));
        upstream.on('end', () => stream.push(null));

        return stream as any;
    }
}


@injectable()
export class Llama2_7b extends Llama2 {
    static override description = 'Llama2 7b Chat';
    static override aliases = ['llama2-7b-chat', 'llama-2-7b-chat'];

    static override modelName = 'llama2-7b-chat';

    // https://replicate.com/meta/llama-2-7b-chat/versions
    static override replicateImage = '8e6975e5ed6174911a6ff3d60540dfd4844201974602551e10e9e87ab143d81e';
}

@injectable()
export class Llama2_13b extends Llama2 {
    static override description = 'Llama2 13b Chat';
    static override aliases = ['llama2-13b-chat', 'llama-2-13b-chat'];

    static override modelName = 'llama2-13b-chat';

    // https://replicate.com/meta/llama-2-13b-chat/versions
    static override replicateImage = '02e509c789964a7ea8736978a43525956ef40397be9033abf9fd2badfe68c9e3';
}
