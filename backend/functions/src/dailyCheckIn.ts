import * as functions from 'firebase-functions';
import { FieldValue } from 'firebase-admin/firestore';

import creditsControl from './postrefactor/shared/services/credits';

async function getBoostMultiplier(uid: string) {

    await creditsControl.serviceReady();

    const creditsRecord = await creditsControl.secureCreditRecordFor(uid);

    const memberLevel = creditsRecord.memberLevel || 0;

    let booster = 1;

    if (memberLevel >= 1) {
        booster = 2;
    }

    if (memberLevel >= 2) {
        booster = 3;
    }

    if (memberLevel >= 3) {
        booster = 5;
    }

    return booster;
}

async function checkLastNDaysStreak(db: FirebaseFirestore.Firestore, uid: string, currentDate: Date, n: number) {
    const lastNDays = Array.from({ length: n }, (_, i) => {
        const date = new Date(currentDate);
        date.setDate(date.getDate() - i);
        return date.toISOString().slice(0, 10);
    });

    const checkedDayCount = await db
        .collection('dailyCheckInLogs')
        .doc(uid)
        .collection('dailyLogs')
        .where('date', '>=', lastNDays[n - 1])
        .where('date', '<=', lastNDays[0])
        .get()
        .then((snapshot) => snapshot.size);

    return checkedDayCount === n;
}

async function dailyCheckIn(db: FirebaseFirestore.Firestore, uid: string) {
    const currentDate = new Date().toISOString().slice(0, 10);
    const currentDateObj = new Date(currentDate);
    await creditsControl.serviceReady();

    if (isNaN(currentDateObj.getTime())) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid date');
    }

    const currentMonth = currentDate.slice(0, 7);

    const dailyLogDoc = await db.collection('dailyCheckInLogs').doc(uid).collection('dailyLogs').doc(currentDate).get();

    const monthlyLogDoc = await db
        .collection('dailyCheckInLogs')
        .doc(uid)
        .collection('monthlyLogs')
        .doc(currentMonth)
        .get();

    const dates: string[] = monthlyLogDoc.data()?.dates || [];
    if (dailyLogDoc.exists) {
        return { dates, bonusCredits: 0 };
    }

    await dailyLogDoc.ref.set({ createdAt: FieldValue.serverTimestamp(), date: currentDate });
    await monthlyLogDoc.ref.set({ dates: FieldValue.arrayUnion(currentDate) }, { merge: true });
    dates.push(currentDate);

    const booster = await getBoostMultiplier(uid);

    const dailyCheckInBonus = 1 * booster;
    await creditsControl.increaseCreditsFor(uid, dailyCheckInBonus, 'DAILY_CHECK_IN_BONUS');

    let bonusCredits = dailyCheckInBonus;

    // If today is Sunday and the user has checked in for the whole week, give them a bonus
    if (currentDateObj.getDay() === 0) {
        const isWeekStreak = await checkLastNDaysStreak(db, uid, currentDateObj, 7);
        if (isWeekStreak) {
            const weeklyCheckInBonus = 7 * booster;
            await creditsControl.increaseCreditsFor(uid, weeklyCheckInBonus, 'DAILY_CHECK_IN_WEEK_STREAK_BONUS');
            bonusCredits += weeklyCheckInBonus;
        }
    }

    // if today is the last day of the month and the user has checked in for the whole month, give them a bonus
    const endOfMonth = new Date(currentDateObj.getFullYear(), currentDateObj.getMonth() + 1, 0);
    if (currentDateObj.getDate() === endOfMonth.getDate()) {
        const isMonthStreak = await checkLastNDaysStreak(db, uid, currentDateObj, endOfMonth.getDate());
        if (isMonthStreak) {
            const monthlyCheckInBonus = 30 * booster;
            await creditsControl.increaseCreditsFor(uid, monthlyCheckInBonus, 'DAILY_CHECK_IN_MONTH_STREAK_BONUS');
            bonusCredits += monthlyCheckInBonus;
        }
    }

    return { dates, bonusCredits };
}

export { dailyCheckIn };
