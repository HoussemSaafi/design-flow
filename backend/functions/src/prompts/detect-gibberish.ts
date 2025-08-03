import { Prop } from 'civkit';
import { LLMDto } from '../postrefactor/shared';
import { PPPrompt } from './base';

export class GibberishDetectDto extends LLMDto {
    @Prop({
        desc: 'The result of gibberish detection',
        required: true,
    })
    result!: boolean;

    static override fromString(input: string) {
        return super.from({ result: input });
    }
}

export default class DetectGibberish extends PPPrompt {

    @Prop()
    override modelOutput!: GibberishDetectDto;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer.
You act as a middleman between a user and a target AI model.
User input is sent to you first, then your output is sent to the target AI model.

Your job is to check if the input prompt is gibberish or not. If the input does not contain any useful information, or looks like randomly typed characters, then output "true". Otherwise, output "false".
`;

        return r;
    }

}
