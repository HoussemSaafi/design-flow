import { getFirestore } from 'firebase-admin/firestore';
import * as functionsV2 from 'firebase-functions/v2';
import { Response } from 'express';
import { SecretExposer } from '../postrefactor/shared/services/secrets';
import creditsControl from '../postrefactor/shared/services/credits';
import JinaAI from 'jinaai';
import { getAuth } from 'firebase-admin/auth';
import { getOrInitializeCredits } from '../lib/credits';

export type ChatCompletionProps = {
    chatId?: string,
    prompt: string,
    image?: string;
};

const db = getFirestore();

async function chatCompletion(req: functionsV2.https.Request, res: Response) {

    try {
        const idToken = req.get('Authorization')?.split('Bearer ')[1];
        if (!idToken) {
            throw new functionsV2.https.HttpsError(
                'unauthenticated', 'The function must be called while authenticated.'
            );
        }

        const decodedToken = await getAuth().verifyIdToken(idToken);
        if (!decodedToken) {
            throw new functionsV2.https.HttpsError(
                'unauthenticated', 'The function must be called while authenticated.'
            );
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const { chatId, prompt } = req.body as ChatCompletionProps;
        const uid = decodedToken.uid;
        let internalChatId = chatId ?? '';

        const creditRecord = await getOrInitializeCredits(uid, db);
        const isSubscribedUser = (creditRecord.memberLevel || 0) > 0;

        if (!creditRecord.remaining) {
            throw new functionsV2.https.HttpsError(
                'failed-precondition',
                `Please purchase more credits in the Billing page.`,
            );
        }

        const jinaai = new JinaAI({
            secrets: {
                'jinachat-secret': new SecretExposer().JINA_CHAT_API_KEY,
            },
        });

        const decoder = new TextDecoder();
        const stream = await jinaai.generate(prompt, { chatId: internalChatId, stream: true });
        let isFirstEvent = true;

        while (true) {
            const { done, value } = await stream.read();
            if (done) break;
            const streamData = decoder.decode(value);
            if (isFirstEvent) {
                const parsedData = JSON.parse(streamData.slice(5).trim());
                internalChatId = parsedData?.choices[0]?.chatId;
                isFirstEvent = false;
            }
            if (!streamData.includes('[DONE]')) {
                res.write(streamData);
            }
        }
        await db.collection('users').doc(uid).collection('chatInfo').doc('data').set({ internalChatId });

        if (!isSubscribedUser) {
            await creditsControl.serviceReady();
            await creditsControl.decreaseCreditsFor(uid, 1, 'CHAT_COMPLETION', { chatId: internalChatId });
        }
        res.end();
    } catch (error: any) {
        res.write(`data: ${JSON.stringify({ error: error.message })}`);
        res.end();
    }
}

export default chatCompletion;