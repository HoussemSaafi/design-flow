import { FieldValue } from 'firebase-admin/firestore';

async function userCopiedOptimizedPrompt(db: FirebaseFirestore.Firestore, uid: string, promptId: string) {
    const docRef = db.collection('users').doc(uid).collection('prompts').doc(promptId);
    await docRef.update({ optimizedPromptCopiedCount: FieldValue.increment(1) });
}

export { userCopiedOptimizedPrompt };
