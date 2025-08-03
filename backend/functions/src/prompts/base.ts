import { Prop } from 'civkit';
import { LLMModelOptions, PromptProfile, countGPTToken } from '../postrefactor/shared';

export abstract class PPPrompt extends PromptProfile {

    @Prop({
        default: ''
    })
    input!: string;

    @Prop({
        desc: 'Language of the user',
        default: 'en'
    })
    language!: string;

    @Prop({
        desc: 'May override the model',
    })
    overrideModel?: string;

    override renderPrompt() {
        return this.input as string | NonNullable<LLMModelOptions<unknown>['messages']>;
    }

    override selectModel() {
        if (this.overrideModel && this.overrideModel !== 'gpt-3.5-turbo') {
            return this.overrideModel;
        }

        const prompts = this.renderPrompt();
        let textPrompts = '';
        if (typeof prompts === 'string') {
            textPrompts = prompts;
        } else {
            textPrompts = prompts.map((x) => x.content).join('\n\n');
        }

        const nTokens = countGPTToken(this.renderSystemPrompt() + textPrompts + 4);
        const model = nTokens >= (4096 * 3 / 4) ? 'gpt-3.5-turbo-16k' : 'gpt-3.5-turbo';

        return model;
    }

}
