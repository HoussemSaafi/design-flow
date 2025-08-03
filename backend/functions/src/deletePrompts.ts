import * as functions from 'firebase-functions';

import { deleteQueryBatch } from './lib/utils';

function deleteAllPrompts(db: FirebaseFirestore.Firestore, uid: string) {
    functions.logger.info(`User ${uid} has requested to delete all prompts`);

    const promptsRef = db.collection('users').doc(uid).collection('prompts');
    const query = promptsRef.orderBy('__name__').limit(100);

    return new Promise<void>((resolve, reject) => {
        deleteQueryBatch(db, query, resolve).catch(reject);
    });
}

async function deletePromptById(db: FirebaseFirestore.Firestore, uid: string, promptId: string) {
    const docRef = db.collection('users').doc(uid).collection('prompts').doc(promptId);
    const doc = await docRef.get();
    const data = doc.data();

    if (!doc.exists || !data) {
        throw new Error('Document does not exist');
    }

    db.collection('deletedPrompts').doc(promptId).set(data);

    return docRef.delete();
}

export { deleteAllPrompts, deletePromptById };
