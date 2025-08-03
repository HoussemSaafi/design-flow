import { Prop } from 'civkit';
import _ from 'lodash';
import { FirestoreRecord } from '../shared';

export class PromptAAS extends FirestoreRecord {
    static override collectionName = 'promptAAS';
    static templateSepRegExp = /(?:\$|\[|\{)(\w+)(?:\]|\}|\b)/g;

    static parsePrompt(prompt: string) {
        let r;
        const templateVars: string[] = [];
        do {
            r = this.templateSepRegExp.exec(prompt);
            if (r) {
                templateVars.push(r[1]);
            }

        } while (r);

        return _.uniq(templateVars);
    }

    @Prop({
        required: true
    })
    uid!: string;

    @Prop({
        default: false
    })
    openToPublic!: boolean;

    @Prop({
        required: true
    })
    prompt!: string;

    @Prop({
        default: []
    })
    variableNames!: string[];

    @Prop({
        required: true
    })
    model!: string;

    @Prop({
        default: {},
        dictOf: Object
    })
    modelParameters!: Record<string, any>;

    @Prop()
    createdAt?: Date;

    @Prop()
    updatedAt?: Date;

    @Prop()
    lastAccessedAt?: Date;

    @Prop({
        default: 0
    })
    timesRan!: number;

    @Prop({
        default: false
    })
    available!: boolean;

    @Prop()
    quota?: number;

    @Prop({
        default: 'en'
    })
    language?: string;

    @Prop({
        default: false
    })
    recording!: boolean;

    @Prop({
        default: ''
    })
    name?: string;
}

export class PromptAASHistory extends FirestoreRecord {
    @Prop({
        required: true
    })
    uid!: string;

    @Prop({
        required: true,
    })
    serviceId!: string;

    @Prop({
        required: true,
    })
    query!: string;

    @Prop()
    requestIpAddress?: string;

    @Prop()
    response?: string;

    @Prop()
    error?: string;

    @Prop()
    createdAt?: Date;

    @Prop({
        default: false,
    })
    stream!: boolean;
}
