import { Also, Prop } from 'civkit';
import { FirestoreRecord } from '../lib/firestore';

@Also({
    dictOf: Object
})
export class LiveConfig extends FirestoreRecord {
    static override collectionName = 'liveConfigs';

    override _id!: string;

    @Prop()
    createdAt!: Date;

    @Prop()
    updatedAt!: Date;

    [k: string]: any;
}
