import * as functions from 'firebase-functions';
import dayjs from 'dayjs';
import Stripe from 'stripe';
import express from 'express';
import { defineSecret } from 'firebase-functions/params';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

import creditsControl from './postrefactor/shared/services/credits';
import { PRICES } from './lib/constants';

const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');
const stripeWebhookSecret = defineSecret('STRIPE_WEBHOOK_KEY');

const db = getFirestore();

async function handleInvoiceEvent(stripe: Stripe, invoice: Stripe.Invoice) {
    if (invoice.status !== 'paid') {
        functions.logger.info(`Invoice ${invoice.id} is not paid`);
        return;
    }

    const user = await handleSubscriptionEvent(stripe, invoice.customer as string);
    if (!user) {
        functions.logger.info(`No user found for customer ${invoice.customer}`);
        return;
    }

    let targetMemberLevel = 0;
    let memberLevelExpireAt = dayjs().add(1, 'month').toDate();
    await creditsControl.serviceReady();
    invoice.lines?.data.forEach((lineItem) => {
        const priceId = lineItem.price?.id;
        if (!priceId) {
            functions.logger.info(`No price found for invoice ${invoice.id}`);
            return;
        }

        const price = Object.values(PRICES).find((p) => p.stripePriceId === priceId);
        if (!price) {
            functions.logger.info(`No price found for invoice ${invoice.id}`);
            return;
        }

        if (price.grantMemberLevel > targetMemberLevel) {
            targetMemberLevel = price.grantMemberLevel;
            memberLevelExpireAt = new Date(lineItem.period.end * 1000);
        }
        if (price.credits > 0) {
            let reason = 'Credit purchase';
            if (price.interval === 'yearly') {
                reason = 'YEARLY_SUBSCRIPTION';
                memberLevelExpireAt = dayjs().add(1, 'year').toDate();
            } else if (price.interval === 'monthly') {
                reason = 'MONTHLY_SUBSCRIPTION';
            } else if (price.interval === 'one_time') {
                reason = 'ONE_TIME_PURCHASE';
            }

            creditsControl
                .increaseCreditsFor(user.uid, price.credits * (lineItem.quantity || 1), reason, { price })
                .catch((e) => functions.logger.error(e));
        }
    });
    await creditsControl.serviceReady();
    await creditsControl.grantMemberLevelFor(user.uid, targetMemberLevel, memberLevelExpireAt);
}

async function handleSubscriptionEvent(stripe: Stripe, customer: string) {
    const stripeCustomerRef = db.collection('stripeCustomers').doc(customer);
    const stripeCustomerDoc = await stripeCustomerRef.get();

    const customerData = stripeCustomerDoc.data();
    if (!stripeCustomerDoc.exists || !customerData || !customerData.uid) {
        functions.logger.info(`No user found for customer ${customer}`);
        return;
    }

    const user = await getAuth().getUser(customerData.uid);
    if (!user) {
        functions.logger.info(`No user found for customer ${customer}`);
        return;
    }

    const invoices = await stripe.invoices.list({
        customer: customer as string,
        status: 'paid',
        limit: 100,
    });

    const creditRef = db.collection('credits').doc(user.uid);
    await creditRef.set({ stripeInvoiceHistory: invoices.data }, { merge: true });

    return user;
}

async function handleChargeDisputeCreated(stripe: Stripe, dispute: Stripe.Dispute) {
    await creditsControl.serviceReady();

    const chargeId = typeof dispute.charge === 'string' ? dispute.charge : dispute.charge.id;
    const charge = await stripe.charges.retrieve(chargeId, { expand: ['invoice'] });

    const invoice = charge.invoice as Stripe.Invoice;
    if (!invoice) {
        functions.logger.info(`No invoice found for dispute ${dispute.id}`);
    }

    const user = await handleSubscriptionEvent(stripe, invoice.customer as string);
    if (!user) {
        functions.logger.info(`No user found for customer ${invoice.customer}`);
        return;
    }

    let totalCredits = 0;
    invoice.lines?.data.forEach((lineItem) => {
        const priceId = lineItem.price?.id;
        if (!priceId) {
            functions.logger.info(`No price found for invoice ${invoice.id}`);
            return;
        }

        const price = Object.values(PRICES).find((p) => p.stripePriceId === priceId);
        if (!price) {
            functions.logger.info(`No price found for invoice ${invoice.id}`);
            return;
        }

        if (price.credits > 0) {
            totalCredits += price.credits * (lineItem.quantity || 1);
        }
    });

    if (totalCredits > 0) {
        creditsControl
            .decreaseCreditsFor(user.uid, totalCredits, 'Charge dispute', { disputeId: dispute.id, chargeId })
            .catch((e) => functions.logger.error(e));
    }
    // let targetMemberLevel = 0;
    // let memberLevelExpireAt = dayjs().add(1, 'month').toDate();
    // creditsControl.grantMemberLevelFor(user.uid, 0, new Date()).catch((e) => functions.logger.error(e));
}

const expressApp = express();
expressApp.post('/webhook', async (request, response) => {
    const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });
    let event: any;

    // Get the signature sent by Stripe
    const signature = request.headers['stripe-signature'];
    if (!signature) {
        functions.logger.error('⚠️  Missing signature header.');
        response.sendStatus(400);
        return;
    }

    try {
        event = stripe.webhooks.constructEvent((request as any).rawBody, signature, stripeWebhookSecret.value());
    } catch (err) {
        functions.logger.error('⚠️  Webhook signature verification failed.', (err as Error).message);
        response.sendStatus(400);
        return;
    }

    // TODO: ignore already processed events!

    try {
        // Handle the event
        switch (event.type) {
            case 'invoice.paid':
                await handleInvoiceEvent(stripe, event.data.object);
                break;
            case 'customer.subscription.trial_will_end':
            case 'customer.subscription.deleted':
            case 'customer.subscription.created':
            case 'customer.subscription.updated':
            case 'customer.subscription.pending_update_expired':
            case 'customer.subscription.pending_update_applied':
                await handleSubscriptionEvent(stripe, event.data.object.customer as string);
                break;
            case 'charge.dispute.created':
                await handleChargeDisputeCreated(stripe, event.data.object as Stripe.Dispute);
                break;
            default:
                // Unexpected event type
                functions.logger.info(`Unhandled event type ${event.type}.`);
        }
    } catch (error) {
        functions.logger.error('Stripe event handling error', error, event);
    } finally {
        // Return a 200 response to acknowledge receipt of the event
        response.sendStatus(200);
    }
});

export { expressApp as stripeWebhook };
