import * as functions from 'firebase-functions';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

function objectsToCSV(arrayOfObjects: any[]) {
    if (!Array.isArray(arrayOfObjects) || arrayOfObjects.length === 0) {
        return null;
    }

    const headers = Object.keys(arrayOfObjects[0]);

    const rows = arrayOfObjects.map((obj) => {
        return headers.map((header) => JSON.stringify(obj[header])).join(',');
    });

    return `${headers.join(',')}\n${rows.join('\n')}`;
}

type RowType = {
    userId: string;
    email?: string;
    createdAt: FirebaseFirestore.Timestamp;
    creditHistoryCount: number;
    latestCreditHistoryDate?: FirebaseFirestore.Timestamp;
    latestCreditHistoryReason?: FirebaseFirestore.Timestamp;
    decisionCount: number;
    remainingCredits: number;
    totalCredits: number;
    achievementCount: number;
};

async function getRow(
    db: FirebaseFirestore.Firestore,
    doc: FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>,
) {
    try {
        const userPr = getAuth()
            .getUser(doc.id)
            .catch(() => null);
        const creditsDocPr = db.collection('credits').doc(doc.id).get();

        const creditHistoriesRef = doc.ref.collection('creditHistory');
        const latestCreditHistoryPr = creditHistoriesRef.orderBy('createdAt', 'desc').limit(1).get();

        const creditHistoryCountPr = await creditHistoriesRef
            .count()
            .get()
            .then((snap) => snap.data().count);

        const decisionCountPr = await doc.ref
            .collection('decisions')
            .count()
            .get()
            .then((snap) => snap.data().count);

        const [user, creditsDoc, latestCreditHistory, creditHistoryCount, decisionCount] = await Promise.all([
            userPr,
            creditsDocPr,
            latestCreditHistoryPr,
            creditHistoryCountPr,
            decisionCountPr,
        ]);

        if (!user) {
            return null;
        }

        const userData = doc.data();
        const creditsData = creditsDoc.data();

        const latestCreditHistoryData = latestCreditHistory.docs[0]?.data();

        return {
            userId: doc.id,
            email: user.email,
            createdAt: userData?.createdAt?.toDate(),
            decisionCount,

            remainingCredits: creditsData?.remaining || 0,
            totalCredits: creditsData?.total || 0,
            achievementCount: creditsData?.achievements?.length || 0,

            creditHistoryCount,
            latestCreditHistoryDate: latestCreditHistoryData?.createdAt?.toDate(),
            latestCreditHistoryReason: latestCreditHistoryData?.reason,
        };
    } catch (error) {
        functions.logger.error(error);
        return null;
    }
}

async function exportUsageStat(db: FirebaseFirestore.Firestore, docId: string) {
    const docRef = db.collection('usage-stat-exports').doc(docId);
    const doc = await docRef.get();
    const docData = doc.data();

    if (!doc.exists || docData?.status === 'in-progress' || docData?.status === 'finished') {
        return;
    }

    await docRef.update({ status: 'in-progress', iteration: FieldValue.increment(1) });

    const startCount = docData?.totalExportedCount || 0;

    const rows: RowType[] = [];

    const usersRef = db.collection('users');

    let snapshot = await usersRef.orderBy('__name__').offset(startCount).limit(1000).get();
    let finished = snapshot.size === 0;

    while (snapshot.size > 0 && rows.length < 24000) {
        console.log('snapshot.size', snapshot.size, 'rows.length', rows.length);

        const subRows = snapshot.docs.map((doc) => getRow(db, doc));

        rows.push(...((await Promise.all(subRows)).filter((row) => !!row) as RowType[]));

        snapshot = await usersRef
            .orderBy('__name__')
            .offset(startCount + rows.length)
            .limit(1000)
            .get();

        finished = snapshot.size === 0;
    }

    functions.logger.info(`${rows.length} rows to export`);

    const csv = objectsToCSV(rows);

    const bucket = getStorage().bucket();
    const file = bucket.file(`usage-stat-exports/${docId}-${startCount}-${startCount + rows.length}.csv`);
    await file.save(csv || '');

    await docRef.update({
        status: finished ? 'finished' : 'completed',
        completedAt: FieldValue.serverTimestamp(),
        totalExportedCount: FieldValue.increment(rows.length),
    });
}

async function getStats(db: FirebaseFirestore.Firestore) {
    let promptCount = await db
        .collection('deletedPrompts')
        .count()
        .get()
        .then((snap) => snap.data().count);

    promptCount += await db
        .collectionGroup('prompts')
        .count()
        .get()
        .then((snap) => snap.data().count);

    const userCount = await db
        .collection('users')
        .count()
        .get()
        .then((snap) => snap.data().count);

    return { userCount, promptCount };
}

export { getStats, exportUsageStat };
