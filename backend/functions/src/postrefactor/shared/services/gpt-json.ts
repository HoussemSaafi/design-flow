import { AsyncService, AutoCastable, DownstreamServiceFailureError, OpenAPIManager, Prop, autoConstructor } from 'civkit';
import { singleton, container } from 'tsyringe';
import { Logger } from './logger';
import { LLMManager } from './common-llm';
import { CHAT_GPT_ROLE, ChatGPTFunctionCall, ChatGPTFunctionDescriber, ChatGPTMessage, ChatGPTModelOptions } from './common-llm/gpt-35';
import { countGPTToken } from '../utils';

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

export class GPTDto extends AutoCastable {
    static fromGPTFunctionCall(input: ChatGPTFunctionCall): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(input.arguments);

        return super.from(r);
    }

    static fromGPTString(input: string): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(replaceNewlinesInJSONString(input));

        return super.from(r);
    }


    static toGPTFunctionCallPartialOptions() {
        const openAPIManager = new OpenAPIManager();
        openAPIManager.enrichDescriptions = false;

        const schema = openAPIManager.constructorToOpenAPISchema(this, 'input', false);

        const funcDesc: ChatGPTFunctionDescriber = {
            name: FUNCTION_NAME,
            description: FUNCTION_DESCRIPTION,
            parameters: schema,
        };

        return {
            functions: [funcDesc],
            function_call: { name: FUNCTION_NAME },
        };
    }
}

export class AnyJSON extends GPTDto {
    static override fromGPTString(input: string): ReturnType<typeof autoConstructor> {
        const r = JSON.parse(input);

        return super.from({ data: r });
    }

    @Prop({
        desc: 'The JSON data down-stream programs will receive.'
    })
    data: any;
}

@singleton()
export class GptJSON extends AsyncService {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected llmManager: LLMManager,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    async callAndExpect<T extends (typeof GPTDto)>(
        expectOutputClass: T,
        input: string | ChatGPTMessage[],
        options?: Partial<ChatGPTModelOptions> & {
            system?: string;
            maxTries?: number;
            asyncValidate?: (parsed: InstanceType<T>, raw: string) => Promise<boolean>;
        }
    ): Promise<InstanceType<T>> {
        await this.serviceReady();
        const messages: ChatGPTMessage[] = [
            ...(typeof input === 'string' ? [{ role: CHAT_GPT_ROLE.USER, content: input }] : input)
        ];
        if (options?.system) {
            messages.unshift({
                role: CHAT_GPT_ROLE.SYSTEM,
                content: options.system
            });
        }

        const partialOpts = expectOutputClass.toGPTFunctionCallPartialOptions();

        const chunks = messages.map((x) => x.content);;
        for (const x of partialOpts.functions) {
            chunks.push(x.name, x.description, JSON.stringify(x.parameters));
        }


        let lastError = '';
        let triesLeft = options?.maxTries || 3;
        let useFunctionCall = false;
        let usedFunctionCall = false;
        while (triesLeft > 0) {
            triesLeft -= 1;

            const defaultModel = countGPTToken(chunks.join('\n')) >= (4096 * 3 / 4) ? 'gpt-3.5-turbo-16k' : 'gpt-3.5-turbo';
            const model = options?.model || defaultModel;
            const modelSupportsFunctionCalling = this.llmManager.getModel(model).functionCallingSupported;

            let ret;
            if (!useFunctionCall || !modelSupportsFunctionCalling) {
                usedFunctionCall = false;
                ret = await this.llmManager.run<ChatGPTModelOptions, string>(model, {
                    // Managed by Messages object
                    prompt: '',
                    options: {
                        modelSpecific: {
                            ...options,
                            messages: [...messages].filter(
                                (x) => x.role !== CHAT_GPT_ROLE.FUNCTION && !x.function_call
                            ),
                        }
                    }
                });

                messages.push({
                    role: CHAT_GPT_ROLE.ASSISTANT,
                    content: ret,
                });
                chunks.push(ret);
            } else {
                usedFunctionCall = true;
                ret = await this.llmManager.run<ChatGPTModelOptions, ChatGPTFunctionCall>(options?.model || model, {
                    // Managed by Messages object
                    prompt: '',
                    options: {
                        modelSpecific: {
                            ...options,
                            ...partialOpts,
                            messages: [...messages],
                        }
                    }
                });

                messages.push({
                    role: CHAT_GPT_ROLE.ASSISTANT,
                    content: '',
                    function_call: ret,
                });
                chunks.push(ret.name, ret.arguments);
            }

            let structure: InstanceType<T>;
            try {
                structure = usedFunctionCall ? expectOutputClass.fromGPTFunctionCall(ret as ChatGPTFunctionCall) as InstanceType<T> : expectOutputClass.fromGPTString(ret as string) as InstanceType<T>;
            } catch (err: any) {
                lastError = err?.readableMessage || err?.message || 'Invalid response';
                const errorMsg = `There are issues with your previous response: \n  Error: ${lastError}\nReview, fix and try again.`;
                if (usedFunctionCall) {
                    messages.push({ role: CHAT_GPT_ROLE.FUNCTION, name: FUNCTION_NAME, content: errorMsg });
                    chunks.push(FUNCTION_NAME, errorMsg);
                } else {
                    messages.push({ role: CHAT_GPT_ROLE.USER, content: errorMsg });
                    chunks.push(errorMsg);
                }
                // Structure issue, use function call to improve the structure
                useFunctionCall = true;


                continue;
            }

            if (options?.asyncValidate) {
                try {
                    const validated = await options.asyncValidate(
                        structure as any,
                        typeof ret === 'string' ? ret : ret.arguments
                    );

                    if (!validated) {
                        throw new Error('Invalid response');
                    }
                } catch (err: any) {
                    lastError = err?.readableMessage || err?.message || 'Invalid response';
                    const errorMsg = `There are issues with your previous response: \n  Error: ${lastError}\n Review, fix and try again.`;
                    if (usedFunctionCall) {
                        messages.push({ role: CHAT_GPT_ROLE.FUNCTION, name: FUNCTION_NAME, content: errorMsg });
                        chunks.push(FUNCTION_NAME, errorMsg);
                    } else {
                        messages.push({ role: CHAT_GPT_ROLE.USER, content: errorMsg });
                        chunks.push(errorMsg);
                    }
                    continue;
                }
            }

            return structure;

        }

        throw new DownstreamServiceFailureError(`Failed to parse ${expectOutputClass.name} from GPT: ${lastError}`);
    }

    async callAndExpectJSON(
        input: string | ChatGPTMessage[],
        options?: Partial<ChatGPTModelOptions> & { system?: string; asyncValidate?: (i: any) => Promise<boolean>; }
    ) {
        const r = await this.callAndExpect(AnyJSON, input, options);

        return r.data;
    }

}

const instance = container.resolve(GptJSON);
export default instance;