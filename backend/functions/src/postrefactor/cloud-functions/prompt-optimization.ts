import { ParamValidationError, RPCHost, ResourceNotFoundError, marshalErrorLike } from 'civkit';
import { singleton } from 'tsyringe';
import { Readable, isReadable, once } from 'stream';
import { getFirestore } from 'firebase-admin/firestore';

import textTranslationService from '../shared/services/translation';
import {
    Logger,
    CloudHTTPv2,
    AuthDTO,
    Param,
    OutputServerEventStream,
    InsufficientCreditsError,
    CreditsControl,
} from '../shared';
import { OptimizedPrompt, PromptRequest, SUPPORTED_FEATURES } from '../db/prompt-optimizations';
import { estimatedCredit, getPreviewPrompt, hasSubstitute, replaceVariables } from '../../promptGen';
import { getOrInitializeCredits } from '../../lib/credits';

const firestore = getFirestore();

async function generatePreview(
    prompt: string,
    targetModel: PromptRequest['targetModel'],
    previewSettings: PromptRequest['previewSettings'],
    isAfter: boolean,
    outputStream?: OutputServerEventStream,
    language?: string,
) {
    const result = await getPreviewPrompt(targetModel, prompt, previewSettings, {
        language,
        isAfter,
        stream: !!outputStream,
    });

    let response;

    if (isReadable(result)) {
        const responseStream = result as Readable;
        const output: string[] = [];

        if (outputStream) {
            responseStream.pipe(outputStream, { end: true });
        }

        responseStream.on('data', (sse: string) => {
            output.push(sse);
        });

        await once(responseStream, 'close');

        response = output.join('');
    } else {
        response = result as string;
        if (outputStream) {
            outputStream.push(response);
            outputStream.end();
        }
    }

    return response;
}

