import creditsControl from '../postrefactor/shared/services/credits';

type CreditType = {
    remaining: number;
    total: number;
    stripeInvoiceHistory?: unknown[];
    personalPromoCode?: {
        stripePromoCodeId: string;
        code: string;
        createdAt: FirebaseFirestore.Timestamp;
        usedAt?: FirebaseFirestore.Timestamp;
    };
};

const FREE_CREDIT_COUNT_FOR_NEW_USER = 50;

async function initializeUserCredits(uid: string, db: FirebaseFirestore.Firestore) {
    const creditData: CreditType = {
        remaining: FREE_CREDIT_COUNT_FOR_NEW_USER,
        total: FREE_CREDIT_COUNT_FOR_NEW_USER,
        stripeInvoiceHistory: [],
    };

    const docRef = db.collection('credits').doc(uid);
    await docRef.set(creditData, { merge: true });

    return creditData;
}

// async function getOrInitializeCredits(uid: string, db: FirebaseFirestore.Firestore) {
//     const isUnlimited = await isSubscribedToUnlimitedPlan(db, uid);
//     if (isUnlimited) {
//         return { remaining: Infinity, total: Infinity };
//     }

//     const creditRef = db.collection('credits').doc(uid);
//     const creditDoc = await creditRef.get();
//     const creditData = creditDoc.data() as CreditType;

//     if (!creditDoc.exists || !creditData) {
//         return initializeUserCredits(uid, db);
//     }

//     if (typeof creditData.remaining !== 'number' || Number.isNaN(creditData.remaining)) {
//         return initializeUserCredits(uid, db);
//     }

//     if (typeof creditData.total !== 'number' || Number.isNaN(creditData.total)) {
//         return initializeUserCredits(uid, db);
//     }

//     return creditData;
// }

async function getOrInitializeCredits(uid: string, ..._whatever: any[]) {
    await creditsControl.serviceReady();

    const credits = await creditsControl.secureCreditRecordFor(uid);

    // eslint-disable-next-line @typescript-eslint/no-magic-numbers
    if ((credits.memberLevel || 0) >= 99) {
        credits.remaining = Infinity;
        credits.total = Infinity;
    }

    return credits;
}

export { getOrInitializeCredits, initializeUserCredits, CreditType };
