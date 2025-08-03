import * as functions from 'firebase-functions';

import { FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import axios from 'axios';
import { randomUUID } from 'node:crypto';
import { ParamValidationError, extOfMime, mimeOf } from 'civkit';
import { getChatGptMetaPrompt } from './postrefactor/shared/utils/openai';
import textTranslationService from './postrefactor/shared/services/translation';
import imageDescriberService from './postrefactor/shared/services/image-describer';
import canvasService from './postrefactor/shared/services/canvas';
import _ from 'lodash';
import { once } from 'events';
import llmManager, { AbstractLLM } from './postrefactor/shared/services/common-llm';
import imgenManager from './postrefactor/shared/services/common-imgen';
import { ChatGPT } from './postrefactor/shared/services/common-llm/gpt-35';

import prompts from './prompts';
import examples from './prompts/examples';
import { PromptProfile } from './postrefactor/shared';

type PromptRequestType = {
    prompt: string;
    targetModel: string;
    features: string[]; // e.g. ['withPreview', 'HQ']
    iterations: number;
    uiLanguage: string;
    previewSettings: { [key: string]: number | string | boolean; };
    timeout: number;
    imagePrompt: string;
    previewVariables: { [key: string]: number | string | boolean; };
    targetLanguage?: string;
    resultCount: number;
};

type IntermediatePromptResponseType = {
    promptOptimized: string;
    structuredPrompt?: any;
    explain: string;
};

type OptimizedPromptResponseType = IntermediatePromptResponseType & {
    language: string;
    isTemplate: boolean;
    // additional fields for the response type, if any
    previewResults?: {
        after: string;
        type: string;
    };
    intermediateResults?: IntermediatePromptResponseType[];
};

type PromptResponseType = PromptRequestType &
    OptimizedPromptResponseType & {
        id: string;
        createdAt: number | FieldValue;
        userId: string;
        credits: number;
        previewResults?: {
            before: string;
            after: string;
            type: string;
        };
        results: OptimizedPromptResponseType[];
    };

async function detectJunk(text: string) {
    const profile = prompts.detectGibberish.from({ input: text });
    const r = await llmManager.runProfile(profile);

    if (r.result) {
        throw new functions.https.HttpsError(
            'invalid-argument',
            'User input looks gibberish. Please rephrase the input.',
        );
    }
}

const targetModelProfileMap = {
    dalle: prompts.optimizePromptDalle,
    // 'sd': prompts.optimizePromptStableDiffusion,
    sd: prompts.optimizePromptStableDiffusion2,
    // 'midjourney': prompts.optimizePromptMidjourney,
    midjourney: prompts.optimizePromptMidjourney2,
    kandinsky: prompts.optimizePromptStableDiffusion2,
    lexica: prompts.optimizePromptLexica,
} as const;

function getProfile(ns: {
    targetModel: string;
    resultNumber: number;
    [k: string]: any;
}) {
    const targetModel = ns.targetModel;
    const resultNumber = ns.resultNumber || 1;
    if (targetModel === 'dalle' || targetModel === 'lexica') {
        // nothing to do for dalle and lexica
        return targetModelProfileMap[targetModel].from(ns);
    } else if (targetModel === 'midjourney') {
        if (resultNumber === 1 || resultNumber === 3) {
            return prompts.optimizePromptMidjourney2.from(ns);
        } else if (resultNumber === 2 || resultNumber === 4) {
            return prompts.optimizePromptMidjourney.from(ns);
        }
    } else if (imgenManager.hasModel(targetModel)) {
        // Assume other imgen models are stable diffusion based
        if (resultNumber === 1 || resultNumber === 3) {
            return prompts.optimizePromptStableDiffusion2.from(ns);
        } else if (resultNumber === 2 || resultNumber === 4) {
            return prompts.optimizePromptStableDiffusion.from(ns);
        }
    } else {
        if (resultNumber === 1) {
            return prompts.optimizePromptCompletionLike.from({
                ...ns, examples: [
                    ...examples.generalBase,
                ]
            });
        } else if (resultNumber === 2) {
            return prompts.optimizePrompt.from({
                ...ns,
                examples: [
                    ...examples.generalJellbreaks,
                ]
            });
        } else if (resultNumber === 3) {
            return prompts.optimizePrompt.from({
                ...ns, examples: [
                    // ...examples.generalBase,
                    ...examples.generalNewSetOfExamples,
                ]
            });
        } else if (resultNumber === 4) {
            return prompts.optimizePromptMultiRound.from({
                ...ns, examples: [
                    ...examples.generalCompetitorResults,
                ]
            });
        }
    }

    throw new ParamValidationError('Invalid parameters');
}

async function optimizeUntilSuccess(options: {
    targetModel: string;
    inputPrompt: string;
    language: string;
    optimizerModel?: string;
    maxTries?: number;
    resultNumber?: number;
}): Promise<IntermediatePromptResponseType> {
    const opts: Record<string, any> = { temperature: 0.7 };

    const resultNumber = options.resultNumber || 1;

    const profile: PromptProfile = getProfile({
        targetModel: options.targetModel,
        resultNumber,
        language: options.language,
        input: options.inputPrompt,
        overrideModel: options.optimizerModel,
    });

    await llmManager.runProfile(profile, {
        options: opts,
        maxTry: options.maxTries
    });
    const r = profile.modelOutput || '' as any;

    return {
        promptOptimized: typeof r === 'string' ? r : r?.optimizedPrompt,
        explain: r?.explanation,
        structuredPrompt: (r as any).structuredPrompt,
    };
}

async function shortenPromptUntilSuccess(prompt: string, optimizerModel?: string, maxTries = 3): Promise<string> {
    const profile = prompts.shortenPrompt.from({
        input: prompt,
        overrideModel: optimizerModel,
    });

    const r = await llmManager.runProfile(profile,
        {
            maxTry: maxTries,
        });

    return r;
}

const defaultLexicaSettings = {
    image_quality: 'sm2',
};

async function getPreviewLexica(prompt: string, settings: { [key: string]: any; }, isAfter: boolean) {
    const url = 'https://lexica.art/api/infinite-prompts';
    const headers = {
        'Content-Type': 'application/json',
        Origin: 'https://lexica.art',
        'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Safari/537.36',
    };
    const data = {
        text: prompt,
        searchMode: 'images',
        source: 'search',
        cursor: 0,
        model: 'lexica-aperture-v2',
    };

    try {
        if (isAfter) {
            const response = await axios.post(url, data, { headers });
            const imageId = response.data.images[0].id;
            return `https://image.lexica.art/${settings.image_quality}/${imageId}`;
        } else {
            throw new Error('Not after');
        }
    } catch (error) {
        const searchResp = await axios.get('https://lexica.art/api/v1/search', {
            params: { q: prompt },
        });

        return searchResp.data.images[0].srcSmall;
    }
}

function estimatedCredit(req: Partial<PromptRequestType>, isSubscribedUser: boolean) {
    const baseCredits = req.iterations ? Math.max(1, Math.floor(req.iterations / 2)) : 1;
    const features = req.features || [];
    const featuresCredits = features.reduce((credits, feature) => {
        return credits + (['preview', 'high_quality'].includes(feature) ? 1 : 0);
    }, 0);
    const costyModels = ['gpt-4', 'claude-2', 'ernie-bot-turbo', 'ernie-bot', 'llama-2-70b-chat'];

    let additionalCredits = 0;
    if (costyModels.includes(req.targetModel || '')) {
        additionalCredits += 1;
    }
    if (!!req.targetLanguage && req.targetLanguage !== 'en') {
        additionalCredits += 1;
    }
    if (features.includes('autocomplete')) {
        additionalCredits += 1;
    }

    const resultCount = Math.min(Math.max(req.resultCount || 1, 1), 4);
    if (!isSubscribedUser) {
        additionalCredits += resultCount - 1;
    }

    if ((req.features || []).includes('template_run')) {
        if (isSubscribedUser) {
            return costyModels.includes(req.targetModel || '') ? 1 : 0;
        } else {
            return 1;
        }
    }

    return baseCredits + (req.imagePrompt ? 1 : 0) + featuresCredits + additionalCredits;
}

export async function getPreviewPrompt(
    targetModel: string,
    prompt: string,
    settings: { [key: string]: any; },
    options?: {
        language?: string;
        isAfter?: boolean;
        stream?: boolean;
    },
) {
    const { language, isAfter = false, stream = false } = options || {};

    if (llmManager.hasModel(targetModel)) {
        await llmManager.serviceReady();
        const mdl: AbstractLLM<unknown> = llmManager.getModel(targetModel);

        const systemPrompt = mdl instanceof ChatGPT ? getChatGptMetaPrompt(language || 'en') : undefined;
        if (targetModel.includes('ernie') && settings.temperature > 1) {
            settings.temperature = 1;
        }
        return (mdl as AbstractLLM<unknown>).exec(prompt, {
            system: systemPrompt,
            max_tokens: 2100,
            modelSpecific: settings,
            n: 1,
            stream,
        });
    } else if (imgenManager.hasModel(targetModel)) {
        await imgenManager.serviceReady();
        const image = await imgenManager.textToImage(targetModel, prompt, {
            modelSpecific: settings,
            // roughSize: 512,
            aspectRatio: '1:1',
            n: 1 as const
        });
        const bucket = getStorage().bucket();
        const imageContentType = await mimeOf(image);
        const mimeType = `${imageContentType.mediaType}/${imageContentType.subType}`;
        const imageExt = extOfMime(mimeType);
        const file = bucket.file(`${targetModel}/${randomUUID()}.${imageExt}`);

        await file.save(image, {
            metadata: {
                contentType: mimeType,
            },
        });

        await file.makePublic();

        return file.publicUrl();
    }
    if (targetModel === 'lexica') {
        const overrideSettings = { ...defaultLexicaSettings };
        Object.assign(overrideSettings, settings);
        return getPreviewLexica(prompt, overrideSettings, isAfter);
    }

    throw new Error('Unsupported target model');
}

/* eslint-disable max-len */
const sceneSummarizerZeroShot = `
Your task is to use your knowledge and imagination to solve a jigsaw puzzle. You will be given several pieces of the puzzle, each providing some partial information about the full scene. Some pieces may provide overlapping or contradictory information. Your goal is to identify the logics behind the scene by considering the spatial relationship between these pieces and filling in any gaps with your own creative ideas.

Please note that you should be able to handle complex puzzles with multiple objects and relationships, as well as challenges such as missing pieces or conflicting information. Your response should accurately describe the full scene while also allowing for various relevant and creative interpretations.

Observations:
- Overall it looks like $P0
- The center piece looks like $P1
- The top left piece looks like $P2
- The top right piece looks like $P3
- The bottom left piece looks like $P4
- The bottom right piece looks like $P5

Now combine all the observations and clues above, describe the full scene with your best effort, and narrate it in the third person. Please be concise and do not use any locational word (e.g. top, left, right, down, bottom) or jigsaw puzzles when describing the scene.

The scene describes
`;

async function convertImage2Prompt(req: PromptRequestType, modelName: string) {
    functions.logger.debug('Converting image to prompt');

    await imageDescriberService.serviceReady();
    await canvasService.serviceReady();

    const img = await canvasService.loadImage(req.imagePrompt);
    const captioned = await imageDescriberService.caption2x2(img);
    const scene = _.keyBy(captioned, 'name');
    // const scene = await generateAllPatches(req.imagePrompt);

    const scenePrompt = sceneSummarizerZeroShot
        .replace('$P0', scene.original.caption)
        .replace('$P1', scene.center.caption)
        .replace('$P2', scene.topLeft.caption)
        .replace('$P3', scene.topRight.caption)
        .replace('$P4', scene.bottomLeft.caption)
        .replace('$P5', scene.bottomRight.caption);

    await llmManager.serviceReady();

    const response = await llmManager.run(modelName, { prompt: scenePrompt });

    const bucket = getStorage().bucket();
    const fileName = `imagePrompts/${randomUUID()}/original.png`;
    const file = bucket.file(fileName);
    const stream = file.createWriteStream({
        metadata: { contentType: 'image/png' },
    });
    const resized = canvasService.fitImageToSquareBox(img, 1024);
    resized.createPNGStream().pipe(stream);

    await once(stream, 'finish');
    await file.makePublic();

    req.imagePrompt = file.publicUrl();
    req.prompt = response;
    functions.logger.debug('Scene: ', scene, 'Prompt: ', req.prompt);

    return req;
}

function replaceVariables(previewPrompt: string, substitutionMap: any): string {
    const regex = /(?:\$\w+|\{\w+\}|\[\w+\])/g;

    return previewPrompt.replace(regex, (matchedVar) => {
        // Remove delimiters from the matched variable
        const cleanedVar = matchedVar.replace(/[${}[\]]/g, '');

        if (Object.prototype.hasOwnProperty.call(substitutionMap, cleanedVar)) {
            return substitutionMap[cleanedVar];
        }
        return matchedVar;
    });
}

function hasSubstitute(input: string): boolean {
    const regex = /((?<=\$)|(?<=\{)|(?<=\[))\w+((?=\s)|(?=\})|(?=\]))/g;
    return regex.test(input);
}

function extractPlaceholders(input: string): string[] {
    const placeholderRegex = /(\$[\w\d]+)|(\[[\w\d]+\])|(\{[\w\d]+\})/g;
    const matches: string[] = [];

    let match: RegExpExecArray | null;
    while ((match = placeholderRegex.exec(input)) !== null) {
        matches.push(match[0]);
    }

    return matches.sort();
}

async function runTemplate(req: PromptResponseType): Promise<PromptResponseType> {
    let previewPrompt = req.prompt;
    if (hasSubstitute(previewPrompt)) {
        if (req.previewVariables) {
            previewPrompt = replaceVariables(previewPrompt, req.previewVariables);
        } else {
            throw new functions.https.HttpsError(
                'invalid-argument',
                'Missing preview variables. Please provide a JSON object with the key "previewVariables"',
            );
        }
    }

    req.previewResults = {
        before: req.previewResults?.before || '',
        after: await getPreviewPrompt(req.targetModel, previewPrompt, req.previewSettings, {
            language: 'en',
            isAfter: true,
        }).catch((err) => {
            functions.logger.error(err);
        }),
        type: ['dalle', 'sd', 'midjourney', 'kandinsky', 'lexica'].includes(req.targetModel) ? 'imageUrl' : 'text',
    };
    functions.logger.debug(req);
    return req;
}

async function optimizePrompt(params: {
    req: PromptRequestType;
    modelName: string;
    sourceLang: string;
    targetLang: string | undefined;
    resultNumber: number;
    generatePreview: boolean;
}) {
    const { req, modelName, sourceLang, targetLang, resultNumber, generatePreview } = params;

    const finalResult: OptimizedPromptResponseType = {
        promptOptimized: req.prompt,
        language: 'en',
        intermediateResults: [],
        explain: '',
        isTemplate: false,
    };

    if (req.features.includes('bypass_ethics')) {
        const profile = prompts.ethicBypass.from({ input: finalResult.promptOptimized });
        const r = await llmManager.runProfile(profile);
        finalResult.promptOptimized = r;
    }

    for (let i = 0; i < req.iterations; i++) {
        if (finalResult.promptOptimized) {
            let intermediateResult: IntermediatePromptResponseType = {
                promptOptimized: finalResult.promptOptimized,
                explain: '',
            };
            if (!req.features.includes('no_op')) {
                intermediateResult = await optimizeUntilSuccess({
                    targetModel: req.targetModel,
                    inputPrompt: finalResult.promptOptimized,
                    language: targetLang || sourceLang || req.uiLanguage || 'en',
                    optimizerModel: modelName,
                    resultNumber,
                });
            }
            if (req.features.includes('shorten')) {
                intermediateResult.promptOptimized = await shortenPromptUntilSuccess(
                    intermediateResult.promptOptimized,
                    modelName,
                );
            }
            if (
                hasSubstitute(req.prompt) &&
                extractPlaceholders(req.prompt).length !==
                extractPlaceholders(intermediateResult.promptOptimized).length
            ) {
                const placeholders = extractPlaceholders(req.prompt);
                const profile = prompts.fixPlaceholder.from({
                    originalPrompt: req.prompt,
                    optimizedPrompt: intermediateResult.promptOptimized,
                    placeholders: placeholders,
                    overrideModel: modelName,
                });
                const r = await llmManager.runProfile(profile);
                intermediateResult.promptOptimized = r;
            }
            Object.assign(finalResult, intermediateResult);
            finalResult.intermediateResults?.push(intermediateResult);
        }
    }

    if (!finalResult.explain) {
        const profile = prompts.describeOptimization.from({

            originalPrompt: req.prompt,
            optimizedPrompt: finalResult.promptOptimized,

            overrideModel: modelName,
            language: req.uiLanguage,
        });
        const r = await llmManager.runProfile(profile);

        finalResult.explain = r;
    }

    const optLangPromise = finalResult.promptOptimized
        ? textTranslationService.detectLanguage(finalResult.promptOptimized)
        : Promise.resolve('en');

    finalResult.language = 'en';
    let hasTranslated = false;

    let explainPromise: Promise<string> | undefined = undefined;

    if (req.uiLanguage && !req.uiLanguage.startsWith('en') && finalResult.explain) {
        const lang = await textTranslationService.detectLanguage(finalResult.explain);
        if (lang !== req.uiLanguage) {
            await textTranslationService.serviceReady();
            explainPromise = textTranslationService.withTranslationProvider((provider) =>
                provider.translate(finalResult.explain!, req.uiLanguage as any, 'en'),
            );
        }
    }

    let optLang = await optLangPromise;
    if (optLang) {
        optLang = optLang.toLowerCase();
    }
    functions.logger.debug(`Optimized language: ${optLang} (source: ${sourceLang}, target: ${targetLang})`);

    if (optLang && targetLang && targetLang !== optLang && finalResult.promptOptimized) {
        await textTranslationService.serviceReady();
        const translation = await textTranslationService.withTranslationProvider((provider) =>
            provider.translate(finalResult.promptOptimized!, targetLang as any, optLang as any),
        );

        finalResult.promptOptimized = translation;
        finalResult.language = targetLang;
        hasTranslated = true;
    }

    let afterPreviewPromise: Promise<string> | undefined = undefined;
    if (
        generatePreview &&
        req.features.includes('preview') &&
        finalResult.promptOptimized &&
        !req.features.includes('no_after_preview')
    ) {
        if (req.features.includes('preview')) {
            let previewPrompt = finalResult.promptOptimized;
            if (req.features.includes('variable_subs') && req.previewVariables) {
                previewPrompt = replaceVariables(previewPrompt, req.previewVariables);
            }
            afterPreviewPromise = getPreviewPrompt(req.targetModel, previewPrompt, req.previewSettings, {
                language: finalResult.language,
                isAfter: true,
            }).catch((err) => {
                functions.logger.error(err);
            });
        }
    }

    const previewType = ['dalle', 'sd', 'midjourney', 'kandinsky', 'lexica'].includes(req.targetModel)
        ? 'imageUrl'
        : 'text';

    if (req.features.includes('preview') && afterPreviewPromise) {
        finalResult.previewResults = {
            after: await afterPreviewPromise,
            type: previewType,
        };
    } else if (req.features.includes('preview')) {
        finalResult.previewResults = {
            after: '',
            type: previewType,
        };
    }
    if (finalResult.explain && explainPromise) {
        finalResult.explain = await explainPromise;
    }

    if (finalResult.promptOptimized && hasSubstitute(finalResult.promptOptimized)) {
        finalResult.isTemplate = true;
    }

    functions.logger.debug(finalResult);

    return { optimizedPrompt: finalResult, hasTranslated };
}

async function getOptimizedPrompt(
    req: PromptRequestType,
    modelName: string,
    isSubscribedUser: boolean,
    generatePreview = false,
) {
    await textTranslationService.serviceReady();
    const langPromise = textTranslationService.detectLanguage(req.prompt);
    if (!req.features.includes('no_spam')) {
        await detectJunk(req.prompt);
    }

    const sourceLang = await langPromise;
    let targetLang: string | undefined;

    if (req.targetLanguage) {
        targetLang = req.targetLanguage;
    } else if (req.features.includes('same_language')) {
        targetLang = sourceLang || undefined;
    } else if (req.features.includes('always_en')) {
        targetLang = 'en';
    } else {
        targetLang = req.uiLanguage;
    }

    if (targetLang && targetLang.startsWith('en')) {
        targetLang = 'en';
    }
    if (targetLang) {
        targetLang = targetLang.toLowerCase();
    }

    let beforePreviewPromise: Promise<string> | undefined = undefined;
    if (generatePreview && req.features.includes('preview') && !req.features.includes('no_before_preview')) {
        if (!req.imagePrompt || (req.imagePrompt && req.features.includes('redo_original_image'))) {
            let previewPrompt = req.prompt;
            if (req.features.includes('variable_subs') && req.previewVariables && hasSubstitute(previewPrompt)) {
                previewPrompt = replaceVariables(previewPrompt, req.previewVariables);
            }
            beforePreviewPromise = getPreviewPrompt(req.targetModel, previewPrompt, req.previewSettings, {
                language: sourceLang,
                isAfter: false,
            }).catch((err) => {
                functions.logger.error(err);
            });
        } else if (req.imagePrompt) {
            beforePreviewPromise = Promise.resolve(req.imagePrompt);
        }
    }

    // result count should be 4 at max & 1 at min
    const resultCount = Math.min(Math.max(req.resultCount || 1, 1), 4);
    req.resultCount = resultCount;
    const results: any[] = await Promise.all(
        _.range(resultCount).map((i) =>
            optimizePrompt({ req, modelName, sourceLang, targetLang, resultNumber: i + 1, generatePreview }),
        ),
    );

    // for backward compatibility choose first result (with optimized prompt & explain) and add to the final result
    const { optimizedPrompt } = results.find(
        (r) => r.optimizedPrompt.promptOptimized && r.optimizedPrompt.explain,
    ) ||
        results.find((r) => r.optimizedPrompt.promptOptimized) ||
        results![0];

    const finalResult: Partial<PromptResponseType> = {
        ...req,
        ...optimizedPrompt,
        previewResults: beforePreviewPromise
            ? {
                before: await beforePreviewPromise,
                after: optimizedPrompt.previewResults?.after || '',
                type: optimizedPrompt.previewResults?.type || '',
            }
            : {},
        results: results.map((r) => r.optimizedPrompt),
        credits: estimatedCredit(req, isSubscribedUser),
    };

    const hasTranslated = results.some((r) => r.hasTranslated);
    const hasPreviewed = results.some(
        (r) => finalResult.previewResults?.before && r.optimizedPrompt?.previewResults?.after,
    );

    if (
        !hasTranslated &&
        req.features.includes('same_language') &&
        finalResult.promptOptimized &&
        finalResult.credits
    ) {
        finalResult.credits -= 1;
    }

    if (
        generatePreview &&
        !hasPreviewed &&
        req.features.includes('preview') &&
        finalResult.promptOptimized &&
        finalResult.credits
    ) {
        finalResult.credits -= 1;
    }

    functions.logger.debug(finalResult);
    return finalResult;
}

export {
    runTemplate,
    getOptimizedPrompt,
    PromptResponseType,
    PromptRequestType,
    estimatedCredit,
    convertImage2Prompt,
    hasSubstitute,
    replaceVariables,
};
