import { AutoCastable, Combine, ParamValidationError, Prop } from 'civkit';
import { FirestoreRecord } from '../shared';

export enum SUPPORTED_FEATURES {
    PREVIEW = 'preview',
    NO_SPAM = 'no_spam',
    SHORTEN = 'shorten',
    BYPASS_ETHICS = 'bypass_ethics',
    SAME_LANGUAGE = 'same_language',
    ALWAYS_EN = 'always_en',
    HIGH_QUALITY = 'high_quality',
    REDO_ORIGINAL_IMAGE = 'redo_original_image',
    VARIABLE_SUBS = 'variable_subs',
    TEMPLATE_RUN = 'template_run',
}

export enum SUPPORTED_MODELS {
    CHATGPT = 'chatgpt',
    GPT_4 = 'gpt-4',
    STBL_LM = 'stablelm-tuned-alpha-7b',
    CLAUDE = 'claude',
    COHERE = 'cogenerate',
    GPT_3 = 'text-davinci-003',
    DALLE = 'dalle',
    STABLE_DIFFUSION = 'sd',
    MIDJOURNEY = 'midjourney',
    KANDINSKY = 'kandinsky',
    LEXICA = 'lexica',
}

export class PromptRequest extends FirestoreRecord {

    @Prop({
        required: true
    })
    prompt!: string;

    @Prop({
        required: true,
        type: [SUPPORTED_MODELS, String]
    })
    targetModel!: SUPPORTED_MODELS | string;

    @Prop({
        arrayOf: String,
        default: []
    })

    @Prop({
        arrayOf: [SUPPORTED_FEATURES, String],
        default: []
    })
    features!: (SUPPORTED_FEATURES | string)[];

    @Prop({
        default: 1
    })
    iterations!: number;

    @Prop({
        default: 'en'
    })
    uiLanguage!: string;

    @Prop({
        dictOf: [Number, Boolean, String],
        default: {}
    })
    previewSettings!: Record<string, number | string | boolean>;

    @Prop({
        default: 20000
    })
    timeout!: number;

    @Prop({
    })
    imagePrompt?: string;

    @Prop({
        dictOf: [Number, Boolean, String],
        default: {}
    })
    previewVariables!: Record<string, number | string | boolean>;

    @Prop({
        default: 'en'
    })
    targetLanguage!: string;

    @Prop({
        default: 1,
    })
    resultCount!: number;
}

export class PromptResult extends FirestoreRecord {
    @Prop()
    promptOptimized?: string;

    @Prop()
    structuredPrompt?: any;

    @Prop()
    explain?: string;
}

class PromptAfterPreviewResult extends AutoCastable {
    @Prop()
    after?: string;

    @Prop()
    type?: string;
}

export class PromptPreviewResult extends PromptAfterPreviewResult {
    @Prop()
    before?: string;
}

class OptimizedPromptResponseType extends PromptResult {
    @Prop()
    language?: string;

    @Prop()
    isTemplate?: boolean;

    @Prop()
    previewResults?: PromptAfterPreviewResult;

    @Prop({
        arrayOf: PromptResult,
    })
    intermediateResults?: PromptResult[];
}

export class PromptResponse extends OptimizedPromptResponseType {
    @Prop()
    override previewResults?: PromptPreviewResult;

    @Prop({
        required: true
    })
    id!: string;

    @Prop({
        required: true
    })
    createdAt!: Date;

    @Prop({
        required: true
    })
    userId!: string;

    @Prop()
    credits?: number;

    @Prop()
    results?: OptimizedPromptResponseType[];
}

export class OptimizedPrompt extends Combine(PromptRequest, PromptResponse) {
    getPreview(prompt: string, beforeOrAfter: 'before' | 'after') {
        if (beforeOrAfter === 'before') {
            return this.previewResults?.before;
        } else if (beforeOrAfter === 'after') {
            if (this.promptOptimized === prompt && this.previewResults?.after) {
                return this.previewResults?.after;
            }

            for (const result of this.results ?? []) {
                if (result.promptOptimized === prompt) {
                    return result.previewResults?.after;
                }
            }
        } else {
            throw new ParamValidationError('Invalid preview type');
        }

        return undefined;
    }
}
