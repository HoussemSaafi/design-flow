
import { RPCHost } from 'civkit';
import { singleton } from 'tsyringe';
import _ from 'lodash';
import {

    CloudHTTP,
    CreditsControl,
    Logger,
    Param,
} from '../shared';
import { InvoiceLiteControl } from '../services/invoice-lite';
import { getFirestore } from 'firebase-admin/firestore';

import { determineMemberLevelFromStripeInvoice } from '../shared/utils/stripe';
import { PRICES } from '../../lib/constants';


@singleton()
export class MgmtToolsHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected invoiceLite: InvoiceLiteControl,
        protected creditsControl: CreditsControl,

    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    // @CloudHTTP({
    //     runtime: {
    //         // enforceAppCheck: true
    //     }
    // })
    async exportAnyData(
        @Param('path', { required: true }) dbPath: string
    ) {
        const defaultDb = getFirestore();

        const r = await defaultDb.doc(dbPath).get();

        return r.data();
    }

    // @CloudHTTP({
    //     runtime: {
    //         // enforceAppCheck: true
    //     }
    // })
    async importAnyData(
        @Param('path', { required: true }) dbPath: string,
        @Param('data', { required: true }) data: any
    ) {
        const defaultDb = getFirestore();

        const r = await defaultDb.doc(dbPath).set(data, { merge: true });

        return r;
    }

    @CloudHTTP({
        runtime: {
            // enforceAppCheck: true
            timeoutSeconds: 540,
        }
    })
    async patchLegacyUserMemberLevel() {
        const defaultDb = getFirestore();

        const r = await defaultDb.collection('credits').where('total', '>=', 120).get();
        let i = 0;
        for (const x of r.docs) {

            const creditRecord = x.data();
            if (typeof creditRecord.memberLevel === 'number' || !creditRecord.stripeInvoiceHistory?.length) {
                continue;
            }

            const [memberLevel, memberLevelExpireAt] = determineMemberLevelFromStripeInvoice(
                Object.values(PRICES), ...(creditRecord.stripeInvoiceHistory || []) as any);
            if (memberLevel) {
                this.logger.info(`Granting member level ${memberLevel} to ${x.id}`);
                await this.creditsControl.grantMemberLevelFor(x.id, memberLevel, memberLevelExpireAt);
                i++;
            }

        }

        return `${i} of ${r.size} updated`;
    }

}
