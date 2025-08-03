import * as functions from 'firebase-functions';
import { FieldValue } from 'firebase-admin/firestore';
import { UserRecord } from 'firebase-admin/auth';
// import * as Hjson from 'hjson';
import { getOrInitializeCredits } from './lib/credits';
import creditsControl from './postrefactor/shared/services/credits';
import {
    convertImage2Prompt,
    estimatedCredit,
    getOptimizedPrompt,
    runTemplate,
    PromptRequestType,
    PromptResponseType,
} from './promptGen';
import { setupTraceId } from 'civkit';

export async function selectModelForHighQuality(
    db: FirebaseFirestore.Firestore,
    uid: string,
): Promise<'gpt-3.5-turbo' | 'gpt-4'> {
    const today = new Date().toISOString().slice(0, 10);

    const gpt4UsageRef = db.collection('gpt4Usage').doc(today).collection('users').doc(uid);
    const gpt4Usage = await gpt4UsageRef.get();
    const usageData = gpt4Usage.data() || {};

    const usedCount = usageData.usedCount || 0;
    const probability = 1 - usedCount / 500;

    const model = Math.random() < probability ? 'gpt-4' : 'gpt-3.5-turbo';
    if (model === 'gpt-4') {
        gpt4UsageRef
            .set({ usedCount: FieldValue.increment(1) }, { merge: true })
            .catch((e) => functions.logger.error('Error updating gpt4Usage', e));

        gpt4UsageRef
            .collection('usage')
            .add({ timestamp: FieldValue.serverTimestamp() })
            .catch((e) => functions.logger.error('Error updating gpt4Usage', e));

        db.collection('gpt4Usage')
            .doc(today)
            .set({ [uid]: FieldValue.increment(1) }, { merge: true })
            .catch((e) => functions.logger.error('Error updating gpt4Usage', e));
    }

    return model;
}

async function getPrompt(
    db: FirebaseFirestore.Firestore,
    user: UserRecord,
    data: Partial<PromptRequestType>,
    reason = 'PROMPT_ANALYSIS',
    costCredits = true,
    generatePreview = false,
): Promise<PromptResponseType> {
    if (!(data.prompt || data.imagePrompt)) {
        throw new functions.https.HttpsError('invalid-argument', 'Field `prompt` or `imagePrompt` must be presented');
    }
    if (!data.targetModel) {
        throw new functions.https.HttpsError('invalid-argument', 'Field `targetModel` must be presented');
    }

    setupTraceId();

    const providerIds = user.providerData.map((p) => p.providerId);
    if (providerIds.includes('password') && !user.emailVerified) {
        throw new functions.https.HttpsError('unauthenticated', 'User not verified');
    }

    let req: PromptRequestType = {
        prompt: data.prompt!,
        imagePrompt: data.imagePrompt || '',
        targetModel: data.targetModel,
        features: data.features || [],
        iterations: data.iterations || 1,
        uiLanguage: data.uiLanguage || 'en',
        previewSettings: data.previewSettings || {},
        timeout: data.timeout || 20000,
        previewVariables: data.previewVariables || {},
        targetLanguage: data.targetLanguage,
        resultCount: data.resultCount || 1,
    };

    const { uid } = user;

    const creditRecord = await getOrInitializeCredits(uid, db);
    const isSubscribedUser = (creditRecord.memberLevel || 0) > 0;

    let remainingCredits;
    if (costCredits) {
        remainingCredits = creditRecord.remaining || 0;
        if (remainingCredits < estimatedCredit(req, isSubscribedUser)) {
            throw new functions.https.HttpsError(
                'failed-precondition',
                `You only have ${remainingCredits} credits left but this request takes ${estimatedCredit(
                    req,
                    isSubscribedUser,
                )} credits.
                Please purchase more credits in the Billing page.`,
            );
        }
    }

    let result: Partial<PromptResponseType>;

    if (req.features.includes('template_run')) {
        result = await runTemplate(req as PromptResponseType);
        result.credits = estimatedCredit(req, isSubscribedUser);
        reason = 'TEMPLATE_RUN';
    } else {
        let modelName = 'gpt-3.5-turbo' as 'gpt-3.5-turbo' | 'gpt-4';
        if (req.features.includes('high_quality')) {
            modelName = await selectModelForHighQuality(db, uid);
        }

        if (req.imagePrompt) {
            req = await convertImage2Prompt(req, modelName);
        }

        result = await getOptimizedPrompt(req, modelName, isSubscribedUser, generatePreview);
        result.createdAt = FieldValue.serverTimestamp();
        result.userId = user.uid;

        const docRef = db.collection('users').doc(uid).collection('prompts').doc();
        result.id = docRef.id;

        await docRef.set({ ...result, optimizedPromptCopiedCount: 0 }).catch((e) => functions.logger.error(e));

        result.createdAt = Date.now();
    }

    if (costCredits) {
        await creditsControl.serviceReady();
        await creditsControl.decreaseCreditsFor(uid, result.credits ?? 1, reason, { promptId: result.id });
    }

    functions.logger.info('result', result);

    return result as PromptResponseType;
}

export { getPrompt };
