import langMap, { defaultLanguage } from '../webapp/src/i18n';

import { TranslationServiceClient } from '@google-cloud/translate';
import * as fs from 'fs';
import * as path from 'path';
import { omit } from 'lodash';

// Get root dir of this project
const rootDir = __dirname.replace(/\/scripts$/, '');

const translationClient = new TranslationServiceClient();
const BATCH_SIZE = 50;

type LangList = keyof typeof langMap;
type TargetLangList = Exclude<LangList, typeof defaultLanguage>;

async function translateText(sourceLanguage: string, targetLanguage: TargetLangList) {
    // Construct request
    const keysA = Object.keys(langMap[defaultLanguage]);
    const keysB = Object.keys(langMap[targetLanguage]);

    const onlyInAKeys = keysA.filter((key) => !keysB.includes(key));
    const nonEmptyKeys = onlyInAKeys.filter((key) => (langMap[defaultLanguage] as any)[key].length > 0);
    const emptyKeys = onlyInAKeys.filter((key) => !nonEmptyKeys.includes(key));

    const texts = nonEmptyKeys.map((key) => (langMap[defaultLanguage] as any)[key]);
    // const texts = Object.values(en);
    const requests: any[] = [];
    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        requests.push({
            parent: 'projects/prompt-ops/locations/global',
            contents: texts.slice(i, i + BATCH_SIZE),
            mimeType: 'text/plain', // mime types: text/plain, text/html
            sourceLanguageCode: sourceLanguage,
            targetLanguageCode: targetLanguage,
        });
    }

    const result: any = {};
    for (const k of emptyKeys) {
        result[k] = '';
    }

    // Run requests in batch
    const responses = await Promise.all(requests.map((request) => translationClient.translateText(request)));
    const translations = responses.flatMap((response) => response[0].translations);
    if (translations) {
        nonEmptyKeys.forEach((key, i) => {
            result[key] = translations[i]!.translatedText;
        });
        return result;
    } else {
        throw new Error('translation API not available');
    }
}

console.log('English count: ', Object.keys(langMap[defaultLanguage]).length);

for (const targetLang of Object.keys(langMap)) {
    if (targetLang === defaultLanguage) {
        continue;
    }

    translateText(defaultLanguage, targetLang as any).then((translated) => {
        const original = (langMap as any)[targetLang];
        const merged = { ...original, ...translated };
        const extraFields = Object.keys(merged).filter((key) => !Object.keys(langMap[defaultLanguage]).includes(key));
        const result = omit(merged, extraFields);
        fs.writeFile(
            path.resolve(rootDir, `./webapp/src/i18n/${targetLang}/index.json`),
            JSON.stringify(result, null, 2),
            (err) => {
                if (err) {
                    console.error(err);
                } else {
                    console.log(
                        `Translation of ${targetLang} saved to file successfully!\n   Original count: ${
                            Object.keys(original).length
                        }, Result count: ${Object.keys(result).length}, Changed count: ${
                            Object.keys(result).length - Object.keys(original).length
                        }`,
                    );
                }
            },
        );
    });
}
