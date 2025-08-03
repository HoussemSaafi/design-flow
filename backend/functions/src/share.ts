import * as functions from 'firebase-functions';

import creditsControl from './postrefactor/shared/services/credits';

function sharePromptById(db: FirebaseFirestore.Firestore, uid: string, promptId: string) {
    const docRef = db.collection('users').doc(uid).collection('prompts').doc(promptId);

    return docRef.update({ isPublic: true, id: promptId });
}

async function getSharedPromptById(db: FirebaseFirestore.Firestore, promptId: string) {
    const promptsRef = db.collectionGroup('prompts');

    const docRef = await promptsRef.where('id', '==', promptId).where('isPublic', '==', true).get();

    if (docRef.empty) {
        throw new functions.https.HttpsError('not-found', 'Prompt not found');
    }

    const ownerUid = docRef.docs[0].ref.parent.parent?.id;
    return { ...docRef.docs[0].data(), ownerUid };
}

async function giveOneCreditToSharer(db: FirebaseFirestore.Firestore, uid: string, promptId: string) {
    const promptsRef = db.collectionGroup('prompts');

    const docRef = await promptsRef.where('id', '==', promptId).where('isPublic', '==', true).get();
    const doc = docRef.docs[0].data();

    if (docRef.empty || !doc) {
        throw new functions.https.HttpsError('not-found', 'Prompt not found');
    }

    if (doc.givenSharedCredit) {
        throw new functions.https.HttpsError('failed-precondition', 'This prompt has already been given a credit');
    }

    const ownerUid = docRef.docs[0].ref.parent.parent?.id;

    if (!ownerUid) {
        throw new functions.https.HttpsError('not-found', 'Prompt owner not found');
    }

    if (ownerUid === uid) {
        throw new functions.https.HttpsError('failed-precondition', 'You are the owner of this prompt');
    }

    await creditsControl.serviceReady();
    await creditsControl.increaseCreditsFor(ownerUid, 1, 'SHARED_PROMPT', { promptId, ownerUid, giverUid: uid });

    await docRef.docs[0].ref.update({ givenSharedCredit: true });
}

export { sharePromptById, getSharedPromptById, giveOneCreditToSharer };
