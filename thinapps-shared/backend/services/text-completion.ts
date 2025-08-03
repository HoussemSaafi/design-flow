import { AsyncService, DownstreamServiceFailureError, HTTPServiceRequestOptions, delay, marshalErrorLike } from 'civkit';
import { AzureOpenAIHTTP } from '../3rd-party/azure-openai';
import { OpenAIHTTP } from '../3rd-party/openai';
import { Logger } from '../services/logger';
import { SecretExposer } from '../services/secrets';
import { CreateCompletionRequest, CreateChatCompletionRequest } from 'openai';
import { InputServerEventStream } from '../lib/transform-server-event-stream';
import { singleton, container } from 'tsyringe';
import _ from 'lodash';
import { Readable } from 'stream';
import { countGPTToken } from '../utils';
import { getFilteredTextStream } from '../lib/filtered-text-stream';
import { AnthropicHTTP, CLAUDE_MODELS, ClaudeSamplingParameters } from '../3rd-party';

export type GPT_MODELS = 'gpt-3.5-turbo' | 'gpt-4' | 'text-davinci-003';
export interface TextCompletionFunc {
    (prompt: string, opts?: Partial<
        CreateCompletionRequest & CreateChatCompletionRequest & CustomGPTCompletionOptions
    > & { stream?: false }, requestOptions?: HTTPServiceRequestOptions): Promise<string>;
    (prompt: string, opts?: Partial<
        CreateCompletionRequest & CreateChatCompletionRequest & CustomGPTCompletionOptions
    > & { stream: true }, requestOptions?: HTTPServiceRequestOptions): Promise<InputServerEventStream>;
}

export interface CustomGPTCompletionOptions {
    system?: string;
}

export interface TextCompletionBizFunc {
    (gpt: TextCompletionFunc, requestOptions?: HTTPServiceRequestOptions): Promise<unknown>
}

@singleton()
export class TextCompletionService extends AsyncService {
    openai!: OpenAIHTTP;
    azure!: AzureOpenAIHTTP;
    claude!: AnthropicHTTP;

    gptProviders: Array<OpenAIHTTP | AzureOpenAIHTTP> = [];
    claudeProviders: Array<AnthropicHTTP> = [];

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.openai = new OpenAIHTTP(this.secretExposer.OPENAI_API_KEY);
        this.azure = new AzureOpenAIHTTP(this.secretExposer.AZURE_API_KEY);
        this.claude = new AnthropicHTTP(this.secretExposer.ANTHROPIC_API_KEY);

        this.gptProviders = [
            this.azure,
            this.openai,
        ];

        this.claudeProviders = [
            this.claude,
        ]

