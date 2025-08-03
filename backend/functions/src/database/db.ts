import { Prop } from 'civkit';
import _ from 'lodash';

import { FirestoreRecord } from '../postrefactor/shared';

export class Database extends FirestoreRecord {
    static override collectionName = 'databases';

    @Prop({
        required: true,
    })
    userId!: string;

    @Prop({
        default: false,
    })
    openToPublic!: boolean;

    @Prop({
        required: true,
    })
    model!: string;

    @Prop({
        required: true,
    })
    name!: string;

    @Prop({
        default: {},
        dictOf: Object,
    })
    modelParameters!: Record<string, any>;

    @Prop()
    createdAt?: Date;

    @Prop()
    updatedAt?: Date;

    @Prop()
    lastAccessedAt?: Date;

    @Prop({
        default: 0,
    })
    timesRan!: number;

    @Prop({
        default: false,
    })
    available!: boolean;

    @Prop({
        validate: (v: number) => v >= 0,
    })
    quota?: number;

    @Prop({
        default: true,
    })
    interpolate!: boolean;

    @Prop({
        default: 'random',
        validate: (v: string) => _.includes(['deterministic', 'random', 'highly_random'], v),
    })
    randomness!: 'deterministic' | 'random' | 'highly_random';

    getTemperature() {
        if (this.randomness === 'deterministic') {
            return 0;
        }
        if (this.randomness === 'highly_random') {
            return 1.5;
        }
        return 1;
    }
}

export class QueryHistory extends FirestoreRecord {
    @Prop({
        required: true,
    })
    userId!: string;

    @Prop({
        required: true,
    })
    databaseId!: string;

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
