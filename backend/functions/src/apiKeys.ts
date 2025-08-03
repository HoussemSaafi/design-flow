import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as functions from 'firebase-functions';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import lodash from 'lodash';

import { onCall } from './lib/firebaseHttpsFunctions';

const saltRounds = 10;

const firestore = getFirestore();
const ApiKeysCollection = firestore.collection('apiTokens');

async function verifyApiKeyAndGetUid(token: string) {
    const [id, tokenPart] = token.split(':');
    const doc = await ApiKeysCollection.doc(id).get();
    if (!doc.exists) {
        throw new functions.https.HttpsError('unauthenticated', 'Invalid token');
    }

    const { hashedToken, uid } = doc.data() as { hashedToken: string; uid: string };
    const correct = await bcrypt.compare(tokenPart, hashedToken);
    if (!correct) {
        throw new functions.https.HttpsError('unauthenticated', 'Invalid token');
    }

    ApiKeysCollection.doc(id)
        .update({ lastUsedAt: FieldValue.serverTimestamp() })
        .catch((error) => {
            functions.logger.error('Error updating API key lastUsedAt', error);
        });

    return uid;
}

async function deleteUserApiKeys(uid: string) {
    const batch = firestore.batch();

    const querySnapshot = await ApiKeysCollection.where('uid', '==', uid).get();
    if (!querySnapshot.empty) {
        for (const doc of querySnapshot.docs) {
            batch.delete(doc.ref);
        }
    }

    await batch.commit();
}

const generateApiKey = onCall(async (req) => {
    const uid = req.auth!.uid; // TODO: can I make it non-null without using ! inside onCall?

    const user = await getAuth().getUser(uid);
    const providerIds = user.providerData.map((p) => p.providerId);
    if (providerIds.includes('password') && !user.emailVerified) {
        throw new functions.https.HttpsError('unauthenticated', 'User not verified');
    }

    const name = req.data.name;

    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = await bcrypt.hash(token, saltRounds);

    const docRef = ApiKeysCollection.doc();

    const apiKey = `${docRef.id}:${token}`;
    const apiKeySegment = `${apiKey.slice(0, 3)}...${apiKey.slice(-4)}`;

    await docRef.set({ name, apiKeySegment, hashedToken, uid, createdAt: FieldValue.serverTimestamp() });

    return { apiKey, id: docRef.id };
});

const updateApiKeyName = onCall(async (req) => {
    const uid = req.auth!.uid;
    const { id, name } = req.data;
    if (!id || !name) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid arguments');
    }

    const doc = await ApiKeysCollection.doc(id).get();
    const docData = doc.data();
    if (!doc.exists || !docData || docData.uid !== uid) {
        throw new functions.https.HttpsError('not-found', 'API key not found');
    }

    await doc.ref.update({ name });

    return { success: true };
});

const deleteApiKey = onCall(async (req) => {
    const uid = req.auth!.uid;
    const id = req.data.id;

    const doc = await ApiKeysCollection.doc(id).get();
    const docData = doc.data();
    if (!doc.exists || !docData || docData.uid !== uid) {
        throw new functions.https.HttpsError('not-found', 'API key not found');
    }

    await doc.ref.delete();

    return { success: true };
});

const listApiKeys = onCall(async (req) => {
    const uid = req.auth!.uid;
    const querySnapshot = await ApiKeysCollection.where('uid', '==', uid).orderBy('createdAt', 'desc').get();
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...lodash.omit(doc.data(), 'hashedToken') }));
});

const handlers = { generate: generateApiKey, delete: deleteApiKey, list: listApiKeys, updateName: updateApiKeyName };

export { verifyApiKeyAndGetUid, deleteUserApiKeys, handlers };
