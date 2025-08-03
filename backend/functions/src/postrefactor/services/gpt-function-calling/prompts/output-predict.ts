import { Prop } from 'civkit';
import { AnyJSON, BracketsSection, PromptProfile, countGPTToken, renderExamples } from '../../../shared';

export default class OutputPredict extends PromptProfile {

    @Prop()
    override modelOutput!: AnyJSON;

    @Prop({
        desc: 'User input',
        required: true,
    })
    input!: string;

    @Prop()
    sourceCode?: string;

    @Prop({ required: true })
    jsonSchema!: string;

    @Prop({ default: [], arrayOf: Object })
    examples!: any[];

    override renderSystemPrompt() {
        const prompt = `You are a programming expert model. You know every programming language in great detail.
You will later be provided a JSON description of a function, optionally with some examples.
The source code of the function may or may not be available in the form of code snippets.

A user will provide some arguments in a JSON object as your input.
Your job is to predict the output of the function based on your expert knowledge and all the information provided to you.

It could be any valid JSON type: object/array/string/number/boolean/null.
If the function does not return any value, your response can be "" which is empty string in JSON.

What we know about the function is as follows:
${this.sourceCode ? BracketsSection('function-source-code')`${this.sourceCode}` : ''}
${BracketsSection('function-json-description')`${this.jsonSchema}`}
${renderExamples(this.examples)}

Think step by step.
If you encounter any missing information, please just go ahead and make a guess.
Do not ask for information from the user.
Your response (the return value of the function described above) must be in JSON format.
It could be any valid JSON type: object/array/string/number/boolean/null.
        `;

        return prompt;
    }

    override renderPrompt() {
        return this.input;
    }

    override selectModel() {
        const nTokens = countGPTToken(this.renderSystemPrompt() + this.renderPrompt() + 4);
        const model = nTokens >= (4096 * 3 / 4) ? 'gpt-3.5-turbo-16k' : 'gpt-3.5-turbo';

        return model;
    }
}
