import { AsyncService } from 'civkit';

import { SecretExposer } from './secrets';
import { Logger } from './logger';
import { LLMManager } from './common-llm';
import { singleton, container } from 'tsyringe';

// const AZURE_TRANSLATION_SUPPORTED_LANGUAGES = [
//   "af", "am", "ar", "as", "az", "ba", "bg", "bn", "bo", "bs", "ca", "cs", "cy", "da", "de",
//   "dsb", "dv", "el", "en", "es", "et", "eu", "fa", "fi", "fil", "fj", "fo", "fr", "fr-CA",
//   "ga", "gl", "gom", "gu", "ha", "he", "hi", "hr", "hsb", "ht", "hu", "hy", "id", "ig", "ikt",
//   "is", "it", "iu", "iu-Latn", "ja", "ka", "kk", "km", "kmr", "kn", "ko", "ku", "ky", "ln", "lo",
//   "lt", "lug", "lv", "lzh", "mai", "mg", "mi", "mk", "ml", "mn-Cyrl", "mn-Mong", "mr", "ms", "mt",
//   "mww", "my", "nb", "ne", "nl", "nso", "nya", "or", "otq", "pa", "pl", "prs", "ps", "pt", "pt-PT",
//   "ro", "ru", "run", "rw", "sd", "si", "sk", "sl", "sm", "sn", "so", "sq", "sr-Cyrl", "sr-Latn",
//   "st", "sv", "sw", "ta", "te", "th", "ti", "tk", "tlh-Latn", "tlh-Piqd", "tn", "to", "tr", "tt",
//   "ty", "ug", "uk", "ur", "uz", "vi", "xh", "yo", "yua", "yue", "zh-Hans", "zh-Hant", "zu"
// ] as const;

const AZURE_LANGUAGE_CODE_DIALECT_MAP: Record<string, string> = {
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  'mn': 'mn-Cyrl',
} as const;


function extractJSONOutput(text: string): string {
  const regex = /(?:<!--start-output-->)?(.*?)(?:<!--end-output-->|$)/s;
  const regexJSON = /<!--start-json-object-->\s*([\s\S]*?)\s*<!--end-json-object-->/;

  const match = text.match(regex);
  const extracted = match ? match[1] : text;

  const extractedJSONRaw = extracted.match(regexJSON);
  const extractedJSON = extractedJSONRaw ? extractedJSONRaw[1] : extracted;
  return extractedJSON;
}


@singleton()
export class GPTTranslation extends AsyncService {
  name = 'GPTTranslation';

  logger = this.globalLogger.child({ service: this.constructor.name });

  constructor(
    protected secretExposer: SecretExposer,
    protected globalLogger: Logger,
    protected llmManager: LLMManager
  ) {
    super(...arguments);
  }

  override async init() {
    await this.dependencyReady();

    this.emit('ready');
  }

