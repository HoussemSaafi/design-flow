import { AutoCastable, Prop, parseJSONText } from 'civkit';
import { FirestoreRecord } from '../shared';

export class FunctionsFunction extends AutoCastable {
    @Prop({
        required: true,
    })
    name!: string;

    @Prop({
        required: true,
    })
    sourceCode!: string;

    @Prop({
        required: true,
    })
    jsonSchema!: any;

    @Prop({
        default: [],
        arrayOf: Object,
    })
    exampleOutputs!: any[];

    @Prop({
        default: '',
    })
    language?: string;

    static override from(input: any) {
        if (typeof input.jsonSchema === 'string') {
            input.jsonSchema = parseJSONText(input.jsonSchema);
        }
        if (typeof input.exampleOutputs === 'string') {
            input.exampleOutputs = parseJSONText(input.exampleOutputs);
        }

        return super.from(input) as FunctionsFunction;
    }

    degradeForFireStore() {
        const copy = { ...this };

        if (typeof copy.jsonSchema === 'object') {
            copy.jsonSchema = JSON.stringify(copy.jsonSchema);
        }

        if (typeof copy.exampleOutputs === 'object') {
            copy.exampleOutputs = JSON.stringify(copy.exampleOutputs) as any;
        }

        return copy;
    }
}

export class FunctionsProject extends FirestoreRecord {
    static override collectionName = 'projects';

    @Prop({
        required: true,
    })
    uid!: string;

    @Prop({
        required: true,
    })
    name!: string;

    @Prop()
    description?: string;

    @Prop()
    model?: string;

    @Prop()
    createdAt?: Date;

    @Prop()
    updatedAt?: Date;

    @Prop({
        default: {},
        dictOf: FunctionsFunction,
    })
    functions!: Record<string, FunctionsFunction>;
}
