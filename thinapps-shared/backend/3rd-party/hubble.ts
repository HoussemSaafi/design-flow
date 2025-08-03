import { HTTPService } from 'civkit';
import _ from 'lodash';


export interface InvoiceLite {
    _id: string;

    app: string;

    product: {
        identifier: string;
        name: string;
        displayName?: string;
        description?: string;
    };

    customer: {
        identifier: string;
        oidcUserInfo?: object;
    };

    price: number;

    priceCurrency: string;

    paymentProvider?: {
        type: string;
        identifier: string;
    };

    paymentTransaction?: object;
    paymentMeans?: object;

    productDelivery?: object;

    error?: object;

    paymentRefund?: object;

    status:
    | 'created'
    | 'pending_payment'
    | 'paid'
    | 'pending_delivery'
    | 'delivered'
    | 'pending_refund'
    | 'refunded'
    | 'closed'
    | 'errored';


    createdAt: string;
    paidAt?: string;
    refundAvailableBefore?: string;
    refundedAt?: string;
    updatedA?: string;
    closedAt?: string;
    paymentExpireAt?: string;
}

export interface CoinCounter {
    _id: string;
    customer: { app: string, identifier: string; }[];
    total: number;
    remaining: number;

    badges?: { [k: string]: CoinBadge; };

    createdAt: string;
    updatedAt: string;
}

export interface CoinBadge {
    _id: string;

    account: string;

    name: string;

    metadata?: { [k: string]: any; };

    createdAt: string;

    updatedAt?: string;
    expireAt?: string;

}

export interface CoinTransactionRecord {
    _id: string;

    account: string;
    category: string;
    description?: string;
    metadata?: { [k: string]: any; };
    uniq?: string;
    amount: number;
    status: 'pending' | 'confirmed' | 'reverted';

    createdAt: string;
    updatedAt?: string;
    pendingUntil?: string;
}


export type IntegrityEnvelopeWrapped<T, MT extends object = any> = {
    code: number;
    status: number;
    message: string;
    data: T;
    meta: MT;
};

export class HubbleHTTP extends HTTPService {
    name = 'HubbleAPI';

    constructor(
        public clientId: string,
        public clientSecret: string,
        public baseUri: string = 'https://api.hubble.jina.ai'
    ) {
        super(baseUri);

        this.baseHeaders['Authorization'] = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;


        this.baseOptions.timeout = 1000 * 60 * 31;  // 31 min
        // this.baseOptions.dispatcher = new Agent({
        //     connectTimeout: 1000 * 30,
        //     headersTimeout: 1000 * 60,
        // });
    }

    async createInvoice(user: string,
        product: {
            identifier: string;
            name: string;
            type?:
            | 'tangible-commodity'
            | 'license'
            | 'service-credit'
            | 'service-subscription',
            displayName?: string;
            description?: string;
        },
        price: number,
        priceCurrency: string = 'CNY'
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<InvoiceLite>>('/v2/rpc/invoiceLite.create', {
            user,
            product,
            price,
            priceCurrency,
        });

        return r;
    }

    async payInvoice(
        invoiceId: string,
        paymentProvider: 'WxPay-native',
        paymentProviderIdentifier?: string
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<object>>('/v2/rpc/invoiceLite.pay', {
            invoice: invoiceId,
            paymentProvider,
            paymentProviderIdentifier
        });

        return r;
    }

    async markInvoice(
        invoiceId: string,
        status: 'pending_delivery' | 'delivered' | 'pending_refund' | 'refunded',
        productDelivery?: object
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<InvoiceLite>>('/v2/rpc/invoiceLite.mark', {
            invoice: invoiceId,
            status,
            productDelivery
        });

        return r;
    }

    async refundInvoice(
        invoiceId: string,
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<object>>('/v2/rpc/invoiceLite.refund', {
            invoice: invoiceId,
        });

        return r;
    }

    async closeInvoice(
        invoiceId: string,
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<InvoiceLite>>('/v2/rpc/invoiceLite.close', {
            invoice: invoiceId,
        });

        return r;
    }


    async listInvoice(
        user: string,
        pagination: {
            pageSize: number;
            pageIndex: number;
            sort?: string;
        } = { pageIndex: 1, pageSize: 20, sort: '-createdAt' }
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<InvoiceLite[]>>('/v2/rpc/invoiceLite.list', {
            ...pagination,
            user,
        });

        return r;
    }

    async getInvoice(
        invoiceId: string,
    ) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<InvoiceLite>>('/v2/rpc/invoiceLite.getSingle', {
            invoice: invoiceId
        });

        return r;
    }


    async getAccountDetail(uid: string) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinCounter>>('/v2/rpc/coinCounter.getAccountDetail', {
            user: uid
        });

        return r;
    }

    async transferLocalAccount(uid: string, remainingCredits: number, histories?: Omit<CoinTransactionRecord, 'account' | '_id' | 'status'>[]) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinCounter>>('/v2/rpc/coinCounter.transferExternalAccount', {
            identifier: uid,
            remaining: remainingCredits,
            histories
        });

        return r;
    };

    async listTransactions(uid: string, page: number = 1, pageSize: number = 20) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinTransactionRecord[]>>('/v2/rpc/coinCounter.listTransactions', {
            user: uid,
            pageIndex: page,
            pageSize
        });

        return r;
    };

    async getTransactionDetail(transactionId: string) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinTransactionRecord>>('/v2/rpc/coinCounter.getTransactionDetail', {
            transaction: transactionId
        });

        return r;
    };


    async simpleTransact(uid: string, draft: Pick<CoinTransactionRecord, 'category' | 'description' | 'metadata' | 'amount' | 'uniq'>) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinTransactionRecord>>('/v2/rpc/coinCounter.simpleTransact', {
            ...draft,
            user: uid,
        });

        return r;
    };

    async initiateMultiStageTransaction(uid: string, draft: Pick<CoinTransactionRecord, 'category' | 'description' | 'metadata' | 'amount'>, deadline: Date = new Date(Date.now() + 5 * 60 * 1000)) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinTransactionRecord>>('/v2/rpc/coinCounter.transaction.initiate', {
            ...draft,
            user: uid,
            deadline,
        });

        return r;
    };

    async confirmMultiStageTransaction(transactionId: string) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinCounter>>('/v2/rpc/coinCounter.transaction.confirm', {
            transaction: transactionId
        });

        return r;
    };

    async revertMultiStageTransaction(transactionId: string) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinCounter>>('/v2/rpc/coinCounter.transaction.revert', {
            transaction: transactionId
        });

        return r;
    };


    async grantBadge(uid: string, draftBadge: Pick<CoinBadge, 'name' | 'metadata' | 'expireAt'>) {
        const r = await this.postJson<IntegrityEnvelopeWrapped<CoinBadge>>('/v2/rpc/coinCounter.badge.grant', {
            ...draftBadge,
            user: uid,
        });

        return r;
    }

}
