import 'reflect-metadata';
import * as functions from 'firebase-functions';
import * as functionsV2 from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
initializeApp();

import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import Stripe from 'stripe';
// import * as mailchimp from '@mailchimp/mailchimp_marketing';

import { createStripeCustomer, deleteUser } from './user';
import { generatePersonalPromoCode } from './promoCode';
import { deleteAllPrompts, deletePromptById } from './deletePrompts';
import { exportUsageStat, getStats } from './stats';
import { unlockAchievement as unlockAchievementFn } from './achievement';
import { PRICES } from './lib/constants';
import { AFFILIATE_STRIPE_PROMO_CODE_IDS } from './postrefactor/shared/constants/affiliate';
import { getSharedPromptById, giveOneCreditToSharer, sharePromptById } from './share';
import { getOrInitializeCredits, initializeUserCredits } from './lib/credits';
import { handlers as apiKeyHandlers, verifyApiKeyAndGetUid } from './apiKeys';
import { getPrompt } from './getPrompt';
import { estimatedCredit, PromptRequestType, PromptResponseType } from './promptGen';
import { userCopiedOptimizedPrompt } from './feedback';
import { dailyCheckIn } from './dailyCheckIn';
import creditsControl from './postrefactor/shared/services/credits';
import { determineMemberLevelFromStripeInvoice } from './postrefactor/shared/utils/stripe';
import dayjs from 'dayjs';
import chatCompletion from './chat/chatCompletion';
import { getChatMessages } from './chat/getChatMessages';
import { RefinePromptProps, refinePrompt } from './refine/refinePrompt';
import * as agentHandlers from './agent/handlers';
import { stripeWebhook } from './payment';

const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

const openaiApiKey = defineSecret('OPENAI_API_KEY');
const azureApiKey = defineSecret('AZURE_API_KEY');
const mailchimpKey = defineSecret('MAILCHIMP_API_KEY');
const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_KEY');
const stabilityAiApiKey = defineSecret('STABILITY_AI_API_KEY');
const replicateApiKey = defineSecret('REPLICATE_API_KEY');
const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY');
const cohereApiKey = defineSecret('COHERE_API_KEY');
const azureTranslatorApiKey = defineSecret('AZURE_TRANSLATOR_API_KEY');
const jinaAICloudApiKey = defineSecret('JINA_CLOUD_API_KEY');

import secretExposer from './postrefactor/shared/services/secrets';

exports.getPrompt = functions
    .runWith({
        secrets: [
            openaiApiKey,
            azureApiKey,
            mailchimpKey,
            stripeSecretKey,
            stripeWebhookSecret,
            stabilityAiApiKey,
            replicateApiKey,
            anthropicApiKey,
            cohereApiKey,
            azureTranslatorApiKey,
            jinaAICloudApiKey,
            ...secretExposer.bundle,
        ],
        timeoutSeconds: 540,
        memory: '512MB',
    })
    .https.onCall(async (data, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        const user = await getAuth().getUser(context.auth.uid);
        return getPrompt(db, user, data, 'PROMPT_ANALYSIS', true, false);
    });

exports.stripe = functions
    .runWith({ secrets: [stripeSecretKey, stripeWebhookSecret, ...secretExposer.bundle], memory: '512MB' })
    .https.onRequest(stripeWebhook);

exports.deleteAllPrompts = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    return deleteAllPrompts(db, context.auth.uid);
});

exports.deletePromptById = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    return deletePromptById(db, context.auth.uid, data.id);
});

export const onUserCreated = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle] })
    .auth.user()
    .onCreate(async (user) => {
        const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });
        const p1 = createStripeCustomer(user, stripe, db).catch((error) => {
            functions.logger.error(error);
        });

        const p2 = initializeUserCredits(user.uid, db).catch((error) => {
            functions.logger.error(error);
        });

        await (Promise.all([p1, p2]));

        // mailchimp.setConfig({
        //     apiKey: mailchimpKey.value(),
        //     server: 'us21',
        // });

        // (mailchimp.lists as any)
        //     .batchListMembers(MAILCHIMP_LIST_ID, {
        //         members: [
        //             {
        //                 email_address: user.email,
        //                 status: 'subscribed',
        //             },
        //         ],
        //         update_existing: true,
        //     })
        //     .catch((error: any) => {
        //         functions.logger.error(error);
        //     });

        return null;
    });

