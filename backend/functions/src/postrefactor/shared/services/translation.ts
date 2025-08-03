import { AsyncService, delay, marshalErrorLike } from 'civkit';
import { AzureTranslationHTTP, AZURE_SUPPORTED_LANGUAGE_CODES } from '../3rd-party/azure-translation';
import { GoogleTranslationClient, GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES } from '../3rd-party/google-translation';
import { Logger } from '../services/logger';
import { SecretExposer } from '../services/secrets';
import { singleton, container } from 'tsyringe';
import _ from 'lodash';

import langdetect from 'langdetect';
import { looksLikeEnglishAndMayContainEmoji } from '../utils';

export type SUPPORTED_LANGUAGE_CODES =
    & AZURE_SUPPORTED_LANGUAGE_CODES
    & GOOGLE_TRANSLATION_SUPPORTED_LANGUAGE_CODES;

export interface TextTranslationFunc {
    (text: string, toLang: SUPPORTED_LANGUAGE_CODES, from?: SUPPORTED_LANGUAGE_CODES): Promise<string>;
}
export interface TextToMultiTranslationFunc {
    (text: string, toLang: SUPPORTED_LANGUAGE_CODES[], fromLang?: SUPPORTED_LANGUAGE_CODES): Promise<string[]>;
}
export interface MultiTextTranslationFunc {
    (text: string[], toLang: SUPPORTED_LANGUAGE_CODES, fromLang?: SUPPORTED_LANGUAGE_CODES): Promise<string[]>;
}
export interface MultiTextToMultiTranslationFunc {
    (text: string[], toLang: SUPPORTED_LANGUAGE_CODES[], fromLang?: SUPPORTED_LANGUAGE_CODES): Promise<string[][]>;
}
export interface LanguageDetectionFunc {
    (text: string): Promise<string | undefined>;
}

export interface TextTranslator {
    name: string;
    translate: TextTranslationFunc;
    detectLanguage: LanguageDetectionFunc;
    translateToMulti?: TextToMultiTranslationFunc;
    translateMulti?: MultiTextTranslationFunc;
    translateMultiToMulti?: MultiTextToMultiTranslationFunc;
}

export interface TextTranslationBizFunc {
    (translator: TextTranslator): Promise<unknown>
}

@singleton()
export class TextTranslationService extends AsyncService {
    azureTranslationProviders: AzureTranslationHTTP[] = [];
    googleTranslationProviders: GoogleTranslationClient[] = [];

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.azureTranslationProviders.length = 0;
        this.googleTranslationProviders.length = 0;

        this.azureTranslationProviders.push(
            new AzureTranslationHTTP(this.secretExposer.AZURE_TRANSLATOR_API_KEY)
        );
        this.googleTranslationProviders.push(
            new GoogleTranslationClient()
        );

        this.emit('ready');
    }


    *iterTranslationProviders(): Generator<TextTranslator, TextTranslator> {
        if (!this.azureTranslationProviders.length && !this.googleTranslationProviders.length) {
            throw new Error('No translation providers available.');
        }
        while (true) {
            for (const provider of this.azureTranslationProviders) {
                yield provider;
            }
            for (const provider of this.googleTranslationProviders) {
                yield provider;
            }
        }
    }

    async withTranslationProvider<
        P extends TextTranslationBizFunc = TextTranslationBizFunc
    >(
        func: P,
        runOptions?: {
            maxTry?: number;
            delayFactor?: number;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const provider of this.iterTranslationProviders()) {
            try {
                this.logger.debug(`Calling ${func.name || 'anonymous'} with translator ${provider.name}`);
                const t0 = Date.now();
                const r = await func(provider) as Awaited<ReturnType<P>>;
                this.logger.debug(`Call succeeded. ${func.name || 'anonymous'} with ${provider.name} in ${Date.now() - t0}ms.`);

                return r;
            } catch (e: any) {
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${provider.name}. No tries left.`, { error: marshalErrorLike(e) });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${provider.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e) });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }

    async detectLanguage(input: string) {
        const text = input.trim();
        this.logger.debug(`Detecting language for: (${text.length} characters)`);
        if (!text) {
            this.logger.debug(`Empty text, assuming default language: en`);

            return 'en';
        }

        if (text.length >= 24 || !looksLikeEnglishAndMayContainEmoji(text)) {
            try {
                const localResult = langdetect.detect(text)[0];
                if (localResult.prob > 0.9) {
                    this.logger.debug(`Accepting local langdetect result: ${localResult.lang}`);

                    return localResult.lang;
                }
            } catch (err: any) {
                this.logger.warn(`Failed to detect language locally.`, { error: marshalErrorLike(err) });
            }
        }

        this.logger.debug('Resorting to remote detection');
        // const r = await this.withTranslationProvider((provider) => provider.detectLanguage(text));
        const r = await this.googleTranslationProviders[0].detectLanguage(text);

        if (r) {
            this.logger.debug(`Accepting cloud detection result: ${r}`);
        } else {
            this.logger.warn('Could not determine language, assuming default language: en');
        }

        if (['und', 'zxx', 'mis', 'mul'].includes(r || 'und')) {
            return 'en';
        }

        return r || 'en';
    }
}

const instance = container.resolve(TextTranslationService);
export default instance;
