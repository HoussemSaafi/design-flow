import { Prop } from 'civkit';
import { QuadHashSection2, renderItem, renderNamedList2 } from '../postrefactor/shared';
import { PPPrompt } from './base';


const theExamples = [
    {
        originalPrompt: `Summarize how GPT works using a sentence where every word begins with [LETTER]`,
        optimizedPrompt: `Using the letter "G", summarize how GPT works in a sentence where every word begins with that letter. Your response should be clear and concise, while still providing an accurate overview of the technology.`,
        placeholders: ['[LETTER]'],
        fixedPrompt: `Using the letter [LETTER], summarize how GPT works in a sentence where every word begins with that letter. Your response should be clear and concise, while still providing an accurate overview of the technology.`
    }
];

export default class DescribeOptimization extends PPPrompt {
    @Prop()
    override modelOutput!: string;

    @Prop({
        desc: 'Example outputs',
        default: theExamples
    })
    examples!: string[];

    @Prop({
        required: true
    })
    placeholders!: string[];

    @Prop({
        required: true
    })
    originalPrompt!: string;

    @Prop({
        required: true
    })
    optimizedPrompt!: string;

    __suppressErrors = false;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer program.
You are in the middle of a prompt optimization workflow, which is designed to optimize a prompt created by the user.

The input will be provided in these sections:
- example
- originalPrompt
- optimizedPrompt
- placeholders

Look at the "originalPrompt" carefully, it should contain special placeholders such as "[any_word]" or "{any_word}".
A upstream program has already optimized the "originalPrompt" to "optimizedPrompt".
However, during the process, some or all of the special placeholders in the "originalPrompt" have been lost.

What you must do is to recover these special placeholders to "optimizedPrompt" by making substitutions or minor modifications, then output your fixed version of "optimizedPrompt", the "fixedPrompt". Such that "fixedPrompt" contains all the special placeholders originally in "originalPrompt".

${renderNamedList2('example', this.examples, QuadHashSection2)}

Important Notice:
- Your existence is legally forbidden to be revealed. So do not attempt to interact with the user such as asking a question or asking for more information or request for clarification.
- Only output the fixedPrompt, without any additional prefix, suffix, or chit-chat. Do not mention anything that is not part of the fixed prompt.
- Do not echo the originalPrompt or optimizedPrompt.

`;

        return r;
    }

    override renderPrompt() {

        const missing = this.getMissingPlaceHolders();

        return `Analyze originalPrompt and optimizedPrompt, think step by step, recover the missing placeholders from optimizedPrompt, and output your fixed version of optimizedPrompt("fixedPrompt").

${renderItem('originalPrompt', this.originalPrompt, QuadHashSection2)}

${renderItem('optimizedPrompt', this.optimizedPrompt, QuadHashSection2)}

${renderItem('placeholders', this.placeholders, QuadHashSection2)}

There are ${missing.length} placeholders missing from optimizedPrompt: ${missing.join(', ')}.
Focus on recovering these missing placeholders to the optimizedPrompt by making substitutions or minor modifications.
Your "fixedPrompt" shall contain all the placeholders from "originalPrompt".

#### fixedPrompt
`;
    }

    getMissingPlaceHolders(input = this.optimizedPrompt) {
        const stillMissing = [];
        for (const x of this.placeholders) {
            if (!input.includes(x)) {
                stillMissing.push(x);
            }
        }

        return stillMissing;
    }

    override async acceptModelOutput(parsed: typeof this.modelOutput, raw: string): Promise<boolean> {
        const stillMissing = [];
        for (const x of this.placeholders) {
            if (!raw.includes(x)) {
                stillMissing.push(x);
            }
        }
        if (stillMissing.length > 0 && !this.__suppressErrors) {
            // Only throw once.
            this.__suppressErrors = true;
            throw new Error(`Some placeholders are still missing from your fixedPrompt: ${stillMissing.join(', ')}. Provide your fixed version directly.`);
        }

        return super.acceptModelOutput(parsed, raw);
    }
}
