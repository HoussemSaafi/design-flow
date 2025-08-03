import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { ReplicateHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import { Readable } from "stream";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";
import _ from "lodash";
import { injectable } from "tsyringe";


export class CodeLlamaModelOptions extends AutoCastable {

    @Prop()
    prompt?: string;

    @Prop({
        desc: 'Maximum number of tokens to generate. A word is generally 2-3 tokens (minimum: 1)',
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    max_new_tokens?: number;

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
        validate: (val: number) => val >= 0,
    })
    top_k?: number;

    @Prop({
        desc: 'Whether to stream back partial progress. If set, tokens will be sent as data-only [server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events#Event_stream_format) as they become available.'
    })
    stream?: boolean;

    @Prop({
        desc: `A comma-separated list of sequences to stop generation at. For example, '<end>,<stop>' will stop generation at the first instance of 'end' or '<stop>'.`
    })
    stop_sequences?: string;
}

export class CodeLlamaInstructModelOptions extends CodeLlamaModelOptions {

    @Prop({
        default: '',
    })
    system_prompt?: string;
}


@injectable()
export class CodeLlama34B extends AbstractLLM<CodeLlamaModelOptions> {
    static override description = 'A 34 billion parameter Llama tuned for coding and conversation';
    static override aliases = ['codellama-34b', 'codellama'];
    static override streamingSupported = true;
    static override chatOptimized = false;
    static override windowSize = 100_000;
    static override modelOptionsType = CodeLlamaModelOptions;

    static modelName = 'codellama-34b';

    // https://replicate.com/meta/codellama-34b/versions
    static replicateImage = 'a393d61e6dff99d04f2963ed827ddc9878cabed32c35cd11e364b153def1a85f';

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

    override async _run<U extends LLMModelOptions<CodeLlamaModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const draftOptions: any = {
            top_p: modelOpts?.top_p,
            max_new_tokens: modelOpts?.max_tokens,
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            prompt,
        };
        if ((this.constructor as typeof CodeLlama34B).chatOptimized && !draftOptions.prompt.startsWith('\n[INST]')) {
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

                    if ((this.constructor as typeof CodeLlama34B).chatOptimized) {
                        return `\n[INST] ${x.content} [/INST]`;
                    }

                    return `\n${x.content}`;
                }

                return '';
            }).join('');
            draftOptions.prompt = `${messagesPrompt}${draftOptions.prompt}`;
        }

        if (modelOpts?.system) {
            draftOptions.system_prompt = modelOpts.system;
        }

        const opts = (this.constructor as typeof CodeLlama34B).modelOptionsType.from(draftOptions);

        const numTokens = estimateBPEToken(opts.prompt!);
        this.logger.debug(`Calling ${(this.constructor as typeof CodeLlama34B).modelName} by ${client.name} approx ${numTokens} tokens`);

        if (!draftOptions.stream) {
            const p = await client.createPrediction(
                (this.constructor as typeof CodeLlama34B).replicateImage,
                opts, undefined, undefined, requestOptions
            );
            const r = await client.pollPrediction(p.data.id, undefined, undefined, requestOptions);

            this.logger.debug(`Received response from ${(this.constructor as typeof CodeLlama34B).modelName} by ${client.name}, ${r.output?.length} tokens.`);

            return r.output?.join('') || '' as any;
        }

        this.logger.debug(`Streaming response from ${(this.constructor as typeof CodeLlama34B).modelName} by ${client.name}`);
        const stream = new Readable({ encoding: 'utf-8', highWaterMark: 1024 * 1024 });
        stream._read = () => undefined;

        const p = await client.createStreamPrediction(
            (this.constructor as typeof CodeLlama34B).replicateImage,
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
export class CodeLlama34BInstruct extends CodeLlama34B {
    static override description = 'A 34 billion parameter Llama tuned for coding and conversation';
    static override aliases = ['codellama-34b-instruct', 'codellama-instruct'];
    static override chatOptimized = true;
    static override modelOptionsType = CodeLlamaInstructModelOptions;
    static override modelName = 'codellama-34b-instruct';

    // https://replicate.com/meta/codellama-34b-instruct
    static override replicateImage = 'd12bd85bfbbaa88d4b8607aed1533951faeb62fe6c941a509ca68bdcbd0eb1e8';
}

@injectable()
export class CodeLlama34BPython extends CodeLlama34B {
    static override description = 'A 34 billion parameter Llama tuned for coding with Python';
    static override aliases = ['codellama-34b-python', 'codellama-python'];

    static override modelName = 'codellama-34b-python';

    // https://replicate.com/meta/codellama-34b-python/versions
    static override replicateImage = 'b122befffaa8235c8d0c3f90b69dc7c7b61f810bd660358874aaea26d31a5940';
}

@injectable()
export class CodeLlama13BInstruct extends CodeLlama34BInstruct {
    static override description = 'A 13 billion parameter Llama tuned for coding and conversation';
    static override aliases = ['codellama-13b-instruct'];

    static override modelName = 'codellama-13b-instruct';

    // https://replicate.com/meta/codellama-13b-instruct
    static override replicateImage = 'be553392065353425e0f0193d2a896d6a5ff201549f5d7cd9180c8dfdeac39ed';
}

@injectable()
export class CodeLlama13BPython extends CodeLlama34B {
    static override description = 'A 13 billion parameter Llama tuned for coding with Python';
    static override aliases = ['codellama-13b-python'];

    static override modelName = 'codellama-13b-python';

    // https://replicate.com/meta/codellama-13b-python/versions
    static override replicateImage = 'f7f3a7e9876784f44c970ce0fc0d3aa792ac1570752b9f3b610d6e8ce0bf3220';
}

@injectable()
export class CodeLlama13B extends CodeLlama34B {
    static override description = 'A 13 billion parameter Llama tuned for code completion';
    static override aliases = ['codellama-13b'];

    static override modelName = 'codellama-13b';

    // https://replicate.com/meta/codellama-13b
    static override replicateImage = '784959be802aa8541543e020ea619c52e89f370627fc3f2ad10162edbc77f60c';
}

@injectable()
export class CodeLlama7BInstruct extends CodeLlama34BInstruct {
    static override description = 'A 7 billion parameter Llama tuned for coding and conversation';
    static override aliases = ['codellama-7b-instruct'];

    static override modelName = 'codellama-7b-instruct';

    // https://replicate.com/meta/codellama-7b-instruct
    static override replicateImage = '534d3452e9398612a822f61145e287c298ebd8f3d05db8160f6be9dfcfcd5e4d';
}

@injectable()
export class CodeLlama7BPython extends CodeLlama34B {
    static override description = 'A 7 billion parameter Llama tuned for coding with Python';
    static override aliases = ['codellama-7b-python'];

    static override modelName = 'codellama-7b-python';

    // https://replicate.com/meta/codellama-7b-python/versions
    static override replicateImage = '27009070dd7c1166317c35cd637f3cb9170e43d38234110089ea355a85a67deb';
}

@injectable()
export class CodeLlama7B extends CodeLlama34B {
    static override description = 'A 7 billion parameter Llama tuned for code completion';
    static override aliases = ['codellama-7b'];

    static override modelName = 'codellama-7b';

    // https://replicate.com/meta/codellama-7b
    static override replicateImage = '3ac6e93b700c3254c07a3b5a36b6255e01955d927c793bc957a5bb216fceb4e1';
}
