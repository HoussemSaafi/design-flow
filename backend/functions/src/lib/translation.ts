import * as functions from 'firebase-functions';
import { TranslationServiceClient } from '@google-cloud/translate';
import * as langdetect from 'langdetect';

const translationClient = new TranslationServiceClient();

async function translateText(texts: string[], sourceLanguage: string, targetLanguage: string) {
    // Construct request
    const request = {
        parent: 'projects/prompt-ops/locations/global',
        contents: texts,
        mimeType: 'text/plain', // mime types: text/plain, text/html
        sourceLanguageCode: sourceLanguage,
        targetLanguageCode: targetLanguage,
    };

    // Run request
    functions.logger.debug('calling Google Cloud Translation API', request);
    const [response] = await translationClient.translateText(request);
    if (response.translations) {
        const translatedMapping: { [k: string]: string } = {};
        for (let i = 0; i < response.translations.length; i++) {
            translatedMapping[texts[i]] = <string>response.translations[i].translatedText;
        }
        return translatedMapping;
    } else {
        throw new functions.https.HttpsError('unavailable', 'translation API not available');
    }
}

async function detectLanguage(text: string) {
    if (text.trim().length === 0) {
        return null;
    }

    try {
        const lang = langdetect.detectOne(text);
        if (lang) {
            functions.logger.debug(`langdetect: detected language: ${lang}`, { text, lang });
            return lang;
        }
        functions.logger.debug('langdetect: no language detected', { text });
    } catch (error) {
        functions.logger.error('langdetect failed', error);
    }

    const request = {
        parent: 'projects/prompt-ops/locations/global',
        content: text,
    };

    functions.logger.debug('calling Google Cloud Translation API', request);
    const [response] = await translationClient.detectLanguage(request);
    if (response.languages) {
        return response.languages[0].languageCode;
    } else {
        throw new functions.https.HttpsError('unavailable', 'translation API not available');
    }
}

export { translateText, detectLanguage };
