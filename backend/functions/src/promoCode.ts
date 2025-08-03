import * as functions from 'firebase-functions';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import Stripe from 'stripe';

import { CreditType, getOrInitializeCredits } from './lib/credits';
import { STRIPE_COUPON_IDS } from './lib/constants';
import { createStripeCustomer } from './user';

async function generatePersonalPromoCode(
    db: FirebaseFirestore.Firestore,
    stripe: Stripe,
    uid: string,
): Promise<{ promoCode: string; expiresAt: number }> {
    const user = await db.collection('users').doc(uid).get();
    const userData = user.data() as { stripeCustomerId?: string };
    let stripeCustomerId = userData.stripeCustomerId;

    if (!stripeCustomerId) {
        const user = await getAuth().getUser(uid);
        stripeCustomerId = await createStripeCustomer(user, stripe, db);
    }

    const creditData = await getOrInitializeCredits(uid, db);
    const { total, remaining } = creditData;

    if (creditData.personalPromoCode) {
        throw new functions.https.HttpsError('failed-precondition', 'User already has a promo code');
    }

    // if (remaining > total * 0.33) {
    //     throw new functions.https.HttpsError('failed-precondition', 'User has too many credits');
    // }

    // check if it is a shallow user, i.e. used at least 5 credits
    if (total - remaining < 5) {
        throw new functions.https.HttpsError(
            'failed-precondition',
            `User has not used enough credits ${remaining}/${total}`,
        );
    }

    const invoices = await stripe.invoices.list({ customer: stripeCustomerId, limit: 1, status: 'paid' });
    if (invoices.data.length > 0) {
        throw new functions.https.HttpsError('failed-precondition', 'User has already paid');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24; // expire in 24 hours

    const promoCode = await stripe.promotionCodes.create({
        coupon: STRIPE_COUPON_IDS.shallowUser,
        customer: stripeCustomerId,
        max_redemptions: 1,
        expires_at: expiresAt,
    });

    const personalPromoCode: CreditType['personalPromoCode'] = {
        stripePromoCodeId: promoCode.id,
        code: promoCode.code,
        createdAt: FieldValue.serverTimestamp() as FirebaseFirestore.Timestamp,
    };

    const docRef = db.collection('credits').doc(uid);
    await docRef.set({ personalPromoCode }, { merge: true });

    return { promoCode: promoCode.code, expiresAt: expiresAt };
}

export { createStripeCustomer, generatePersonalPromoCode };
