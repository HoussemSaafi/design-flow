
import { OperationNotAllowedError, RPCHost } from 'civkit';
import { singleton } from 'tsyringe';
import _ from 'lodash';
import {
    AuthDTO, CloudFunction,
    Logger,
    Param,
} from '../shared';
import { InvoiceLiteControl } from '../services/invoice-lite';


@singleton()
export class InvoiceLiteHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected invoiceLite: InvoiceLiteControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudFunction({
        runtime: {
            // enforceAppCheck: true
        }
    })
    async ilPurchase(
        fbAuth: AuthDTO,
        @Param('product', { required: true }) productId: string,
        @Param('productDisplayName') productDisplayName?: string,
        @Param('price') price?: number,
        @Param('priceCurrency') priceCurrency?: string,
    ) {
        const uid = await fbAuth.assertUID();

        const r = await this.invoiceLite.purchase(
            uid, productId, productDisplayName, price, priceCurrency
        );

        return r;
    }

    @CloudFunction({
        runtime: {
            // enforceAppCheck: true
        }
    })
    async ilRefund(
        fbAuth: AuthDTO,
        @Param('invoice', { required: true }) invoiceId: string,
    ) {
        const uid = await fbAuth.assertUID();

        const r = await this.invoiceLite.refund(uid, invoiceId);

        return r;
    }

    @CloudFunction({
        runtime: {
            // enforceAppCheck: true
        }
    })
    async ilDemandDeliver(
        fbAuth: AuthDTO,
        @Param('invoice', { required: true }) invoiceId: string,
    ) {
        const uid = await fbAuth.assertUID();
        const invoice = (await this.invoiceLite.hubbleAPI.getInvoice(invoiceId)).parsed.data;

        if (invoice.customer.identifier !== uid) {
            throw new OperationNotAllowedError(`Invoice ${invoiceId} does not belong to user ${uid}`);
        }

        const r = await this.invoiceLite.deliver(invoiceId);

        return r;
    }
}
