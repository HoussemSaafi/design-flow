// Copied during GitHub Actions
import langMap, { defaultLanguage } from './langs';

import { TranslationServiceClient } from '@google-cloud/translate';
import * as fs from 'fs';
import * as path from 'path';
import { omit, get, set, merge } from 'lodash';

const i18nFolder = process.argv[2];

const translationClient = new TranslationServiceClient();
const BATCH_SIZE = 50;

type LangList = keyof typeof langMap;
type TargetLangList = Exclude<LangList, typeof defaultLanguage>;

function deepClean(obj: Object) {
  for (const key in obj) {
    if (typeof obj[key] === 'object') {
      if (Object.keys(obj[key]).length === 0) {
        delete obj[key]
      } else {
        deepClean(obj[key]);
      }
    }
  }

  return obj;
}

function getDeepKeys(obj: Object) {
  const keys = [];
  for (const key in obj) {
    if (typeof obj[key] === 'object') {
      const subKeys = getDeepKeys(obj[key]);
      keys.push(...subKeys.map((subKey) => `${key}.${subKey}`));
    } else if (typeof obj[key] === 'string') {
      keys.push(key);
    } else {
      throw new Error('unexpected type');
    }
  }
  return keys;
}

async function translateText(sourceLanguage: string, targetLanguage: TargetLangList) {
  // Construct request
  const keysSource = getDeepKeys(langMap[sourceLanguage]);
  const keysTarget = getDeepKeys(langMap[targetLanguage]);

  const onlyInSource = keysSource.filter((key) => !keysTarget.includes(key));
  const texts = onlyInSource.map((key) => get(langMap[sourceLanguage], key));
  // const texts = Object.values(en);
  const requests: any[] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    requests.push({
      parent: 'projects/congress-ai/locations/global',
      contents: texts.slice(i, i + BATCH_SIZE),
      mimeType: 'text/plain', // mime types: text/plain, text/html
      sourceLanguageCode: sourceLanguage,
      targetLanguageCode: targetLanguage,
    });
  }

  // Run requests in batch
  const responses = await Promise.all(requests.map((request) => translationClient.translateText(request)));
  const translations = responses.flatMap((response) => response[0].translations);
  if (translations) {
    const result: any = {};
    onlyInSource.forEach((key, i) => {
      set(result, key, translations[i]!.translatedText)
    });
    return result;
  } else {
    throw new Error('translation API not available');
  }
}

console.log('English count: ', getDeepKeys(langMap[defaultLanguage]).length);

for (const targetLang of Object.keys(langMap)) {
  if (targetLang === defaultLanguage) {
    continue;
  }

  translateText(defaultLanguage, targetLang as any).then((translated) => {
    const original = (langMap as any)[targetLang];
    const originalLength = getDeepKeys(original).length;
    const merged = merge(translated, original);
    const extraFields = getDeepKeys(merged).filter(key => !getDeepKeys(langMap[defaultLanguage]).includes(key));
    const result = deepClean(omit(merged, extraFields));
    fs.writeFile(path.resolve(i18nFolder, `./${targetLang}/index.json`), JSON.stringify(result, null, 2), (err) => {
      if (err) {
        console.error(err);
      } else {
        console.log(`Translation of ${targetLang} saved to file successfully!\n   Original count: ${
          originalLength
        }, Result count: ${
          getDeepKeys(result).length
        }, Changed count: ${
          getDeepKeys(result).length - originalLength > 0
            ? '+' + (getDeepKeys(result).length - originalLength)
            : getDeepKeys(result).length - originalLength
        }`);
      }
    });
  });
}