export const onUserLogin = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle] })
    .auth.user()
    .beforeSignIn(async (user, _ctx) => {
        await creditsControl.serviceReady();

        const creditRecord = await creditsControl.secureCreditRecordFor(user.uid);

        if (creditRecord.memberLevel === undefined && creditRecord.stripeInvoiceHistory?.length) {
            const [memberLevel, memberLevelExpireAt] = determineMemberLevelFromStripeInvoice(
                Object.values(PRICES), ...(creditRecord.stripeInvoiceHistory || []) as any);
            if (memberLevel) {
                await creditsControl.grantMemberLevelFor(user.uid, memberLevel, memberLevelExpireAt);

                return;
            }
        }

        await creditsControl.grantMemberLevelFor(
            user.uid, 0, dayjs().add(1, 'month').toDate()
        );

        return;
    });

export const createStripeCheckoutSession = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle], memory: '512MB' })
    .https.onCall(async (data: { priceName?: string; origin?: string; affiliateId?: string; }, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        const { priceName, origin } = data;
        const price = PRICES[`${priceName}`];
        if (!price) {
            throw new functions.https.HttpsError('invalid-argument', `Invalid price name: ${priceName}`);
        }
        if (!origin) {
            throw new functions.https.HttpsError('invalid-argument', `Unexpected origin: ${origin}`);
        }

        const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

        const uid = context.auth.uid;
        const userDoc = await db.collection('users').doc(uid).get();
        const userData = userDoc.data();

        let customerId: string = userData?.stripeCustomerId;
        if (!customerId) {
            const user = await getAuth().getUser(uid);
            customerId = await createStripeCustomer(user, stripe, db);
        }

        const modePay = price.interval === 'one_time' ? 'payment' : 'subscription';

        const checkoutSessionParams: Stripe.Checkout.SessionCreateParams = {
            success_url: `${origin}/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/billing?success=false`,
            line_items: [
                {
                    price: price.stripePriceId,
                    quantity: 1,
                    adjustable_quantity: { enabled: true, minimum: 1 },
                },
            ],
            customer: customerId,
            customer_update: {
                name: 'auto',
                shipping: 'auto',
                address: 'auto',
            },
            mode: modePay,
            // automatic_tax: {
            //     enabled: true,
            // },
            tax_id_collection: {
                enabled: true,
            },
            billing_address_collection: 'required',
            // payment_method_types: ['card', 'wechat_pay', 'alipay'],
            payment_method_options: {
                wechat_pay: {
                    client: 'web',
                },
            },
            allow_promotion_codes: true,
        };

        if (data.affiliateId) {
            const promoCodeId = AFFILIATE_STRIPE_PROMO_CODE_IDS[data.affiliateId];
            functions.logger.info('promoCodeId', promoCodeId);
            if (promoCodeId) {
                checkoutSessionParams.allow_promotion_codes = undefined;
                checkoutSessionParams.discounts = [{ promotion_code: promoCodeId }];
            }
        } else {
            const creditData = await getOrInitializeCredits(uid, db);
            const promoCodeId = creditData.personalPromoCode?.stripePromoCodeId;
            if (promoCodeId) {
                const promoCode = await stripe.promotionCodes.retrieve(promoCodeId);
                if (promoCode.active === true) {
                    functions.logger.info('applying promoCodeId', promoCodeId);
                    checkoutSessionParams.allow_promotion_codes = undefined;
                    checkoutSessionParams.discounts = [{ promotion_code: promoCodeId }];
                }
            }
        }

        if (modePay === 'subscription') {
            checkoutSessionParams.payment_method_types = undefined;
            checkoutSessionParams.payment_method_options = undefined;
        }

        if (modePay === 'payment') {
            // auto-create invoice for one-time payments
            checkoutSessionParams.invoice_creation = { enabled: true };
        }

        try {
            const session = await stripe.checkout.sessions.create(checkoutSessionParams);
            return { url: session.url };
        } catch (error) {
            functions.logger.error('Error creating Stripe checkout session:', error);
            throw new functions.https.HttpsError('internal', (error as Error).message);
        }
    });

