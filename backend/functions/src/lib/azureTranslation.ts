import * as functions from 'firebase-functions';
import axios from 'axios';

type ResponseType = {
    translations: {
        text: string;
        to: string;
    }[];
}[];

async function translateText(texts: string[], sourceLanguage: string, targetLanguage: string, apiKey: string) {
    const endpoint = 'https://api.cognitive.microsofttranslator.com/translate';
    const region = 'eastus';

    const params = {
        'api-version': '3.0',
        from: sourceLanguage,
        to: targetLanguage,
    };

    const headers = {
        'Ocp-Apim-Subscription-Key': apiKey,
        'Ocp-Apim-Subscription-Region': region,
        'Content-type': 'application/json',
    };

    const payload = texts.map((text) => ({ text }));

    functions.logger.debug(`Calling Azure Translation API: ${endpoint}`, { params, payload });
    const response = await axios.post(endpoint, payload, { params, headers });

    const translations: ResponseType = response.data;
    if (!translations || translations.length !== texts.length) {
        throw new functions.https.HttpsError('unavailable', 'translation API not available');
    }

    const translatedMapping: { [k: string]: string } = {};
    for (let i = 0; i < translations.length; i++) {
        translatedMapping[texts[i]] =
            translations[i].translations[0].text || '';
    }

    return translatedMapping;
}

export { translateText };
