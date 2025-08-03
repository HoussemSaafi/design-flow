import {
    ApplicationError, AsyncService, AutoCastable, DownstreamServiceFailureError,
    HTTPServiceRequestOptions, LoggerInterface, OpenAPIManager, Prop,
    autoConstructor, delay, marshalErrorLike
} from 'civkit';
import { InputServerEventStream } from '../../lib/transform-server-event-stream';
import { Readable, isReadable } from 'stream';
import { HarmfulContentError } from '../../lib/errors';

export interface LLMModelOptions<T> {
    system?: string;
    messages?: { role: 'user' | 'system' | 'assistant' | string, content: string, name?: string;[k: string]: any; }[];
    stream?: boolean;
    max_tokens?: number;
    temperature?: number;
    top_p?: number;
    top_k?: number;
    n?: number;

    functions?: any[];
    function_call?: { name: string; } | string;

    modelSpecific?: Partial<T>;
}

export interface FunctionCallResult {
    name: string, arguments: string;
}

const FUNCTION_NAME = 'return';
const FUNCTION_DESCRIPTION = 'Return and continue to execute down-stream programmes with requested JSON data.';
function replaceNewlinesInJSONString(jsonString: string) {
    const chunks: string[] = [];
    let isInString = false;
    let isEscaped = false;

    for (let i = 0; i < jsonString.length; i++) {
        const char = jsonString[i];

        if (!isInString && char === '"') {
            // Start of a string
            isInString = true;
            isEscaped = false;
            chunks.push(char);
        } else if (isInString && char === '\\' && !isEscaped) {
            // Escape character
            isEscaped = true;
            chunks.push(char);
        } else if (isInString && isEscaped) {
            // Character after an escape character
            isEscaped = false;
            chunks.push(char);
        } else if (isInString && char === '"') {
            // End of a string
            isInString = false;
            chunks.push(char);
        } else if (isInString && (char === '\n' || char === '\r')) {
            // Newline or carriage return character inside a string
            chunks.push(char === '\n' ? '\\n' : '\\r');
        } else {
            // Any other character outside a string
            // or any non-newline or non-carriage return character inside a string
            chunks.push(char);
        }
    }

    return chunks.join('');
}

const JSONSchemaCache = new WeakMap<typeof LLMDto, any>();

export class LLMDto extends AutoCastable {
    static fromFunctionCall(input: FunctionCallResult): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(input.arguments);

        return super.from(r);
    }

    static fromString(input: string): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(replaceNewlinesInJSONString(input));

        return super.from(r);
    }

    static get JSONSchema() {
        if (JSONSchemaCache.has(this)) {
            return JSONSchemaCache.get(this);
        }

        const openAPIManager = new OpenAPIManager();
        openAPIManager.enrichDescriptions = false;

        const schema = openAPIManager.constructorToOpenAPISchema(this, 'input', false);

        JSONSchemaCache.set(this, schema);

        return schema;
    }


    static toFunctionCallPartialOptions() {
        const funcDesc = {
            name: FUNCTION_NAME,
            description: FUNCTION_DESCRIPTION,
            parameters: this.JSONSchema,
        };

        return {
            functions: [funcDesc],
            function_call: { name: FUNCTION_NAME },
        };
    }
}

function constructFunctionCallPartialOptionsFor(cls: typeof String | typeof Number | typeof Boolean) {
    const funcDesc = {
        name: FUNCTION_NAME,
        description: FUNCTION_DESCRIPTION,
        parameters: {
            type: 'object',
            properties: {
                data: {
                    type: cls.name.toLowerCase(),
                    description: 'The JSON data down-stream programs will receive.'
                },
            },
            required: ['data']
        }
    };

    return {
        functions: [funcDesc],
        function_call: { name: FUNCTION_NAME },
    };
}

function parsePrimitiveFromFunctionCall(ret: { name: string, arguments: string; }) {
    const r = JSON.parse(replaceNewlinesInJSONString(ret.arguments));

    return r.data;
}

export class AnyJSON extends LLMDto {
    static override fromString(input: string): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(input);

        return super.from({ data: r });
    }

    @Prop({
        desc: 'The JSON data down-stream programs will receive.'
    })
    data: any;
}


export interface LLMWorkerFunc<T> {
    (prompt: string, modelOpts?: LLMModelOptions<T> & { stream: true; }, requestOptions?: HTTPServiceRequestOptions): Promise<InputServerEventStream>;
    (prompt: string, modelOpts?: LLMModelOptions<T> & { stream?: false | void; }, requestOptions?: HTTPServiceRequestOptions): Promise<string>;
}

