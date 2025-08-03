import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import _ from "lodash";
import { injectable } from "tsyringe";

import { AbstractLLM, DependsOnOptions, LLMModelOptions } from "./base";
import { CohereHTTP } from "../../3rd-party/cohere";
import { SecretExposer } from "../secrets";
import { countGPTToken as estimateBPEToken } from "../../utils/openai";
import { Logger } from "../logger";

export enum COHERE_LIKELIHOODS {
    GENERATION = 'GENERATION',
    ALL = 'ALL',
    NONE = 'NONE',
}

export enum COHERE_TRUNCATION {
    START = 'START',
    END = 'END',
    NONE = 'NONE',
}

export class CohereCommandModelOptions extends AutoCastable {

    @Prop()
    model?: string | 'command' | 'command-nightly' | 'command-light' | 'command-light-nightly';

    @Prop({
        validate: (val: string) => estimateBPEToken(val) <= 4096,
        required: true
    })
    prompt!: string;


    @Prop({
        desc: 'Defaults to 1, min value of 1, max value of 5. Denotes the maximum number of generations that will be returned.',
        validate: (val: number) => val >= 1 && val <= 5,
    })
    num_generations?: number;

    @Prop({
        desc: 'Denotes the number of tokens to predict per generation, defaults to 20. See BPE Tokens for more details.',
        validate: (val: number) => val >= 1 && val <= 4096,
    })
    max_tokens?: number;

    @Prop({
        desc: 'The ID of a custom playground preset. You can create presets in the playground. If you use a preset, the prompt parameter becomes optional, and any included parameters will override the preset\'s parameters.',
    })
    preset?: string;

    @Prop({
        desc: 'Defaults to 0.75, min value of 0.0, max value of 5.0. A non-negative float that tunes the degree of randomness in generation. Lower temperatures mean less random generations. See Temperature for more details.',
        validate: (val: number) => val >= 0.00 && val <= 5.0,
    })
    temperature?: number;

    @Prop({
        desc: 'Defaults to 0(disabled), which is the minimum. Maximum value is 500. Ensures only the top k most likely tokens are considered for generation at each step.',
        validate: (val: number) => val >= 0 && val <= 500 && _.isInteger(val),
    })
    k?: number;

    @Prop({
        desc: 'Defaults to 0.75. Set to 1.0 or 0 to disable. If set to a probability 0.0 < p < 1.0, it ensures that only the most likely tokens, with total probability mass of p, are considered for generation at each step. If both k and p are enabled, p acts after k.',
        validate: (val: number) => val >= 0.00 && val <= 1.0,
    })
    p?: number;

    @Prop({
        desc: 'Defaults to 0.0, min value of 0.0, max value of 1.0. Can be used to reduce repetitiveness of generated tokens. The higher the value, the stronger a penalty is applied to previously present tokens, proportional to how many times they have already appeared in the prompt or prior generation.',
        validate: (val: number) => val >= 0.00 && val <= 1.0,
    })
    frequency_penalty?: number;

    @Prop({
        desc: 'Defaults to 0.0, min value of 0.0, max value of 1.0. Can be used to reduce repetitiveness of generated tokens. Similar to frequency_penalty, except that this penalty is applied equally to all tokens that have already appeared, regardless of their exact frequencies.',
        validate: (val: number) => val >= 0.00 && val <= 1.0,
    })
    presence_penalty?: number;

    @Prop({
        desc: 'The generated text will be cut at the beginning of the earliest occurence of an end sequence. The sequence will be excluded from the text.',
        arrayOf: String
    })
    end_sequences?: string[];

    @Prop({
        desc: 'The generated text will be cut at the end of the earliest occurence of a stop sequence. The sequence will be included the text.',
        arrayOf: String
    })
    stop_sequences?: string[];

    @Prop({
        desc: `One of GENERATION|ALL|NONE to specify how and if the token likelihoods are returned with the response. Defaults to NONE.

        If GENERATION is selected, the token likelihoods will only be provided for generated text.

        If ALL is selected, the token likelihoods will be provided both for the prompt and the generated text.`,
        type: COHERE_LIKELIHOODS,
    })
    return_likelihoods?: COHERE_LIKELIHOODS;