export const createStripeCustomerPortalSession = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle] })
    .https.onCall(async (data: { origin?: string; }, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        const { origin } = data;

        if (!origin) {
            throw new functions.https.HttpsError('invalid-argument', `Unexpected origin: ${origin}`);
        }

        const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

        try {
            const userDoc = await db.collection('users').doc(context.auth.uid).get();
            const userData = userDoc.data();

            let customerId: string = userData?.stripeCustomerId;
            if (!userDoc.exists || !userData?.stripeCustomerId) {
                const user = await getAuth().getUser(context.auth.uid);
                customerId = await createStripeCustomer(user, stripe, db);
            }

            const session = await stripe.billingPortal.sessions.create({
                customer: customerId,
                return_url: `${data.origin}/billing`,
            });

            return { url: session.url };
        } catch (error) {
            functions.logger.error('Error creating Stripe customer portal session:', error);
            throw new functions.https.HttpsError('internal', (error as Error).message);
        }
    });

export const getStripeCheckoutSessionStatus = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle], memory: '512MB' })
    .https.onCall(async (data, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

        try {
            const { sessionId } = data as { sessionId: string; };
            const session = await stripe.checkout.sessions.retrieve(sessionId, {
                expand: ['line_items'],
            });

            const items: { name: string; amount_total: number; }[] = [];
            session.line_items?.data.forEach((lineItem) => {
                const priceId = lineItem.price?.id;
                if (!priceId) {
                    return;
                }

                const price = Object.values(PRICES).find((p) => p.stripePriceId === priceId);
                if (price) {
                    items.push({ name: price.name, amount_total: lineItem.amount_total });
                    return;
                }
            });

            return {
                payment_status: session.payment_status,
                price: session.amount_total,
                purchased_prices: items,
                currency: session.currency,
            };
        } catch (error) {
            functions.logger.error('Error creating Stripe customer portal session:', error);
            throw new functions.https.HttpsError('internal', (error as Error).message);
        }
    });

export const saveFeedback = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    const { id, text, category, label } = data as { id: string; text: string; category: string; label: string; };

    const feedbackRef = db.collection('feedbacks');
    await feedbackRef.add({ promptId: id, text, category, label, uid: context.auth.uid });

    return { success: true };
});

export const stats = functions.https.onCall(() => {
    // if (!context.auth) {
    //     throw new functions.https.HttpsError('failed-precondition',
    //       'The function must be called while authenticated.');
    // }

    return getStats(db);
});

export const unlockAchievement = functions.runWith({
    secrets: [
        stripeSecretKey, ...secretExposer.bundle]
}).https.onCall((data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    return unlockAchievementFn(db, context.auth.uid, data.achievementId).catch((error) => {
        functions.logger.error('Error unlocking achievement:', error);
        throw new functions.https.HttpsError('internal', (error as Error).message);
    });
});

exports.sharePromptById = functions.https.onCall((data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    return sharePromptById(db, context.auth.uid, data.id);
});

exports.getSharedPromptById = functions.https.onCall(async (data) => {
    return getSharedPromptById(db, data.id);
});

exports.giveOneCreditToSharer = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    await giveOneCreditToSharer(db, context.auth.uid, data.id);

    return { success: true };
});

exports.generatePersonalPromoCode = functions
    .runWith({ secrets: [stripeSecretKey, ...secretExposer.bundle] })
    .https.onCall(async (data, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

        return generatePersonalPromoCode(db, stripe, context.auth.uid);
    });

exports.copiedOptimizedPrompt = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    return userCopiedOptimizedPrompt(db, context.auth.uid, data.id);
});

exports.apiKey_generate = apiKeyHandlers.generate;
exports.apiKey_delete = apiKeyHandlers.delete;
exports.apiKey_list = apiKeyHandlers.list;
exports.apiKey_updateName = apiKeyHandlers.updateName;