type DetectStream<T extends LLMModelOptions<unknown>, U> = T['stream'] extends true ? Readable : U;
type DetectN<T extends LLMModelOptions<unknown>, U> = T['n'] extends void | null | undefined | unknown | 0 | 1 ? DetectStream<T, U> : Array<DetectStream<T, U>>;

export type DependsOnOptions<T extends LLMModelOptions<unknown>, U = string> = DetectN<T, U>;

export abstract class AbstractLLM<T, R = string, C = unknown> extends AsyncService {
    static aliases?: string[];
    static description?: string;
    static streamingSupported?: boolean;
    static chatOptimized?: boolean;
    static windowSize?: number;
    static modelOptionsType?: typeof AutoCastable;
    static nSupported?: boolean;
    static functionCallingSupported?: boolean;

    abstract clients: C[];
    abstract logger: LoggerInterface;

    abstract _run<U extends LLMModelOptions<T>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U, R>>;

    run<U extends LLMModelOptions<T>>(
        client: this['clients'][number],
        prompt: string,
        modelOpts?: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnOptions<U, R>> {
        return this._run(client, prompt, modelOpts, requestOptions);
    }

    async withClient(func: (client: C) => any, options: {
        maxTry?: number;
        delayFactor?: number;
        reverseProviderPreference?: boolean;
        filterClients?: (client: C) => boolean;
    } = {}): Promise<ReturnType<typeof func>> {
        await this.serviceReady();

        if (!this.clients.length) {
            throw new Error('Model client not ready');
        }

        const clients = options?.filterClients ? this.clients.filter(options.filterClients) : this.clients;

        const maxTry = options?.maxTry ?? 4;
        let i = 0;
        while (true) {
            for (const client of options.reverseProviderPreference ? [...clients].reverse() : clients) {
                if (typeof client !== 'object' || !client) {
                    throw new Error('Invalid client');
                }
                try {
                    this.logger.debug(`Calling LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}`);
                    const t0 = Date.now();

                    const r = await func(client);

                    if (isReadable(r as any)) {
                        (r as unknown as Readable).once('end', () => {
                            this.logger.debug(`Streaming succeeded. LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name} in ${Date.now() - t0}ms.`);
                        });
                    } else {
                        this.logger.debug(`Call succeeded. LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name} in ${Date.now() - t0}ms.`);
                    }

                    return r;
                } catch (err: any) {
                    if (err?.cause instanceof ApplicationError) {
                        this.logger.error(`Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${err.code}.`, { error: marshalErrorLike(err) });
                        throw err.cause;
                    }
                    const code = err.status || (err as any).code;
                    if ((((client as any).Error && err instanceof (client as any).Error) || err instanceof HarmfulContentError) && (typeof code === 'number')) {
                        if (code !== 20 && code !== 429 && !(code >= 500 && code < 600)) {
                            this.logger.error(`Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${code}.`, { error: marshalErrorLike(err) });

                            throw new DownstreamServiceFailureError({
                                message: `Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${code}.`,
                                err
                            });
                        }

                    }
                    if (++i >= maxTry) {
                        this.logger.error(`Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. No tries left.`, { error: marshalErrorLike(err) });
                        throw err;
                    }
                    const delayMs = Math.floor((options?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                    this.logger.warn(`Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(err) });
                    await delay(delayMs);
                }
            }
        }

        throw new Error('unreachable');
    }


    exec<U extends LLMModelOptions<T>, R = string>(
        prompt: string,
        modelOpts?: U,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: (client: C) => boolean;
        }
    ): Promise<
        DependsOnOptions<U, R>
    > {
        const requestOptions = execOpts?.requestOptions;

        this.logger.info(`Executing LLM ${this.constructor.name}...`, { prompt, modelOpts, requestOptions });

        return this.withClient((client) => this.run(client, prompt, modelOpts, requestOptions), execOpts);
    }

    async structured<U extends (typeof LLMDto)>(
        expectOutputClass: U,
        input: string | NonNullable<LLMModelOptions<T>['messages']>,
        modelOpts?: LLMModelOptions<T>,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: (client: C) => boolean;
            asyncValidate?: (parsed: InstanceType<U>, raw: string) => Promise<boolean>;
        }
    ): Promise<InstanceType<U>> {
        const messages: LLMModelOptions<T>['messages'] = [
            ...(typeof input === 'string' ? [{ role: 'user', content: input }] : input)
        ];

        const partialOpts = expectOutputClass.toFunctionCallPartialOptions?.() ||
            constructFunctionCallPartialOptionsFor(expectOutputClass as any);

        const chunks = messages.map((x) => x.content);
        for (const x of partialOpts.functions) {
            chunks.push(x.name, x.description, JSON.stringify(x.parameters));
        }

        let lastError = '';
        let triesLeft = execOpts?.maxTry || 3;
        let useFunctionCall = false;
        let usedFunctionCall = false;
        while (triesLeft > 0) {
            triesLeft -= 1;

            let ret;
            if (this.functionCallingSupported && useFunctionCall) {
                usedFunctionCall = true;
                // Managed by Messages object
                ret = await this.exec<LLMModelOptions<T>, FunctionCallResult>('', {
                    ...modelOpts,
                    messages: [...messages],
                    ...partialOpts,
                    stream: false,
                    n: 1,
                }, execOpts);

                messages.push({
                    role: 'assistant',
                    content: '',
                    function_call: ret,
                });
                chunks.push(ret.name, ret.arguments);
            } else {
                usedFunctionCall = false;
                // Managed by Messages object
                ret = await this.exec<LLMModelOptions<T>, string>('', {
                    ...modelOpts,
                    messages: [...messages],
                    stream: false,
                    n: 1,
                }, execOpts);

                messages.push({
                    role: 'assistant',
                    content: ret,
                });

                chunks.push(ret);
            }

            let structure: InstanceType<U>;
            try {
                if (usedFunctionCall) {
                    structure = expectOutputClass.fromFunctionCall ?
                        expectOutputClass.fromFunctionCall(ret as FunctionCallResult) as InstanceType<U> :
                        expectOutputClass.call(undefined, parsePrimitiveFromFunctionCall(ret as FunctionCallResult)) as InstanceType<U>;
                } else {
                    structure = expectOutputClass.fromString ? expectOutputClass.fromString(ret as string) as InstanceType<U> :
                        expectOutputClass.call(undefined, ret) as InstanceType<U>;
                }
            } catch (err: any) {
                lastError = err?.readableMessage || err?.message || 'Invalid response';
                const errorMsg = `[SYSTEM] Error: ${lastError}\nTry again. Note: this is a system message. DO NOT REPLY.`;
                if (usedFunctionCall) {
                    messages.push({ role: 'function', name: FUNCTION_NAME, content: errorMsg });
                    chunks.push(FUNCTION_NAME, errorMsg);
                } else {
                    messages.push({ role: 'user', content: errorMsg });
                    chunks.push(errorMsg);
                }
                // Structure issue, use function call to improve the structure
                useFunctionCall = true;


                continue;
            }

            if (execOpts?.asyncValidate) {
                try {
                    const validated = await execOpts.asyncValidate(
                        structure as any,
                        typeof ret === 'string' ? ret : ret.arguments
                    );

                    if (!validated) {
                        throw new Error('Invalid response');
                    }
                } catch (err: any) {
                    lastError = err?.readableMessage || err?.message || 'Invalid response';
                    const errorMsg = `[SYSTEM] Error: ${lastError}\nTry again. Note: this is a system message. DO NOT REPLY.`;
                    if (usedFunctionCall) {
                        messages.push({ role: 'function', name: FUNCTION_NAME, content: errorMsg });
                        chunks.push(FUNCTION_NAME, errorMsg);
                    } else {
                        messages.push({ role: 'user', content: errorMsg });
                        chunks.push(errorMsg);
                    }
                    continue;
                }
            }

            return structure;

        }

        throw new DownstreamServiceFailureError(`Failed to parse ${expectOutputClass.name} from LLM: ${lastError}`);
    }

    get windowSize() {
        return (this.constructor as typeof AbstractLLM).windowSize as number;
    }
    get description() {
        return (this.constructor as typeof AbstractLLM).description;
    }
    get streamingSupported() {
        return (this.constructor as typeof AbstractLLM).streamingSupported || false;
    }
    get chatOptimized() {
        return (this.constructor as typeof AbstractLLM).chatOptimized || false;
    }
    get nSupported() {
        return (this.constructor as typeof AbstractLLM).nSupported || false;
    }
    get functionCallingSupported() {
        return (this.constructor as typeof AbstractLLM).functionCallingSupported || false;
    }
}
