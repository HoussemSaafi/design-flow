import { Prop } from "civkit";
import { AbstractLLM } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";

import { countGPTToken } from "../../utils/openai";
import { ChatGPT, ChatGPTFunctionCall, ChatGPTMessage, ChatGPTModelOptions } from './gpt-35';

export class GPT4ModelOptions extends ChatGPTModelOptions {
    @Prop({
        default: 'gpt-4',
    })
    override model!: string;

    @Prop({
        required: true,
        desc: 'The messages to generate chat completions for, in the [chat format](/docs/guides/chat/introduction).',
        arrayOf: ChatGPTMessage,
        validateCollection: (messages: ChatGPTMessage[]) => _.sum(messages.map((m) => countGPTToken(m.content, 'gpt-4'))) <= 8192,
    })
    override messages!: ChatGPTMessage[];

    @Prop({
        desc: 'The maximum number of [tokens](/tokenizer) to generate in the completion.  The token count of your prompt plus `max_tokens` cannot exceed the model\'s context length. Most models have a context length of 2048 tokens (except for the newest models, which support 4096).',
        validate: (val: number) => val >= 1 && val <= 8192,
    })
    override max_tokens?: number;

}

export class GPT432KModelOptions extends GPT4ModelOptions {
    @Prop({
        default: 'gpt-4',
    })
    override model!: string;

    @Prop({
        required: true,
        desc: 'The messages to generate chat completions for, in the [chat format](/docs/guides/chat/introduction).',
        arrayOf: ChatGPTMessage,
        validateCollection: (messages: ChatGPTMessage[]) => _.sum(messages.map((m) => countGPTToken(m.content, 'gpt-4'))) <= 32768,
    })
    override messages!: ChatGPTMessage[];

    @Prop({
        desc: 'The maximum number of [tokens](/tokenizer) to generate in the completion.  The token count of your prompt plus `max_tokens` cannot exceed the model\'s context length. Most models have a context length of 2048 tokens (except for the newest models, which support 4096).',
        validate: (val: number) => val >= 1 && val <= 32768,
    })
    override max_tokens?: number;
}

@injectable()
export class GPT4 extends ChatGPT implements AbstractLLM<GPT4ModelOptions, string | ChatGPTFunctionCall>{
    static override description = 'OpenAI GPT-4 Model';
    static override aliases = ['gpt4', 'gpt-4'];
    static override streamingSupported = true;
    static override windowSize = 8192;
    static override modelOptionsType = GPT4ModelOptions;

    static override modelName = 'gpt-4';

}


@injectable()
export class GPT432K extends ChatGPT implements AbstractLLM<GPT432KModelOptions, string | ChatGPTFunctionCall>{
    static override description = 'OpenAI GPT-4 Model with 32k window';
    static override aliases = ['gpt4-32k', 'gpt-4-32k'];
    static override streamingSupported = true;
    static override windowSize = 32768;
    static override modelOptionsType = GPT432KModelOptions;

    static override modelName = 'gpt-4-32k';

}