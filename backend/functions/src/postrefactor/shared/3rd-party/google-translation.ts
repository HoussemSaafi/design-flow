import EventEmitter from 'events';
import _ from 'lodash';
import { getApp } from 'firebase-admin/app';

import { TranslationServiceClient } from '@google-cloud/translate';


const GOOGLE_TRANSLATION_SUPPORTED_LANGUAGES = [
    "af", "sq", "am", "ar", "hy", "as", "ay", "az", "bm", "eu", "be", "bn", "bho", "bs", "bg",
    "ca", "ceb", "zh-CN", "zh", "zh-TW", "co", "hr", "cs", "da", "dv", "doi", "nl", "en", "eo",
    "et", "ee", "fil", "fi", "fr", "fy", "gl", "ka", "de", "el", "gn", "gu", "ht", "ha", "haw",
    "he", "iw", "hi", "hmn", "hu", "is", "ig", "ilo", "id", "ga", "it", "ja", "jv", "jw", "kn",
    "kk", "km", "rw", "gom", "ko", "kri", "ku", "ckb", "ky", "lo", "la", "lv", "ln", "lt",
    "lg", "lb", "mk", "mai", "mg", "ms", "ml", "mt", "mi", "mr", "mni-Mtei", "lus", "mn",
    "my", "ne", "no", "ny", "or", "om", "ps", "fa", "pl", "pt", "pa", "qu", "ro", "ru", "sm",
    "sa", "gd", "nso", "sr", "st", "sn", "sd", "si", "sk", "sl", "so", "es", "su", "sw",
    "sv", "tl", "tg", "ta", "tt", "te", "th", "ti", "ts", "tr", "tk", "ak", "uk", "ur", "ug",
    "uz", "vi", "cy", "xh", "yi", "yo", "zu",
] as const;
export type GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES =
    | typeof GOOGLE_TRANSLATION_SUPPORTED_LANGUAGES[number];

export class GoogleTranslationClient extends EventEmitter {
    name = 'GoogleTranslation';

    client: TranslationServiceClient;
    public parent: string;

    constructor(
        public options?: ConstructorParameters<typeof TranslationServiceClient>[0],
    ) {
        super();
        const projectId = getApp().options.projectId;
        if (!projectId) {
            throw new Error('Could not find default projectId');
        }
        this.parent = `projects/${projectId}/locations/global`

        this.client = new TranslationServiceClient()
    }

    async callTranslate(text: string[], to: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES, from?: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES) {

        const q: any = {
            parent: this.parent,
            contents: text,
            mimeType: 'text/plain', // mime types: text/plain, text/html
            sourceLanguageCode: from,
            targetLanguageCode: to,
        };

        const [r] = await this.client.translateText(q);

        return r;
    }

    async translate(text: string, to: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES, from?: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES) {
        const r = await this.callTranslate([text], to, from);

        const translated = _.get(r, 'translations[0].translatedText') || '';

        return translated as string;
    }

    async translateMulti(text: string[], to: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES, from?: GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES) {
        const r = await this.callTranslate(text, to, from);

        const translated = _.map(r.translations || [], 'translatedText').map((x) => x || '');

        return translated as string[];
    }

    async callLanguageDetection(text: string) {
        const q: any = {
            parent: this.parent,
            content: text,
        };

        const [r] = await this.client.detectLanguage(q);

        return r;
    }

    async detectLanguage(input: string): Promise<string | undefined> {
        const r = await this.callLanguageDetection(input);

        const detected = _.get(r, 'languages[0].languageCode');

        return detected || undefined;
    }
}
