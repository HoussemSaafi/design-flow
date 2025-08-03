import { FieldValue } from 'firebase-admin/firestore';

import creditsControl from './postrefactor/shared/services/credits';

const achievementIds = [
    'first-optimize',
    '10x-optimize',
    'chatgpt-optimize',
    'dalle-optimize',
    'sd-optimize',
    'midjourney-optimize',
    'text-davinci-optimize',
    'gpt4-optimize',
    'lexica-optimize',
    'kandinsky-optimize',
    'enabled-preview',
    'enabled-multilang',
    'enabled-iterations',
    'enabled-no-spam',
    'enabled-shorten',
    'enabled-high-quality',
    'claude-optimize',
    'all-achievements'
];

async function getGiftCreditCount(uid: string) {
    // free user: +1/per each achievement
    // lite subscriber: +2/per each achievement
    // standard subscriber: +3/per each achievement
    // max subscriber: +5/per each achievement

    await creditsControl.serviceReady();
    const credits = await creditsControl.secureCreditRecordFor(uid);
    const memberLevel = credits.memberLevel || 0;

    let booster = 0;

    if (memberLevel >= 3) {
        booster += 5;
    } else if (memberLevel >= 2) {
        booster += 3;
    } else if (memberLevel >= 1) {
        booster += 2;
    }

    return booster === 0 ? 1 : booster;
}

async function unlockAchievement(db: FirebaseFirestore.Firestore, uid: string, achievementId: string) {
    if (!achievementIds.includes(achievementId)) {
        throw new Error('Invalid achievement id');
    }

    const creditRef = db.collection('credits').doc(uid);
    const creditData = (await creditRef.get()).data() || { total: 0, remaining: 0, achievements: [] };

    if (creditData.achievements?.includes(achievementId)) {
        throw new Error('Achievement already unlocked');
    }

    let creditCount = await getGiftCreditCount(uid);
    if (achievementId === 'all-achievements') {
        creditCount *= 10;
    }

    await creditsControl.serviceReady();
    await creditsControl.increaseCreditsFor(uid, creditCount, 'ACHIEVEMENT', { achievementId });

    await creditRef.update({
        achievements: FieldValue.arrayUnion(achievementId),
    });

    return { givenCreditAmount: creditCount };
}

export { unlockAchievement };
