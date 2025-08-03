import { AutoCastable, Prop, } from 'civkit';

enum CHAT_GPT_MODEL {
    GPT35 = 'gpt-3.5-turbo',
    GPT4 = 'gpt-4',
}

export class ChatGPTOptions extends AutoCastable {

    @Prop({
        type: CHAT_GPT_MODEL,
        default: CHAT_GPT_MODEL.GPT35,
    })
    model!: CHAT_GPT_MODEL;

    @Prop()
    temperature?: number = 0;

    @Prop()
    top_p?: number = 0;

    @Prop()
    stream?: boolean;

    @Prop({
        arrayOf: String
    })
    stop?: string[];

    @Prop()
    max_tokens?: number;
    @Prop()
    presence_penalty?: number;
    @Prop()
    frequency_penalty?: number;
    @Prop()
    logit_bias?: object;
    @Prop()
    user?: string;

}
