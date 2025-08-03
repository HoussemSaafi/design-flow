import { AUTOCASTABLE_OPTIONS_SYMBOL, AutoCastable, inputSingle } from 'civkit';
import { LLMDto, LLMModelOptions } from './base';
import { Readable } from 'stream';


export abstract class PromptProfile extends AutoCastable {

    abstract modelOutput?: LLMDto | string | string[] | number | boolean | Readable | Readable[];

    selectModel() {
        return 'default';
    }

    renderSystemPrompt(): string | undefined {
        return undefined;
    }

    abstract renderPrompt(): string | NonNullable<LLMModelOptions<unknown>['messages']>;

    get modelOutputDto() {
        const theConstructor = this.constructor as typeof AutoCastable;
        const opts = theConstructor[AUTOCASTABLE_OPTIONS_SYMBOL];

        const expectedType = opts?.['modelOutput']?.type;

        if (!expectedType) {
            throw new Error('Invalid modelOutput type');
        }

        if (Array.isArray(expectedType)) {
            throw new Error('Invalid modelOutput type');
        }

        return expectedType;
    }

    async acceptModelOutput(parsed: typeof this.modelOutput, raw: string): Promise<boolean> {
        const theConstructor = this.constructor as typeof AutoCastable;
        const opts = theConstructor[AUTOCASTABLE_OPTIONS_SYMBOL];

        const propOpts = opts?.['modelOutput'];
        if (!propOpts) {
            throw new Error('Invalid modelOutput type');
        }
        const final = inputSingle(this.constructor.name, parsed, undefined, {
            type: propOpts.type, desc: propOpts.desc
        });

        this.modelOutput = final;

        return true;
    }

    get modelOutputJSONSchema() {
        const s = this.modelOutputDto?.JSONSchema;
        if (s) {
            return s;
        }

        return { type: s.name.toLowerCase() };
    }

}
