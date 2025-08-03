
import {
    AuthenticationFailedError, AuthenticationRequiredError,
    ParamValidationError, RPCHost, ResourcePolicyDenyError, timeout
} from 'civkit';
import { singleton } from 'tsyringe';
import _ from 'lodash';
import {
    AuthDTO,
    CloudFunctionV2,
    CreditsControl,
    EmailUnverifiedError,
    InsufficientCreditsError,
    Logger,
    Param,
    RPCMethod,
} from '../shared';
import { InvoiceLiteControl } from '../services/invoice-lite';
import { OptimizedPrompt, PromptRequest } from '../db/prompt-optimizations';
import { getPrompt } from '../../getPrompt';
import { getOrInitializeCredits } from '../../lib/credits';
import { estimatedCredit } from '../../promptGen';
import { FirebaseCompatEnvelope } from '../shared/lib/firebase';
import { CreditRecord } from '../shared/db/credit';
import dayjs from 'dayjs';
import { PRICES } from '../../lib/constants';
import { determineMemberLevelFromStripeInvoice } from '../shared/utils/stripe';

@singleton()
export class APIv1Host extends RPCHost {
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

    @RPCMethod({
        path: '/v1/optimize',
        tags: ['PromptPerfect'],
        envelope: FirebaseCompatEnvelope,
        returnType: OptimizedPrompt,
        throws: [ParamValidationError, AuthenticationRequiredError, AuthenticationFailedError]
    })
    async optimize(
        fbAuth: AuthDTO,
        @Param('data') promptRequest: PromptRequest,
    ) {
        const user = await fbAuth.assertUser();
        const db = PromptRequest.DB;
        const providerIds = user.providerData.map((p) => p.providerId);
        if (providerIds.includes('password') && !user.emailVerified) {
            throw new EmailUnverifiedError('Email not verified');
        }

        const { uid } = user;

        const { remaining, memberLevel } = await getOrInitializeCredits(uid, db);
        const isSubscribedUser = (memberLevel || 0) > 0;

        const remainingCredits = remaining || 0;
        if (remainingCredits < estimatedCredit(promptRequest, isSubscribedUser)) {
            throw new InsufficientCreditsError(
                `You only have ${remainingCredits} credits left but this request takes ${estimatedCredit(
                    promptRequest,
                    isSubscribedUser,
                )} credits.
            Please purchase more credits in the Billing page.`,
            );
        }

        const r = await getPrompt(db, user, promptRequest);

        return r;
    }

    @RPCMethod({
        path: '/v1/optimizeBatch',
        tags: ['PromptPerfect'],
        envelope: FirebaseCompatEnvelope,
        returnArrayOf: OptimizedPrompt,
        throws: [ParamValidationError, AuthenticationRequiredError, AuthenticationFailedError, ResourcePolicyDenyError]
    })
    async optimizeBatch(
        fbAuth: AuthDTO,
        @Param('data', { arrayOf: PromptRequest }) promptRequests: PromptRequest[],
    ) {
        const user = await fbAuth.assertUser();
        const db = PromptRequest.DB;
        const uid = user.uid;
        const data = promptRequests;
        const { remaining, memberLevel } = await getOrInitializeCredits(uid, db);

        const isSubscribedUser = (memberLevel || 0) > 0;
        const estimated = data.reduce((acc, cur) => acc + estimatedCredit(cur, isSubscribedUser), 0);

        if (remaining < estimated) {
            throw new InsufficientCreditsError(
                `You have ${remaining} credits left but this batch requires ${estimated}. Please purchase more credits in the Billing page.`,
            );
        }

        let maxBatchSize = 16;

        if (remaining === Infinity) {
            maxBatchSize = 128;
        }

        if (data.length > maxBatchSize) {
            throw new ResourcePolicyDenyError(`You can only optimize ${maxBatchSize} prompts at a time in your plan, please reduce the number of prompts you are optimizing.`);
        }

        let totalCredits = 0;
        const promises = data.map((d) => {
            const getPromptPromise = getPrompt(db, user, d, 'BATCH_API_ACCESS', false).then((r) => {
                totalCredits += r.credits || 1;
                return r;
            });
            let minTimeout = d.timeout || 20000;
            if (minTimeout < 15000) {
                minTimeout = 15000;
            }
            return timeout(getPromptPromise, minTimeout).catch((e) => {
                this.logger.error(e);
                return { error: e.message || e.toString(), input: d };
            });
        });

        const r = await Promise.all(promises);

        await this.creditsControl.decreaseCreditsFor(uid, totalCredits, 'BATCH_API_ACCESS');

        return r;
    }

    @CloudFunctionV2({
        tags: ['Common'],
        methods: ['POST', 'GET'],
        returnType: CreditRecord,
        envelope: null,
        throws: [AuthenticationRequiredError, AuthenticationFailedError],
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        }
    })
    async getCreditsAccount(
        fbAuth: AuthDTO,
    ) {
        const uid = await fbAuth.assertUID();
        const creditRecord = await this.creditsControl.secureCreditRecordFor(uid);

        if (creditRecord.memberLevel === undefined && creditRecord.stripeInvoiceHistory?.length) {
            const [memberLevel, memberLevelExpireAt] = determineMemberLevelFromStripeInvoice(
                Object.values(PRICES),
                ...(creditRecord.stripeInvoiceHistory || []) as any
            );
            if (memberLevel) {
                await this.creditsControl.grantMemberLevelFor(uid, memberLevel, memberLevelExpireAt);

                return this.creditsControl.secureCreditRecordFor(uid);
            }
        }

        if (
            creditRecord.memberLevel &&
            creditRecord.creditSource !== 'coinCounter' &&
            (creditRecord.memberLevelExpireAt! < new Date())
        ) {
            await this.creditsControl.grantMemberLevelFor(
                uid, 0, dayjs().add(1, 'month').toDate()
            );

            return this.creditsControl.secureCreditRecordFor(uid);
        }

        return creditRecord;
    }

}
