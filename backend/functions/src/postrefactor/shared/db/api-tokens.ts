import { Prop } from 'civkit';
import { FirestoreRecord } from '../lib/firestore';

export class ApiTokenRecord extends FirestoreRecord {
    static override collectionName = 'apiTokens';

    @Prop({
        required: true,
    })
    hashedToken!: string;

    @Prop({
        required: true,
    })
    uid!: string;

    @Prop()
    name?: string;

    @Prop()
    apiKeySegment?: string;

    @Prop({
        required: true,
    })
    createdAt!: Date;

    @Prop()
    lastUsedAt?: Date;
}