        this.emit('ready');
    }

    *iterGPTCompletionProviders(
        inputPreferredModel: GPT_MODELS, commonOptions:
            Partial<CreateCompletionRequest & CreateChatCompletionRequest & CustomGPTCompletionOptions> = {
                temperature: 0.5,
                max_tokens: 2000,
                top_p: 1,
                frequency_penalty: 0.5,
                presence_penalty: 0,
            },
        reversePreference = false
    ): Generator<TextCompletionFunc, TextCompletionFunc> {
        let preferredModel = inputPreferredModel;
        let noProvider = true;
        while (true) {
            noProvider = true
            for (const provider of reversePreference ? [...this.gptProviders].reverse() : this.gptProviders) {
                if (provider.supportedChatCompletionModels.includes(preferredModel)) {
                    noProvider = false;

                    const worker = (prompt: string, modelOptions?: Partial<
                        CreateCompletionRequest & CreateChatCompletionRequest & CustomGPTCompletionOptions
                    >, requestOptions?: HTTPServiceRequestOptions) => {
                        const query = {
                            ...commonOptions,
                            messages: [],
                            ...modelOptions,
                            model: preferredModel,
                        };
                        if (query.system) {
                            query.messages.unshift({ role: 'system', content: query.system });
                            delete query.system;
                        }
                        query.messages.push({ role: 'user', content: prompt });

                        const numTokens = _.sum(query.messages.map((x) => countGPTToken(x.content, preferredModel)));
                        this.logger.debug(`Calling GPT chat model ${preferredModel} by ${provider.constructor.name} approx ${numTokens} tokens`);

                        return provider.chatCompletions(query as CreateChatCompletionRequest, requestOptions).then((r) =>
                            query.stream ? (r.data as any as Readable).pipe(
                                getFilteredTextStream('data.choices[0].delta.content')
                            ) : _.get(r.data, 'choices[0].message.content') || ''
                        );
                    };
                    Object.defineProperty(worker, 'name', { value: `chatCompletionsProvidedBy${provider.constructor.name}` });

                    yield worker as TextCompletionFunc;
                }
                if (provider.supportedCompletionModels.includes(preferredModel)) {
                    noProvider = false;
                    const worker = (prompt: string, options?: Partial<
                        CreateCompletionRequest & CreateChatCompletionRequest & CustomGPTCompletionOptions
                    >, requestOptions?: HTTPServiceRequestOptions) => {
                        const query = {
                            ...commonOptions,
                            ...options,
                            model: preferredModel,
                            prompt,
                        };
                        if (query.system) {
                            delete query.system;
                        }

                        const numTokens = countGPTToken(query.prompt, preferredModel);
                        this.logger.debug(`Calling GPT model ${preferredModel} by ${provider.constructor.name} approx ${numTokens} tokens`);

                        return provider.completions(query, requestOptions).then((r) =>
                            query.stream ?
                                (r.data as any as Readable).pipe(getFilteredTextStream('choices[0].text')) :
                                _.get(r.data, 'choices[0].text') || ''
                        );
                    };
                    Object.defineProperty(worker, 'name', { value: `completionsProvidedBy${provider.constructor.name}` });

                    yield worker as TextCompletionFunc;
                }
            }

            if (preferredModel === 'gpt-4') {
                preferredModel = 'gpt-3.5-turbo';
                continue;
            }

            if (noProvider) {
                throw new Error(`No provider for model ${preferredModel}`);
            }

            // else if (preferredModel === 'gpt-3.5-turbo') {
            //     preferredModel = 'text-davinci-003';
            // } else if (preferredModel === 'text-davinci-003') {
            //     preferredModel = 'gpt-3.5-turbo';
            // }
        }
    }

    async withGPTProvider<T extends Parameters<this['iterGPTCompletionProviders']> =
        Parameters<this['iterGPTCompletionProviders']>,
        P extends TextCompletionBizFunc = TextCompletionBizFunc
    >(
        model: T[0],
        func: P,
        runOptions?: {
            modelOptions?: T[1];
            maxTimeout?: number;
            maxTry?: number;
            delayFactor?: number;
            reverseProviderPreference?: boolean;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;
        const maxTimeout = runOptions?.maxTimeout || undefined;

        let i = 0;
        for (const gpt of this.iterGPTCompletionProviders(model, runOptions?.modelOptions, runOptions?.reverseProviderPreference)) {
            try {
                // this.logger.debug(`Calling GPT model ${model} with ${gpt.name}`);
                const t0 = Date.now();

                let r: Awaited<ReturnType<P>>;
                if (maxTimeout) {
                    let timer: any = undefined;
                    const rejectPromise = new Promise((_, reject) => timer = setTimeout(reject, maxTimeout));
                    const resultPromise = func(gpt) as Promise<ReturnType<P>>;
                    const final = await Promise.race([resultPromise, rejectPromise]).finally(() => timer && clearTimeout(timer));
                    r = final as Awaited<ReturnType<P>>;
                } else {
                    r = await func(gpt) as Awaited<ReturnType<P>>;
                }

                this.logger.debug(`Call succeeded. GPT model ${model} with ${gpt.name} in ${Date.now() - t0}ms.`);

                return r;
            } catch (e: any) {
                if (e?.response?.status === 400 && !e.message.includes('filtered')) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${gpt.name}. Non-recoverable error.`, { error: marshalErrorLike(e) });
                    throw new DownstreamServiceFailureError({ error: e });
                    // throw e;
                }
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${gpt.name}. No tries left.`, { error: marshalErrorLike(e) });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${gpt.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e) });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }


    *iterClaudeCompletionProviders(
        inputPreferredModel: CLAUDE_MODELS, commonOptions:
            Partial<ClaudeSamplingParameters & CustomGPTCompletionOptions> = {
                temperature: 0.5,
                top_p: 1,
            }
    ): Generator<TextCompletionFunc, TextCompletionFunc> {
        let preferredModel = inputPreferredModel;

        let noProvider = true;
        while (true) {
            noProvider = true;
            for (const provider of this.claudeProviders) {
                if (provider.supportedCompletionModels.includes(preferredModel)) {
                    noProvider = false;

                    const worker = (prompt: string, options?: Partial<
                        ClaudeSamplingParameters & CustomGPTCompletionOptions
                    >, requestOptions?: HTTPServiceRequestOptions) => {
                        const query = {
                            ...commonOptions,
                            ...options,
                            model: preferredModel,
                            prompt,
                        };

                        const numTokens = countGPTToken(prompt, 'text-davinci-003');
                        this.logger.debug(`Calling Claude model ${preferredModel} by ${provider.constructor.name} approx ${numTokens} tokens`);

                        return provider.chatCompletions(query, requestOptions).then((r) =>
                            query.stream ? (r.data as any as Readable).pipe(
                                getFilteredTextStream('completion')
                            ) : _.get(r.data, 'completion') || ''
                        );
                    };
                    Object.defineProperty(worker, 'name', { value: `chatCompletionsProvidedBy${provider.constructor.name}` });

                    yield worker as TextCompletionFunc;
                }
            }

            if (preferredModel === 'claude-v1') {
                preferredModel = 'claude-instant-v1';
                continue;
            } else if (preferredModel === 'claude-v1-100k') {
                preferredModel = 'claude-instant-v1-100k';
                continue;
            }

            if (noProvider) {
                throw new Error(`No provider for model ${preferredModel}`);
            }
        }
    }

    async withClaudeProvider<T extends Parameters<this['iterClaudeCompletionProviders']> =
        Parameters<this['iterClaudeCompletionProviders']>,
        P extends TextCompletionBizFunc = TextCompletionBizFunc
    >(
        model: T[0],
        func: P,
        runOptions?: {
            modelOptions?: T[1]
            maxTry?: number;
            delayFactor?: number;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const claude of this.iterClaudeCompletionProviders(model, runOptions?.modelOptions)) {
            try {
                // this.logger.debug(`Calling Claude model ${model} with ${claude.name}`);
                const t0 = Date.now();
                const r = await func(claude) as Awaited<ReturnType<P>>;
                this.logger.debug(`Call succeeded. Claude model ${model} with ${claude.name} in ${Date.now() - t0}ms.`);

                return r;
            } catch (e: any) {
                if (e?.response?.status === 400 && !e.message.includes('filtered')) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${claude.name}. Non-recoverable error.`, { error: marshalErrorLike(e) });
                    throw new DownstreamServiceFailureError({ error: e });
                    // throw e;
                }
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${claude.name}. No tries left.`, { error: marshalErrorLike(e) });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${claude.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e) });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }
}

const instance = container.resolve(TextCompletionService);
export default instance;
