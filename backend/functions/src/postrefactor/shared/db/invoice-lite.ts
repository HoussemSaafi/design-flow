import { Prop } from 'civkit';
import { FirestoreRecord } from '../lib/firestore';
import { InvoiceLite } from '../3rd-party';

export class InvoiceLiteRecord extends FirestoreRecord {
    static override collectionName = 'liteInvoices';

    @Prop({
        required: true
    })
    override _id!: string;

    @Prop({
        required: true
    })
    uid!: string;

    @Prop({
        required: true
    })
    invoice!: InvoiceLite;

    @Prop({
        required: true
    })
    createdAt!: Date;
}