  private getJSONTranslationPrompt(orgText: string, language: string, whitelistKeys?: string[]) {

    return `
Your task is to translate a given JSON object into a given target language.

When performing this task, please follow the following rules:
1. Please always reply with a valid JSON object.
2. Please preserve the structure of the original JSON object - please do not omit any keys/values, and please do not modify the names of the keys.
3. Please preserve any words/sentences/phrases that are surrounded by single quotes, please do not translate the words/sentences/phrases that are surrounded by single quotes.
For example, consider the text "Text snippets 'Me in Hell showing Satan my meme collection' and 'collection that got me there' provide additional context.".
This texts contains multiple snippets surrounded by single quotes, given by 'Me in Hell showing Satan my meme collection' and 'collection that got me there', these snippet should not be translated.
4. Please do not translate any values under the whitelisted keys.

Make sure to enclose the translated JSON object with the following separators <!--start-json-object--> {...} <!--end-json-object-->.

Please pay attention to the example given below, and try to follow a similar process when solving the task.

<!--start-example-input-->
<!--start-target-language-code-->
KO
<!--end-target-language-code-->
<!--start-json-object-->
{"copyright": {"is_copyrighted": true, "entity": "WrittenByHanna"}, "keywords": ["Fashion", "Fashion advertisment"], "named_entities": ["Louis Vuitton - fashion brand"], "shortish_description": "Woman holding Louis Vuitton bag with humorous text overlay.", "longish_description": "A woman holds a Louis Vuitton bag. Overlaid text reads 'Imagine you getting robbed and the robbers say they don't want your shoes', humorously suggesting the robber is more interested in the bag.", "category": "Fashion", "nsfw": {"is_sensitive": false, "reason":""}}
<!--end-json-object-->
<!--start-whitelisted-keys-list-->
Please do not translate any values listed under these keys (regardless of how deep they are in the given JSON object).
Whitelisted keys: "named_entities", "category".
<!--end-whitelisted-keys-list-->
<!--end-example-input-->

<!--start-example-output-->
To translate the given JSON object into Korean, I need to adhere to several rules:

1. Return a valid JSON object.
2. Preserve the structure of the original JSON object without omitting any keys or values or modifying the names of the keys.
3. Preserve any words, sentences, or phrases that are surrounded by single quotes.
4. Do not translate values under the whitelisted keys, which are "named_entities" and "category" in this case.

With these rules in mind, let's start the translation:

1. The "copyright" object contains two keys: "is_copyrighted" and "entity".
"is_copyrighted" is a Boolean value and does not need translation.
"entity" has the value "WrittenByHanna", which should be left as-is since it's a proper noun.

2. The "keywords" key has an array value containing "Fashion" and "Fashion advertisment". These need to be translated to Korean.

3. The "named_entities" key has the value ["Louis Vuitton - fashion brand"], which should not be translated as it falls under the whitelisted keys.

4. The "shortish_description" and "longish_description" keys have text that needs to be translated, with the exception of any text in single quotes, which should be preserved.

5. The "category" key falls under the whitelisted keys and should not be translated.

6. The "sensitive" object contains two keys: "is_sensitive" and "reason".
"is_sensitive" is a Boolean value and does not need translation.
"reason" has the value "null", which should be left as-is.

Now let's proceed with the translation.

<!--start-json-object-->
{"copyright": {"is_copyrighted": true, "entity": "WrittenByHanna"}, "keywords": ["패션", "패션 광고"], "named_entities": ["Louis Vuitton - fashion brand"], "shortish_description": "유머러스한 텍스트 오버레이와 함께 루이 비통 가방을 들고 있는 여성.", "longish_description": "여성이 루이 비통 가방을 들고 있습니다. 오버레이된 텍스트는 'Imagine you getting robbed and the robbers say they don't want your shoes'로, 강도가 가방에 더 관심이 있다는 것을 유머러스하게 제안합니다.", "category": "Fashion", "sensitive": {"is_sensitive": false, "reason":""}}
<!--end-json-object-->

I have translated all the relevant keys and values, kept the whitelisted keys untouched, and preserved the structure of the JSON object.
<!--end-example-output-->

Please do not confuse and/or mix the example given above with the real task, the real task has been given below.

<!--start-input-->
<!--start-target-language-code-->
${language.toLocaleUpperCase()}
<!--end-target-language-code-->
<!--start-json-object-->
${orgText}
<!--end-json-object-->
<!--start-whitelisted-keys-list-->
Please do not translate any values listed under these keys (regardless of how deep they are in the given JSON object).
Whitelisted keys: ${whitelistKeys?.length ? whitelistKeys.map(key => `"${key}"`).join(', ') : 'no whitelisted keys'}.
<!--end-whitelisted-keys-list-->
<!--end-input-->

Take a deep breath and work on this problem step by step.
    `;
  }

  private getTranslationPrompt(orgText: string, language: string) {
    return `
You are a translation service, please translate the following text into ${language}:
${orgText}

Important: translate text in a native speaker's voice.
`;
  }

  private getConvertPrompt(orgText: string, language: string, length?: number) {
    // old version of prompt
    //     return `
    // You are a text converting service, please convert the following text into ${language} within maximum ${length} characters:
    // ${orgText}

    // Important: convert text into a native speaker's tone. You must convert the text into strictly maximum ${length} characters and text should be converted into readable sentences. Remember that spaces and other non-alphabet characters should also be treated as characters.
    // `;
    return `
As an AI language model, your task is to condense a given lengthy passage into a coherent summary, limited to ${length} characters in ${language}. Your challenge involves encapsulating the core content, tone, and context of the original text without compromising on grammar and readability.

Your response should be a clear and precise miniaturization of the text, capturing key points and the essence of the source material. Make sure that despite its compact size, the summary is an understandable, fluent, and accurate representation of the original work, honoring its context and thematic underpinnings. Bear in mind, clarity and readability must not be sacrificed for brevity.

Keep in mind that all non-alphabet characters should be counted as characters as well. Do not express any sentence that indicates an unclear meaning.

<!--start-input-->
${orgText}
<!--end-input-->

<!--start-output-->
`;
  }

  async translate(
    text: string,
    languages: string[],
    length?: number,
    json: boolean = false,
    jsonWhitelistKeys: string[] | undefined = undefined
  ) {

    // TODO: check if language is supported
    await this.llmManager.serviceReady();

    const t0 = Date.now();

    const results = await Promise.all(languages.map(async (language: string) => {
      const langCode = AZURE_LANGUAGE_CODE_DIALECT_MAP[language] ?? language;

      let result: string;

      if (json) {
        const prompt = this.getJSONTranslationPrompt(text, langCode, jsonWhitelistKeys);
        const raw = await this.llmManager.run('gpt-3.5-turbo', { prompt: prompt });
        result = extractJSONOutput(raw);
      } else {
        const prompt = length
          ? this.getConvertPrompt(text, langCode, length)
          : this.getTranslationPrompt(text, langCode);

        result = await this.llmManager.run('gpt-3.5-turbo', { prompt: prompt });
      }

      return result;
    }));

    this.logger.debug(`Translated in ${Date.now() - t0}ms.`);

    return results;
  }



}

const instance = container.resolve(GPTTranslation);
export default instance;