    @Prop({
        desc: `Used to prevent the model from generating unwanted tokens or to incentivize it to include desired tokens. The format is {token_id: bias} where bias is a float between -10 and 10. Tokens can be obtained from text using Tokenize.

        For example, if the value {'11': -10} is provided, the model will be very unlikely to include the token 11 ("\n", the newline character) anywhere in the generated text. In contrast {'11': 10} will result in generations that nearly only contain that token. Values between -10 and 10 will proportionally affect the likelihood of the token appearing in the generated text.

        Note: logit bias may not be supported for all custom models.`,
        dictOf: Number,
    })
    logit_bias?: Record<string, number>;

    @Prop({
        desc: `One of NONE|START|END to specify how the API will handle inputs longer than the maximum token length.

        Passing START will discard the start of the input. END will discard the end of the input. In both cases, input is discarded until the remaining input is exactly the maximum input token length for the model.

        If NONE is selected, when the input exceeds the maximum input token length an error will be returned.`,
        type: COHERE_TRUNCATION,
    })
    truncate?: COHERE_TRUNCATION;

}

@injectable()
export class CohereCommand extends AbstractLLM<CohereCommandModelOptions> {
    static override description = 'Cohere Command';
    static override aliases = ['command', 'cohere-command', 'cogenerate'];
    static override streamingSupported = false;
    static override chatOptimized = false;
    static override windowSize = 4096;
    static override modelOptionsType = CohereCommandModelOptions;

    static modelName = 'command';

    override clients: Array<CohereHTTP> = [];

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
            new CohereHTTP(this.secretExposer.COHERE_API_KEY),
        ];
        this.emit('ready');
    }

    override async _run<U extends LLMModelOptions<CohereCommandModelOptions>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U>> {
        const modelName = (this.constructor as typeof CohereCommand).modelName;
        if (modelOpts?.stream) {
            throw new Error('Streaming is not supported for this model');
        }

        const draftOptions = {
            temperature: modelOpts?.temperature,
            ...modelOpts?.modelSpecific,
            stream: modelOpts?.stream,
            prompt,
            model: modelName,
            truncate: COHERE_TRUNCATION.NONE,
        };
        if (modelOpts?.top_p) {
            draftOptions.p = modelOpts.top_p;
        }
        if (modelOpts?.max_tokens) {
            draftOptions.max_tokens = modelOpts.max_tokens;
        }
        if (modelOpts?.messages) {
            const messagesPrompt = modelOpts.messages.map((x) => {
                if (!x.content) {
                    return '';
                }
                if (x.role === 'assistant') {
                    return `\n\nAssistant: ${x.content}`;
                } else if (x.role === 'user') {
                    return `\n\nUser: ${x.content}`;
                } else if (x.role === 'system') {
                    return `\n\nUser: ${x.content}`;
                }

                return ``;
            }).join('');
            draftOptions.prompt = `${messagesPrompt}\n\nUser: ${draftOptions.prompt}\n\nAssistant:`;
        }

        if (modelOpts?.system) {
            draftOptions.prompt = `${modelOpts.system}\n\n${draftOptions.prompt}`;
        }

        const opts = ((this.constructor as typeof CohereCommand).modelOptionsType).from(draftOptions);

        const numTokens = estimateBPEToken(opts.prompt!);
        this.logger.debug(`Calling ${modelName} by ${client.name} approx ${numTokens} tokens`);

        const r = await client.generate(
            opts, requestOptions
        );

        const resp = _.get(r.data, 'generations[0].text');
        this.logger.debug(`Received response from ${modelName} by ${client.name}, ${estimateBPEToken(resp)} tokens.`);

        return resp || '' as any;
    }
}

@injectable()
export class CohereCommandLight extends CohereCommand {
    static override description = 'Cohere Command Light';
    static override aliases = ['command-light', 'cohere-command-light'];
    static override streamingSupported = false;
    static override windowSize = 4096;
    static override modelOptionsType = CohereCommandModelOptions;

    static override modelName = 'command-light';
}
