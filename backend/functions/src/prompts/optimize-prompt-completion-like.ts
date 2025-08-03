import { Prop } from 'civkit';
import { PPPrompt } from './base';
import examples from './examples';
import { renderObjectList } from '../postrefactor/shared';


export default class OptimizePromptGeneral extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt',
    })
    override modelOutput!: string;

    @Prop({
        desc: 'Example outputs',
        default: examples.generalBase
    })
    examples!: typeof examples.generalBase;

    override renderSystemPrompt() {
        return `You are a prompt optimizer program.
Your job is to create a "optimized-prompt" from the "original-prompt".

Analyze the examples carefully and create your optimized prompt accordingly, so that your optimized prompt is conceptually similar to the examples.
You must do your job all by yourself, without any help from the user.
Do not attempt to interact with the user.

Your output should be the optimized prompt without tagging comments such as "<!--start-optimized-prompt-->" or "<!--end-optimized-prompt-->".
You must ONLY output "optimized-prompt". Do NOT output anything else such as "explanation".
Your response needs to be in this language: ${this.language.toUpperCase()}`;
    }

    override renderPrompt() {
        return `Craft a new prompt that clearly communicates the user's desired outcome and provides specific guidelines on the type of response required, based on the user's original prompt provided. Ensure that the optimized prompt is unique enough to encourage the language model to generate creative and original responses, while also retaining any details, such as numbers or specific requirements, from the original prompt that are necessary for the task. The optimized prompt also encourages flexibility and creativity in the response while still maintaining a clear structure and focus on accuracy. You should also explain how the optimized prompt is better than the original prompt.


${renderObjectList('examples', this.examples)}

<!--start-original-prompt-->
${this.input}
<!--end-original-prompt-->

<!--start-optimized-prompt-->
`;
    }


    override async acceptModelOutput(parsed: typeof this.modelOutput, raw: string): Promise<boolean> {
        if (typeof parsed === 'string') {
            const patched = parsed.replace(/<!--[\s\S]*?-->\s*$/g, '');

            return super.acceptModelOutput(patched, raw);

        }

        return super.acceptModelOutput(parsed, raw);

    }
}