exports.optimize = functions
    .runWith({
        secrets: [
            openaiApiKey,
            azureApiKey,
            mailchimpKey,
            stripeSecretKey,
            stripeWebhookSecret,
            stabilityAiApiKey,
            replicateApiKey,
            anthropicApiKey,
            cohereApiKey,
            azureTranslatorApiKey,
            jinaAICloudApiKey,
            ...secretExposer.bundle,
        ],
        timeoutSeconds: 240,
        memory: '512MB',
    })
    .https.onCall(async (data: PromptRequestType, context) => {
        // get the user's token from the header
        const tokenHeader = context.rawRequest.headers['x-api-key'] as string | undefined;
        if (!tokenHeader) {
            throw new functions.https.HttpsError('unauthenticated', 'No token provided');
        }

        const token = tokenHeader.split('token ')[1];
        if (!token) {
            throw new functions.https.HttpsError('unauthenticated', 'No token provided');
        }

        const uid = await verifyApiKeyAndGetUid(token);
        const user = await getAuth().getUser(uid);
        if (!user) {
            throw new functions.https.HttpsError('unauthenticated', 'User not found');
        }

        return await getPrompt(db, user, data, 'API_ACCESS', true, true);
    });

function withTimeout(promise: any, input: PromptRequestType) {
    let minTimeout = input.timeout || 20000;
    if (minTimeout < 15000) {
        minTimeout = 15000;
    }
    let timer: NodeJS.Timeout;
    const timeout = new Promise((resolve, reject) => {
        timer = setTimeout(() => {
            functions.logger.error(`Timed out for input: ${JSON.stringify(input)}`);
            reject(new Error('Timeout'));
        }, minTimeout);
    });

    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

exports.optimizeBatch = functions
    .runWith({
        secrets: [
            openaiApiKey,
            azureApiKey,
            mailchimpKey,
            stripeSecretKey,
            stripeWebhookSecret,
            stabilityAiApiKey,
            replicateApiKey,
            anthropicApiKey,
            cohereApiKey,
            azureTranslatorApiKey,
            jinaAICloudApiKey,
            ...secretExposer.bundle,
        ],
        timeoutSeconds: 240,
        memory: '1GB',
    })
    .https.onCall(async (data: PromptRequestType[], context) => {
        // get the user's token from the header
        const tokenHeader = context.rawRequest.headers['x-api-key'] as string | undefined;
        if (!tokenHeader) {
            throw new functions.https.HttpsError('unauthenticated', 'No token provided');
        }

        const token = tokenHeader.split('token ')[1];
        if (!token) {
            throw new functions.https.HttpsError('unauthenticated', 'No token provided');
        }

        const uid = await verifyApiKeyAndGetUid(token);
        const user = await getAuth().getUser(uid);
        if (!user) {
            throw new functions.https.HttpsError('unauthenticated', 'User not found');
        }

        const { remaining, memberLevel } = await getOrInitializeCredits(uid, db);
        const estimated = data.reduce((acc, cur) => acc + estimatedCredit(cur, (memberLevel || 0) > 0), 0);

        if (remaining < estimated) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                // eslint-disable-next-line max-len
                `You have ${remaining} credits left but this batch requires ${estimated}. Please purchase more credits in the Billing page.`,
            );
        }

        let maxBatchSize = 16;

        if (remaining === Infinity) {
            maxBatchSize = 128;
        }

        if (data.length > maxBatchSize) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                // eslint-disable-next-line max-len
                `You can only optimize ${maxBatchSize} prompts at a time in your plan, please reduce the number of prompts you are optimizing.`,
            );
        }

        let totalCredits = 0;
        const promises = data.map((d) => {
            const getPromptPromise = getPrompt(db, user, d, 'BATCH_API_ACCESS', false, true).then(
                (r: PromptResponseType) => {
                    totalCredits += r.credits || 1;
                    return r;
                },
            );
            return withTimeout(getPromptPromise, d).catch((e) => {
                functions.logger.error(e);
                return { error: e.message || e.toString(), input: d };
            });
        });

        const r = await Promise.all(promises);
        await creditsControl.serviceReady();
        await creditsControl.decreaseCreditsFor(uid, totalCredits, 'BATCH_API_ACCESS');

        return r;
    });

