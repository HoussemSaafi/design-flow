import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { ReplicateHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import { Readable } from "stream";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";
import { once } from "events";
import _ from "lodash";
import { injectable } from "tsyringe";


export class VicunaModelOptions extends AutoCastable {

    @Prop({
        validate: (val: string) => estimateBPEToken(val) <= 4096,
    })
    prompt?: string;


    @Prop({
        desc: 'Maximum number of tokens to generate. A word is generally 2-3 tokens (minimum: 1)',
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    max_tokens?: number;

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
        desc: 'Whether to stream back partial progress. If set, tokens will be sent as data-only [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format) as they become available, with the stream terminated by a `data: [DONE]` message.'
    })
    stream?: boolean;


    @Prop({
        desc: 'Penalty for repeated words in generated text; 1 is no penalty, values greater than 1 discourage repetition, less than 1 encourage it. (minimum: 0.01; maximum: 5)',
        validate: (val: number) => val >= 0.01 && val <= 5.0,
    })
    repetition_penalty?: number;

    @Prop({
        desc: 'Seed for random number generator, for reproducibility (minimum: -1)',
        validate: (val: number) => val >= -1 && _.isInteger(val),
    })
    seed?: number;
}

@injectable()
export class Vicuna13B extends AbstractLLM<VicunaModelOptions> {
    static override description = 'Vicuna 13b';
    static override aliases = ['vicuna-13b', 'vicuna'];
    static override streamingSupported = true;
    static override chatOptimized = false;
    static override windowSize = 4096;
    static override modelOptionsType = VicunaModelOptions;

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

    override async _run<U extends LLMModelOptions<VicunaModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions = {
            top_p: modelOpts?.top_p,
            max_tokens: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            prompt,
        };
        if (!draftOptions.prompt.startsWith('\n\nUser:')) {
            draftOptions.prompt = `\n\nUser: ${draftOptions.prompt}\n\nAssistant:`;
        }
        if (modelOpts?.messages) {
            const messagesPrompt = modelOpts.messages.map((x) => {
                if (!x.content) {
                    return;
                }
                if (x.role === 'assistant') {
                    return `\n\nAssistant: ${x.content}`;
                } else if (x.role === 'user' || x.role === 'system') {
                    return `\n\nUser: ${x.content}`;
                }

                return '';
            }).join('');
            draftOptions.prompt = `${messagesPrompt}${draftOptions.prompt}`;
        }

        if (modelOpts?.system) {
            draftOptions.prompt = `\n\nUser: ${modelOpts.system}\n\n${draftOptions.prompt}`;
        }

        const opts = VicunaModelOptions.from(draftOptions);

        const numTokens = estimateBPEToken(opts.prompt!);
        this.logger.debug(`Calling vicuna-13b by ${client.name} approx ${numTokens} tokens`);

        const p = await client.createPrediction(
            // https://replicate.com/replicate/vicuna-13b/versions
            `6282abe6a492de4145d7bb601023762212f9ddbbe78278bd6771c8b3b2f2a13b`,
            opts, undefined, undefined, requestOptions
        );

        if (draftOptions.stream) {
            this.logger.debug(`Streaming response from vicuna-13b by ${client.name}`);
            const stream = new Readable({ encoding: 'utf-8' });
            stream._read = () => undefined;

            const runTheStream = async () => {
                let offset = 0;
                for await (const x of client.iterPollPrediction(p.data.id, undefined, undefined, requestOptions)) {
                    // https://replicate.com/replicate/vicuna-13b/api#output-schema
                    // Output being string[];
                    if (x.output?.length) {
                        const shouldContinue = stream.push(x.output.slice(offset).join(''));
                        offset = x.output.length;

                        // Back pressure
                        if (!shouldContinue) {
                            await once(stream, 'drain');
                        }
                    }
                }
                // End the stream
                stream.push(null);
            };

            runTheStream().catch((err) => stream.destroy(err));

            return stream as any;
        }

        const r = await client.pollPrediction(p.data.id, undefined, undefined, requestOptions);

        this.logger.debug(`Received response from vicuna-13b by ${client.name}, ${r.output?.length} tokens.`);

        return r.output?.join('') || '' as any;
    }
}
