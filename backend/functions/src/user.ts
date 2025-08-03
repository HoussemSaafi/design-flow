import { UserRecord, getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import Stripe from 'stripe';

import { deleteAllPrompts } from './deletePrompts';
import { deleteUserApiKeys } from './apiKeys';
import { cancelAllSubscriptions } from './lib/purchase';

async function createStripeCustomer(
    user: UserRecord,
    stripe: Stripe,
    db: FirebaseFirestore.Firestore,
): Promise<string> {
    const customer = await stripe.customers.create({
        email: user.email,
        name: user.displayName,
        metadata: { uid: user.uid, from: 'promptOps' },
    });

    const uRef = db.collection('users').doc(user.uid);
    await uRef.set({ stripeCustomerId: customer.id, createdAt: FieldValue.serverTimestamp() }, { merge: true });

    const sRef = db.collection('stripeCustomers').doc(customer.id);
    await sRef.set({ uid: user.uid }, { merge: true });

    return customer.id;
}

async function deleteQueryBatch(db: FirebaseFirestore.Firestore, query: FirebaseFirestore.Query) {
    const snapshot = await query.get();

    if (snapshot.size === 0) {
        // When there are no documents left, we are done
        return;
    }

    // Delete documents in a batch
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });
    await batch.commit();

    // Recurse on the next process tick, to avoid exploding the stack.
    process.nextTick(async () => {
        await deleteQueryBatch(db, query);
    });
}

async function deleteUser(db: FirebaseFirestore.Firestore, uid: string): Promise<void> {
    await cancelAllSubscriptions(db, uid);
    await deleteUserApiKeys(uid);
    await deleteAllPrompts(db, uid);

    const creditRef = db.collection('credits').doc(uid);
    const userRef = db.collection('users').doc(uid);

    // Deleting all subcollections
    const subCollections = await userRef.listCollections();
    for (const subCollection of subCollections) {
        const query = subCollection.orderBy('__name__').limit(100);
        await deleteQueryBatch(db, query);
    }

    await creditRef.delete();
    await userRef.delete();
    await getAuth().deleteUser(uid);
}

export { createStripeCustomer, deleteUser };