exports.deleteUser = functions.runWith({
    secrets: [
        stripeSecretKey, ...secretExposer.bundle]
}).https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated.');
    }

    try {
        const result = await deleteUser(db, context.auth.uid);
        return result;
    } catch (error) {
        functions.logger.error('Error in deleteUser', error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError('internal', 'Internal error');
    }
});

exports.dailyCheckIn = functions
    .runWith({ enforceAppCheck: false, secrets: [stripeSecretKey, ...secretExposer.bundle] })
    .https.onCall(async (data, context) => {
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.',
            );
        }

        try {
            const result = await dailyCheckIn(db, context.auth.uid);
            return result;
        } catch (error) {
            functions.logger.error('Error in dailyCheckIn', error);
            if (error instanceof functions.https.HttpsError) {
                throw error;
            }
            throw new functions.https.HttpsError('internal', 'Internal error');
        }
    });

exports.exportUsageStat = functions
    .runWith({ timeoutSeconds: 540, memory: '2GB', maxInstances: 2 })
    .firestore.document('usage-stat-exports/{docId}')
    .onUpdate(async (change, context) => {
        const { docId } = context.params;
        await exportUsageStat(db, docId);

        return { success: true };
    });

exports.affiliateLinkAccess = functions.https.onCall(async (data, context) => {
    const { affiliateId } = data;
    if (!affiliateId) {
        throw new functions.https.HttpsError('invalid-argument', 'No affiliateId provided');
    }

    const promoCodeId = AFFILIATE_STRIPE_PROMO_CODE_IDS[data.affiliateId];
    if (!promoCodeId) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid affiliateId provided');
    }

    const today = new Date().toISOString().substring(0, 10);

    const docRef = db.collection('affiliateLinkAccess').doc(affiliateId);
    await docRef.set({ totalCount: FieldValue.increment(1) }, { merge: true });
    await docRef
        .collection('dailyLogs')
        .doc(today)
        .set(
            { count: FieldValue.increment(1), uidList: FieldValue.arrayUnion(context.auth?.uid || 'anonymous') },
            { merge: true },
        );
});

exports.chatCompletion = functionsV2.https.onRequest({
    timeoutSeconds: 540,
    memory: '512MiB',
    cors: '*',
    secrets: [...secretExposer.bundle],
    serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',

}, chatCompletion);

exports.getChatMessages = functions.https.onCall(async (chatId: string, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError(
            'failed-precondition',
            'The function must be called while authenticated.',
        );
    }

    return await getChatMessages(context.auth.uid, chatId);
});

exports.refinePrompt = functions.runWith(
    {
        secrets: [
            ...secretExposer.bundle,
        ],
        timeoutSeconds: 540,
        memory: '512MB',
    }
).https.onCall(async (data: RefinePromptProps, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('failed-precondition', 'The function must be called while authenticated');
    }

    return await refinePrompt(data);
});

// export all functions from "agentHandlers" with "agent_" prefix
Object.keys(agentHandlers).forEach((key) => {
    const fn = (agentHandlers as any)[key];
    if (typeof fn === 'function') {
        exports[`agent_${key}`] = fn;
    }
});

import { loadModulesDynamically, registry } from './postrefactor/shared';
import path from 'path';
loadModulesDynamically(path.resolve(__dirname, 'postrefactor', 'cloud-functions'));
Object.assign(exports, registry.exportAll());
registry.title = 'PromptPerfect';
registry.version = '0.25';
exports.api = registry.exportCombined({
    prefix: '',
    runtime: {
        secrets: ['STRIPE_SECRET_KEY'],
        memory: '1GiB',
        timeoutSeconds: 540,
        serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
    }
}, 'optimize', 'optimizeBatch', 'exportMyPromptsAsXlsx', 'executePromptAAS', 'exportFunctionsAsXlsx', 'db_runQuery');
exports.hubbleWebHook2 = exports.hubbleWebHook;
