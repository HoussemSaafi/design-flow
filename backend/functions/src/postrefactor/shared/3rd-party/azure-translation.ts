import { HTTPService } from 'civkit';
import _ from 'lodash';

const AZURE_TRANSLATION_SUPPORTED_LANGUAGES = [
    "af", "am", "ar", "as", "az", "ba", "bg", "bn", "bo", "bs", "ca", "cs", "cy", "da", "de",
    "dsb", "dv", "el", "en", "es", "et", "eu", "fa", "fi", "fil", "fj", "fo", "fr", "fr-CA",
    "ga", "gl", "gom", "gu", "ha", "he", "hi", "hr", "hsb", "ht", "hu", "hy", "id", "ig", "ikt",
    "is", "it", "iu", "iu-Latn", "ja", "ka", "kk", "km", "kmr", "kn", "ko", "ku", "ky", "ln", "lo",
    "lt", "lug", "lv", "lzh", "mai", "mg", "mi", "mk", "ml", "mn-Cyrl", "mn-Mong", "mr", "ms", "mt",
    "mww", "my", "nb", "ne", "nl", "nso", "nya", "or", "otq", "pa", "pl", "prs", "ps", "pt", "pt-PT",
    "ro", "ru", "run", "rw", "sd", "si", "sk", "sl", "sm", "sn", "so", "sq", "sr-Cyrl", "sr-Latn",
    "st", "sv", "sw", "ta", "te", "th", "ti", "tk", "tlh-Latn", "tlh-Piqd", "tn", "to", "tr", "tt",
    "ty", "ug", "uk", "ur", "uz", "vi", "xh", "yo", "yua", "yue", "zh-Hans", "zh-Hant", "zu"
] as const;

const AZURE_LANGUAGE_CODE_DIALECT_MAP = {
    'zh-CN': 'zh-Hans',
    'zh-TW': 'zh-Hant',
    'mn': 'mn-Cyrl',
} as const;

const AZURE_LANGUAGE_CODE_DIALECT_MAP_REVERSED = _.invert(AZURE_LANGUAGE_CODE_DIALECT_MAP);

export type AZURE_SUPPORTED_LANGUAGE_CODES =
    | typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number]
    | keyof typeof AZURE_LANGUAGE_CODE_DIALECT_MAP;

export class AzureTranslationHTTP extends HTTPService {
    name = 'AzureTranslation';

    constructor(
        public apiKey: string,
        public baseUri: string = 'https://api.cognitive.microsofttranslator.com',
        public region: string = 'eastus'
    ) {
        super(baseUri);

        this.baseHeaders['Ocp-Apim-Subscription-Key'] = `${this.apiKey}`;
        this.baseHeaders['Ocp-Apim-Subscription-Region'] = `${this.region}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }

    patchLanguageCode(code: AZURE_SUPPORTED_LANGUAGE_CODES) {
        return ((AZURE_LANGUAGE_CODE_DIALECT_MAP as any)[code] || code) as typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number];
    }

    async callTranslate(text: string[], to: AZURE_SUPPORTED_LANGUAGE_CODES[], from?: AZURE_SUPPORTED_LANGUAGE_CODES, opts?: typeof this['baseOptions']) {

        const q: any = {
            'api-version': '3.0',
            to: to.map((x) => this.patchLanguageCode(x)),
        };
        if (from) {
            q.from = this.patchLanguageCode(from);
        }

        const r = await this.postJsonWithSearchParams<Array<{
            detectedLanguage?: { language: typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number], score: number };
            translations?: Array<{ text: string; to: typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number] }>;
        }>>(
            `/translate`,
            q,
            text.map((x) => ({ Text: x })),
            opts
        );

        for (const x of r.data) {
            if (!x.translations) {
                continue;
            }
            for (const y of x.translations) {
                if (!to.includes(y.to)) {
                    Reflect.set(y, 'to', AZURE_LANGUAGE_CODE_DIALECT_MAP_REVERSED[y.to] || y.to)
                }
            }
        }

        return r.data;
    }

    async translate(text: string, to: AZURE_SUPPORTED_LANGUAGE_CODES, from?: AZURE_SUPPORTED_LANGUAGE_CODES, opts?: typeof this['baseOptions']) {
        const r = await this.callTranslate([text], [to], from, opts);

        const translated = _.get(r, '[0].translations[0].text');

        return translated || '';
    }

    async translateMulti(text: string[], to: AZURE_SUPPORTED_LANGUAGE_CODES, from?: AZURE_SUPPORTED_LANGUAGE_CODES, opts?: typeof this['baseOptions']) {
        const r = await this.callTranslate(text, [to], from, opts);

        const translated = _.map(r, 'translations[0].text').map((x) => x || '');

        return translated as string[];
    }

    async translateToMulti(text: string, to: AZURE_SUPPORTED_LANGUAGE_CODES[], from?: AZURE_SUPPORTED_LANGUAGE_CODES, opts?: typeof this['baseOptions']) {
        const r = await this.callTranslate([text], to, from, opts);

        const translated = _.keyBy(_.get(r, '[0].translations'), 'to');

        return to.map((x, i) => _.get(translated, [x, 'text']) || _.get(r, [0, 'translations', i, 'text']) || text) as string[];
    }

    async translateMultiToMulti(text: string[], to: AZURE_SUPPORTED_LANGUAGE_CODES[], from?: AZURE_SUPPORTED_LANGUAGE_CODES, opts?: typeof this['baseOptions']) {
        const r = await this.callTranslate(text, to, from, opts);

        return r.map((x, i) => {
            const translated = _.keyBy(x.translations, 'to');

            return to.map((y, j) => _.get(translated, [y, 'text']) || _.get(x, ['translations', j, 'text']) || text[i]);
        });
    }


    async callLanguageDetection(text: string[]) {

        const q: any = {
            'api-version': '2022-05-01',
        };

        const r = await this.postJsonWithSearchParams<Array<{
            detectedLanguage?: { language: typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number], score: number };
            translations?: Array<{ text: string; to: typeof AZURE_TRANSLATION_SUPPORTED_LANGUAGES[number] }>;
        }>>(
            `/language/:analyze-text`,
            q,
            {
                kind: 'LanguageDetection',
                parameters: {
                    modelVersion: 'latest'
                },
                analysisInput: {
                    documents: text.map((x, i) => ({ id: `${i + 1}`, text: x }))
                }
            }
        );

        return r.data;
    }

    async detectLanguage(text: string) {
        const r = await this.callLanguageDetection([text]);

        return _.get(r, 'results.documents[0].detectedLanguage.iso6391Name');
    }
}
