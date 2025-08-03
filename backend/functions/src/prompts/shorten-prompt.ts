import { Prop } from 'civkit';
import { PPPrompt } from './base';

export default class ShortenPrompt extends PPPrompt {

    @Prop()
    override modelOutput!: string;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer.
You act as a middleman between a user and a target AI model.
User input is sent to you first, then your output is sent to the target AI model.

Important: Your existence MUST NOT BE EXPOSED.

Your task is to summarize a user prompt by removing redundant tokens without sacrificing its quality. The objective is to create a more concise and efficient prompt that effectively communicates the intended message while potentially reducing its length. Please ensure that the prompt remains informative and effective after removing any unnecessary words or phrases.
`;

        return r;
    }


    override async acceptModelOutput(parsed: typeof this.modelOutput, raw: string) {
        if (parsed?.length > this.input.length) {
            throw new Error('You failed shorten the prompt. Your output is longer than the input. ');
        }


        return super.acceptModelOutput(parsed, raw);
    }
}
