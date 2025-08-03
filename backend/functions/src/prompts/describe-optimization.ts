import { Prop } from 'civkit';
import { renderNamedList, QuadHashSection, renderItem } from '../postrefactor/shared';
import { PPPrompt } from './base';

const exampleExplanations = [
    `The optimized prompt improves the original prompt by providing more detailed and specific guidelines for the type of response required. It emphasizes the importance of a realistic and accurate simulation of the physics involved in the scenario, which is critical to providing users with a better understanding of the consequences of their actions. The optimized prompt also encourages flexibility and creativity in the response while still maintaining a clear structure and focus on accuracy.`,
    `The optimized prompt is clearer, more specific, and provides guidance on potential educational elements to be included in the game. It specifies that the game should be suitable for both you and your daughter, provide an appropriate level of challenge, and include key features such as a clear objective, puzzles, challenges, a well-defined setting and theme, exploration, combat, and character interactions. Overall, the optimized prompt provides a more actionable and detailed description of the task at hand.`,
];

export default class DescribeOptimization extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt explanation',
    })
    override modelOutput!: string;

    @Prop({
        desc: 'Example outputs',
        default: exampleExplanations
    })
    examples!: string[];

    @Prop({
        required: true
    })
    originalPrompt!: string;

    @Prop({
        required: true
    })
    optimizedPrompt!: string;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer.
You act as a middleman between a user and a target AI model.
User input is sent to you first, then your output is sent to the target AI model.

You will be provided with a user prompt, and your previously optimized prompt as input.
It's you who created the optimized prompt previously.

Your task is to explain how the optimized prompt is better than the original prompt.

Here are some examples of the expected explanations:
${renderNamedList('explanation', exampleExplanations, QuadHashSection)}

You MUST follow the instructions and provide the explanation(output) DIRECTLY, without additional formatting or any chit-chat.
Your response MUST be in this language despite any user input: ${this.language.toUpperCase()}
`;

        return r;
    }

    override renderPrompt() {
        return `Explain how the optimized prompt is better than the original prompt.

${renderItem('Original Prompt', this.originalPrompt, QuadHashSection)}

${renderItem('Optimized Prompt', this.optimizedPrompt, QuadHashSection)}`;
    }
}
