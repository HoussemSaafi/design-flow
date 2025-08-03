import { AssertionFailureError, AsyncService, ResourceNotFoundError, ResourcePolicyDenyError } from 'civkit';
import dayjs from 'dayjs';
import { CreditsControl } from './credits';
import { HubbleHTTP } from '../3rd-party/hubble';
import { Logger } from './logger';
import { SecretExposer } from './secrets';
import { injectable } from 'tsyringe';

@(injectable as any)()
export abstract class AbstractInvoiceLiteControl extends AsyncService {

    logger = this.globalLogger.child({ service: this.constructor.name });

    hubbleAPI!: HubbleHTTP;

    abstract products: {
        [k: string]: {
            name: string,
            credits: number,
            grantMemberLevel: number,
            prices: { amount: number, currency: string }[]
        }
    };

    constructor(
        protected globalLogger: Logger,
        protected secretExposer: SecretExposer,
        protected creditsControl: CreditsControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.hubbleAPI = new HubbleHTTP(
            this.secretExposer.HUBBLE_CLIENT_ID,
            this.secretExposer.HUBBLE_CLIENT_SECRET,
            'https://api.hubble.jina.ai'
        );

        this.emit('ready');
    }

    async purchase(uid: string, productId: string,
        productDisplayName?: string, price?: number, priceCurrency?: string
    ) {
        const product = Reflect.get(this.products, productId);

        if (!product) {
            throw new ResourceNotFoundError(`No such product: ${productId}`);
        }

        let selectedPrice = product.prices[0];
        if (price && priceCurrency) {
            selectedPrice = product.prices.find((p) => p.amount === price && p.currency === priceCurrency)!;
            if (!selectedPrice) {
                throw new ResourceNotFoundError(`No such price: ${priceCurrency} ${price} for product ${productId}`);
            }
        }

        this.logger.info(`Creating invoice for ${uid} for product ${productId} at price ${selectedPrice.currency} ${selectedPrice.amount}`);

        const res = await this.hubbleAPI.createInvoice(uid,
            { identifier: productId, name: product.name, displayName: productDisplayName },
            selectedPrice.amount, selectedPrice.currency
        );

        this.logger.info(`Invoice for ${uid} for product ${productId} at price ${selectedPrice.currency} ${selectedPrice.amount}: ${res.parsed.data._id}`);

        return res.parsed?.data;
    }

    async refund(uid: string, invoiceId: string) {
        const invoice = (await this.hubbleAPI.getInvoice(invoiceId)).data?.data;

        if (!invoice) {
            throw new ResourceNotFoundError(`No such invoice: ${invoiceId}`);
        }

        if (invoice.customer.identifier !== uid) {
            throw new ResourceNotFoundError(`Invoice ${invoiceId} is not issued to ${uid}`);
        }

        const product = Reflect.get(this.products, invoice.product.identifier);

        if (!product) {
            throw new AssertionFailureError(`Invoice product not found: ${invoice.product.identifier}`);
        }
        if (!['delivered', 'pending_delivery', 'paid'].includes(invoice.status)) {
            throw new ResourcePolicyDenyError(`Invoice ${invoiceId} is not refundable in state ${invoice.status}`);
        }

        this.logger.info(`Initiating invoice refund for uid ${uid}, invoice ${invoiceId}`);

        const credit = await this.creditsControl.secureCreditRecordFor(uid);

        const subtractCredits = product.credits;
        if (credit.remaining < subtractCredits) {
            throw new ResourcePolicyDenyError(`Insufficient credits to refund invoice ${invoiceId}: ${credit.remaining}, ${subtractCredits} required`);
        }
        const r = await this.hubbleAPI.refundInvoice(invoiceId);

        this.logger.warn(`Decreasing credit for uid ${uid} by ${subtractCredits} for invoice ${invoiceId} due to refund`);
        await this.creditsControl.decreaseCreditsFor(uid, subtractCredits, 'IL_REFUND', {
            invoiceId,
        }, 'UNIQ');


        this.logger.info(`Refund requested for invoice ${invoiceId}`, { r: r.data });

        return r.parsed.data;
    }

    async deliver(invoiceId: string) {
        const invoice = (await this.hubbleAPI.getInvoice(invoiceId)).parsed.data;

        if (!invoice) {
            throw new ResourceNotFoundError(`No such invoice: ${invoiceId}`);
        }

        const product = Reflect.get(this.products, invoice.product.identifier);

        if (!product) {
            throw new AssertionFailureError(`Invoice product not found: ${invoice.product.identifier}`);
        }
        if (!['delivered', 'pending_delivery', 'paid'].includes(invoice.status)) {
            throw new ResourcePolicyDenyError(`Invoice ${invoiceId} is not deliverable in state ${invoice.status}}`);
        }
        const uid = invoice.customer.identifier;

        const increaseCredits = product.credits;

        await this.creditsControl.increaseCreditsFor(uid, increaseCredits, 'IL_PURCHASE', {
            invoiceId,
        }, 'UNIQ');

        await this.creditsControl.grantMemberLevelFor(uid, product.grantMemberLevel, dayjs().add(1, 'month').toDate());

        if (invoice.status === 'paid' || invoice.status === 'pending_delivery') {
            const r = await this.hubbleAPI.markInvoice(invoiceId, 'delivered');
            this.logger.info(`Product delivered for invoice ${invoiceId}`, { r: r.parsed.data });

            return r.parsed.data;
        }

        return;
    }

}