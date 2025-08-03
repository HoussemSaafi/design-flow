import { AutoCastable, Prop } from 'civkit';
import { FirestoreRecord } from '../lib/firestore';
import { isInteger } from 'lodash';


export class PersonalPromoCode extends AutoCastable {
    @Prop({
        required: true
    })
    code!: string;

    @Prop()
    createdAt?: Date;

    @Prop()
    stripePromoCodeId?: string;
}


export class CreditRecord extends FirestoreRecord {
    static override collectionName = 'credits';

    @Prop({
        arrayOf: String
    })
    achievements?: string[];

    @Prop()
    personalPromoCode?: PersonalPromoCode;

    @Prop({
        arrayOf: Object
    })
    stripeInvoiceHistory?: Object[];

    @Prop({
        default: 0
    })
    remaining!: number;

    @Prop({
        default: 0,
    })
    total!: number;

    @Prop()
    memberLevel?: number;

    @Prop()
    memberLevelExpireAt?: Date;

    @Prop({
        type: String,
        default: 'local'
    })
    creditSource?: 'local' | 'coinCounter' | string;

    @Prop()
    coinCounterAccountId?: string;
}


export class CreditStatement extends FirestoreRecord {
    @Prop({
        required: true,
        validate: (x: number) => isInteger(x)
    })
    amount!: number;

    @Prop({
        required: true,
    })
    reason!: string;

    @Prop()
    metadata!: object;

    @Prop()
    createdAt?: Date;
}

export class MemberLevelGrant extends FirestoreRecord {
    @Prop({
        required: true,
        validate: (x: number) => isInteger(x) && x >= 0
    })
    memberLevel!: number;

    @Prop({
        required: true
    })
    expireAt!: Date;

    @Prop({
        required: true
    })
    createdAt!: Date;
}