@singleton()
export class PromptOptimizationHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(protected globalLogger: Logger, protected creditsControl: CreditsControl) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudHTTPv2({
        runtime: {
            memory: '512MiB',
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
            timeoutSeconds: 540,
        },
        returnType: [String, Object],
    })
    async po_generatePreview(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('prompt', { required: true }) prompt: string,
        @Param('beforeOrAfter', { required: true, validate: (val: string) => ['before', 'after'].includes(val) })
        beforeOrAfter: 'before' | 'after',
        @Param('stream', { required: true, default: false }) stream: boolean,
    ) {
        let outputStream: OutputServerEventStream | undefined;
        if (stream) {
            outputStream = new OutputServerEventStream();
        }

        const run = async () => {
            const uid = await fbAuth.assertUID();

            const record = await OptimizedPrompt.fromFirestore(id, `users/${uid}/prompts`);
            if (!record) {
                throw new ResourceNotFoundError('Prompt not found');
            }
            if (!record.features.includes(SUPPORTED_FEATURES.PREVIEW)) {
                throw new ParamValidationError('Preview feature is not enabled');
            }
            if (beforeOrAfter === 'before' && record.features.includes('no_before_preview')) {
                throw new ParamValidationError('Before preview is not enabled');
            }
            if (beforeOrAfter === 'after' && record.features.includes('no_after_preview')) {
                throw new ParamValidationError('After preview is not enabled');
            }

            if (beforeOrAfter === 'before' && record.prompt !== prompt) {
                throw new ParamValidationError('Prompt does not match');
            } else if (beforeOrAfter === 'after') {
                let found = record.promptOptimized === prompt;
                for (const result of record.results ?? []) {
                    if (result.promptOptimized === prompt) {
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    throw new ParamValidationError('Prompt does not match');
                }
            }

            const preview = record.getPreview(prompt, beforeOrAfter);
            if (preview) {
                if (outputStream) {
                    outputStream.push(preview);
                    outputStream.end();
                }

                return preview;
            }

            let finalPrompt = prompt;
            if (record.features.includes(SUPPORTED_FEATURES.VARIABLE_SUBS) && record.previewVariables) {
                finalPrompt = replaceVariables(prompt, record.previewVariables);
            }

            let language: string | undefined;
            if (beforeOrAfter === 'before') {
                await textTranslationService.serviceReady();
                language = await textTranslationService.detectLanguage(prompt);
            } else {
                if (record.promptOptimized === prompt) {
                    language = record.language;
                } else {
                    for (const result of record.results ?? []) {
                        if (result.promptOptimized === prompt) {
                            language = result.language;
                            break;
                        }
                    }
                }
            }

            const response = await generatePreview(
                finalPrompt,
                record.targetModel,
                record.previewSettings,
                beforeOrAfter === 'after',
                outputStream,
                language,
            );

            const previewType = ['dalle', 'sd', 'midjourney', 'kandinsky', 'lexica'].includes(record.targetModel)
                ? 'imageUrl'
                : 'text';

            await firestore.runTransaction(async (transaction) => {
                const doc = await transaction.get(record._ref!);
                const data = doc.data();

                if (!doc.exists || !data) {
                    throw new ResourceNotFoundError('Prompt not found');
                }

                const patch: any = {};
                if (beforeOrAfter === 'before') {
                    patch['previewResults.before'] = response;
                    patch['previewResults.type'] = previewType;
                } else if (beforeOrAfter === 'after') {
                    if (data.promptOptimized === prompt) {
                        patch['previewResults.after'] = response;
                        patch['previewResults.type'] = previewType;
                    }
                    patch.results = data.results ?? [];
                    for (const result of data.results ?? []) {
                        if (result.promptOptimized === prompt) {
                            result.previewResults = { ...result.previewResults, after: response, type: previewType };
                            break;
                        }
                    }
                }

                transaction.update(record._ref!, patch);
            });

            return response;
        };

        if (outputStream) {
            run().catch((err) => {
                outputStream!.push(JSON.stringify({ error: marshalErrorLike(err) }));
                outputStream!.end();
            });

            return outputStream;
        } else {
            return run();
        }
    }

    @CloudHTTPv2({
        runtime: {
            memory: '512MiB',
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
            timeoutSeconds: 540,
        },
        returnType: [String, Object],
    })
    async po_runTemplate(
        fbAuth: AuthDTO,
        @Param('prompt', { required: true }) prompt: string,
        @Param('targetModel', { required: true }) targetModel: PromptRequest['targetModel'],
        @Param('targetLanguage', { default: 'en' }) targetLanguage: PromptRequest['targetLanguage'],
        @Param('previewSettings', { default: {} }) previewSettings: PromptRequest['previewSettings'],
        @Param('previewVariables', { default: {} }) previewVariables: PromptRequest['previewVariables'],
        @Param('stream', { required: true, default: false }) stream: boolean,
    ) {
        let outputStream: OutputServerEventStream | undefined;
        if (stream) {
            outputStream = new OutputServerEventStream();
        }

        const run = async () => {
            const uid = await fbAuth.assertUID();

            const creditRecord = await getOrInitializeCredits(uid);
            const isSubscribedUser = (creditRecord.memberLevel || 0) > 0;

            const remainingCredits = creditRecord.remaining || 0;
            const cost = estimatedCredit({ targetModel, features: ['template_run'] }, isSubscribedUser);

            if (remainingCredits < cost) {
                throw new InsufficientCreditsError(
                    `You only have ${remainingCredits} credits left but this request takes ${cost} credits.
                Please purchase more credits in the Billing page.`,
                );
            }

            let finalPrompt = prompt;
            if (hasSubstitute(prompt) && previewVariables) {
                finalPrompt = replaceVariables(finalPrompt, previewVariables);
            }

            const response = await generatePreview(
                finalPrompt,
                targetModel,
                previewSettings,
                true,
                outputStream,
                targetLanguage,
            );

            await this.creditsControl.decreaseCreditsFor(uid, cost, 'TEMPLATE_RUN');

            return response;
        };

        if (outputStream) {
            run().catch((err) => {
                outputStream!.push(JSON.stringify({ error: marshalErrorLike(err) }));
                outputStream!.end();
            });

            return outputStream;
        } else {
            return run();
        }
    }
}
