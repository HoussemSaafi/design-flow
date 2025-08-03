import * as functions from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import Stripe from 'stripe';

const stripeSecretKey = defineSecret('STRIPE_SECRET_KEY');

// TODO: save this subscription data in the user document
// async function getUserSubscribedPlans(db: FirebaseFirestore.Firestore, uid: string) {
//     const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

//     const userDocRef = await db.collection('users').doc(uid).get();
//     const userData = userDocRef.data();

//     if (!userData || !userData.stripeCustomerId) {
//         return [];
//     }

//     const subscriptions = await stripe.subscriptions.list({
//         customer: userData.stripeCustomerId as string,
//         status: 'active',
//     });

//     const subscribedPlans: string[] = [];

//     subscriptions.data.forEach((sub) => {
//         sub.items.data.forEach((item) => {
//             const productId = item.price?.product as string;
//             if (!productId) {
//                 return;
//             }

//             const prices = Object.values(PRICES).filter((p) => p.stripeProductId === productId);
//             if (!prices.length) {
//                 return;
//             }

//             for (const price of prices) {
//                 if (price.interval !== 'one_time') {
//                     subscribedPlans.push(price.name);
//                 }
//             }
//         });
//     });

//     return subscribedPlans;
// }

// async function isSubscribedToUnlimitedPlan(db: FirebaseFirestore.Firestore, uid: string) {
//     const subscribedPlans = await getUserSubscribedPlans(db, uid);
//     return subscribedPlans.some((plan) => UNLIMITED_PLAN_NAMES.includes(plan));
// }

async function cancelAllSubscriptions(db: FirebaseFirestore.Firestore, uid: string) {
    const stripe = new Stripe(stripeSecretKey.value(), { apiVersion: '2022-11-15' });

    const userDocRef = await db.collection('users').doc(uid).get();
    const userData = userDocRef.data();

    if (!userData || !userData.stripeCustomerId) {
        return;
    }

    const customerId = userData.stripeCustomerId as string;
    const subscriptions = await stripe.subscriptions.list({ customer: customerId });
    for (const subscription of subscriptions.data) {
        await stripe.subscriptions.del(subscription.id);
    }
    functions.logger.info(
        `Successfully cancelled ${subscriptions.data.length} subscriptions for customer ${customerId}`,
    );
}

export { cancelAllSubscriptions };
