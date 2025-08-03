import { AsyncService } from 'civkit';
import { singleton, container } from 'tsyringe';
import { Logger } from '../../services/logger';
import { SecretExposer } from '../../services/secrets';
import { AzureTTSHTTP } from '../../3rd-party/azure-tts';
import { AzureVoiceItem } from '../../3rd-party/azure-types';
import llmManager, { LLMManager } from '../common-llm';
import { CHARACTER_DESCRIPTION_FUNCTION, OBJECT_SUBJECT_FUNCTION, VOICE_ITEM_FUNCTION } from './gpt4-function-defination';
import { getCharacterDescriptionPrompt, getDialogPrompt, getEmotionalDialogSSMLPrompt, getObjectsAndSubjectsPrompt, getEmotionalTextSSMLPrompt } from './prompt';
import { ChatGPTModelOptions } from '../common-llm/gpt-35';
import { NOT_SUPPORTED_LANGUAGES, COUNTRY_CODE_MAP } from './constants';

const AZURE_API_KEY = '13191194126e4e17a295bc90ce513c71';

@singleton()
export class VoiceGenerationService extends AsyncService {
  logger = this.globalLogger.child({ service: this.constructor.name });

  azureTTSProvider!: AzureTTSHTTP;

  llmManagerProvider!: LLMManager;

  modelName = 'gpt-4';

  voiceGroup: Record<string, Record<string, AzureVoiceItem[]>> = {};

  constructor(
    protected globalLogger: Logger,
    protected secretExposer: SecretExposer
  ) {
    super(...arguments);
  }

  override async init() {
    await this.dependencyReady();

    this.azureTTSProvider = new AzureTTSHTTP(AZURE_API_KEY);
    this.llmManagerProvider = llmManager;

    const dependencyReady = llmManager.dependencyReady();
    const voiceListRequest = this.getAzureVoiceList().then((voiceList) => {
      voiceList.forEach((voice) => {
        // skip AI generated voices
        if (voice.ShortName.includes('AIGenerate') || !voice.WordsPerMinute) return;

        const countryCode = voice.Locale;
        const gender = voice.Gender;
        const group = this.voiceGroup[countryCode] || {};
        const voiceArr = group[gender] || [];
        // add voice
        voiceArr.push(voice);
        group[gender] = voiceArr;
        this.voiceGroup[countryCode] = group;
      });
    });
    await Promise.all([dependencyReady, voiceListRequest]);

    this.emit('ready');
  }

  async callAzureTTS(ssml: string) {
    this.logger.debug('Running voice generation on top of Azure TTS', ssml);
    const t0 = Date.now();
    const r = await this.azureTTSProvider.tts(ssml);

    this.logger.debug(`Azure TTS result retrieved in ${Date.now() - t0}ms.`);

    return r;
  }

  async getAzureVoiceList(): Promise<Array<AzureVoiceItem>> {
    this.logger.debug('Getting Azure Voice List');
    const t0 = Date.now();
    const r = await this.azureTTSProvider.getVoiceList();

    this.logger.debug(`Azure TTS result retrieved in ${Date.now() - t0}ms.`);

    return r;
  }

  async getSubjectAndObject(description: string) {
    this.logger.debug('Getting subjects and objects for dialog...');
    const t0 = Date.now();
    const result = await this.llmManagerProvider.run<ChatGPTModelOptions, {
      name: string,
      arguments: string;
    }>(this.modelName, {
      prompt: getObjectsAndSubjectsPrompt(description),
      options: {
        modelSpecific: {
          functions: [
            OBJECT_SUBJECT_FUNCTION,
          ],
          function_call: {
            name: OBJECT_SUBJECT_FUNCTION['name']
          }
        }
      }
    });

    const { objects, subjects } = JSON.parse(result.arguments);
    if (subjects.length === 0) {
      subjects.push(...objects.slice(0, 2));
    }

    this.logger.debug(`Subjects and objects retrieved in ${Date.now() - t0}ms.`, result);
    return {
      objects,
      subjects,
    };
  }

  async getCharacterDescription(source: string, subjects: string[]) {
    this.logger.debug('Getting character description for dialog...');
    const t0 = Date.now();

    const result = await this.llmManagerProvider.run<ChatGPTModelOptions, {
      arguments: string;
    }>(
      this.modelName,
      {
        prompt: getCharacterDescriptionPrompt(source, subjects),
        options: {
          modelSpecific: {
            functions: [
              CHARACTER_DESCRIPTION_FUNCTION,
            ],
            function_call: {
              name: CHARACTER_DESCRIPTION_FUNCTION['name'],
            },
          },
        },
      }
    );

    this.logger.debug(`Character description retrieved in ${Date.now() - t0}ms.`, result);
    return result.arguments;
  }

  async createSSML(options: { source: string, language: string, gender?: string }) {
    this.logger.debug('Creating SSML...');
    const t0 = Date.now();

    const { source, language = 'en', gender = 'Female' } = options;

    if (NOT_SUPPORTED_LANGUAGES[language]) throw new Error(`Language ${language} is not supported by voice generation service.`);

    const locale = COUNTRY_CODE_MAP[language] ?? language;
    const voice = this.voiceGroup[locale][gender][0];

    // calculate speed
    // const wordsPerMinute = voice.WordsPerMinute;
    // const originalDuration = (source.split(' ').length / wordsPerMinute) * 60;
    // // Duration must be integer
    // const speedFactor = 0.85;
    // const newDuration = Math.floor(originalDuration * speedFactor);

    /**
     * Experiments - tone
     *
      <speak version='1.0' xml:lang='${locale}' xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts">
        <voice xml:gender='Female' name='${
          targetVoiceMap[locale].ShortName
        }'>
          <mstts:express-as style="sad" styledegree="2">
            ${description}
          </mstts:express-as>
        </voice>
      </speak>

      <mstts:audioduration value='${newDuration}s' />
     */

    const ssml = `
    <speak version='1.0' xml:lang='${locale}' xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts">
      <voice xml:gender='Female' name='${voice.ShortName
      }'>
        ${source}
      </voice>
    </speak>
    `;

    this.logger.debug(`SSML retrieved in ${Date.now() - t0}ms.`, ssml);
    return ssml;
  }

  async createDialog(options: {
    description: string,
    genre: string,
  }) {
    this.logger.debug('Creating dialog...');
    const t0 = Date.now();
    const { description, genre } = options;

    await this.llmManagerProvider.serviceReady();
    // 1. get subjects and objects
    const { subjects } = await this.getSubjectAndObject(description);
    // 2. get character description
    const characterDescription = await this.getCharacterDescription(description, subjects);
    // 3. get dialog
    const dialog = await this.llmManagerProvider.run(this.modelName, {
      prompt: getDialogPrompt({
        genre,
        language: 'en-US',
        sceneDescription: description,
        characterDescription,
      }),
    });

    this.logger.debug(`Dialog retrieved in ${Date.now() - t0}ms.`);
    return {
      dialog,
      characters: JSON.parse(characterDescription).characters,
      characterDescription: JSON.parse(characterDescription),
    };
  }

  async createEmotionalTextSSML(options: {
    source: string,
    language: string,
    gender?: 'Male' | 'Female'
  }) {
    this.logger.debug('Creating emotional ssml for text...');
    const t0 = Date.now();
    const { source, language, gender } = options;
    await this.llmManagerProvider.serviceReady();
    // get voices
    const locale = COUNTRY_CODE_MAP[language] ?? language;
    const voiceGroup = this.voiceGroup[locale];
    const voices = gender ? {[gender]: voiceGroup[gender]} : voiceGroup;
    // call gpt-4 function
    const result = await this.llmManagerProvider.run<ChatGPTModelOptions, {
      name: string,
      arguments: string;
    }>(this.modelName, {
      prompt: getEmotionalTextSSMLPrompt({
        text: source,
        voices,
      }),
      options: {
        modelSpecific: {
          functions: [
            VOICE_ITEM_FUNCTION,
          ],
          function_call: {
            name: VOICE_ITEM_FUNCTION['name'],
          },
        },
      },
    });

    const {name, role, style, styleDegree} = JSON.parse(result.arguments);
    const ssml = `
<speak version='1.0' xml:lang='${locale}' xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts">
  <voice name="${name}">
    <mstts:express-as style="${style}"
  role="${role}" styledegree="${styleDegree}">
      ${source}
    </mstts:express-as>
  </voice>
</speak>
`;

    this.logger.debug(`Emotional ssml retrieved in ${Date.now() - t0}ms.`, ssml);

    return ssml;
  }

  async createEmotionalDialogSSML(options: {
    source: string,
    language: string,
    characterDescription?: Record<string, any>,
  }) {
    this.logger.debug('Creating emotional ssml for dialog...');
    const t0 = Date.now();
    const { source, language, characterDescription } = options;

    if (NOT_SUPPORTED_LANGUAGES[language]) throw new Error(`Language ${language} is not supported by voice generation service.`);

    const locale =  COUNTRY_CODE_MAP[language] ?? language;
    // get voices
    const voices = this.voiceGroup[locale];
    if (voices['Male'].length === 0 && voices['Female'].length === 0) throw new Error(`Language ${language} is not supported by voice generation service.`);

    await this.llmManagerProvider.serviceReady();
    // get ssml prompt
    const ssmlPrompt = getEmotionalDialogSSMLPrompt({
      dialog: source,
      voices: voices,
      characterDescription
    });

    // get ssml
    const ssml = await this.llmManagerProvider.run(this.modelName, {
      prompt: ssmlPrompt,
    });

    this.logger.debug(`Emotional ssml retrieved in ${Date.now() - t0}ms.`, ssml);
    return ssml;
  }

}

const instance = container.resolve(VoiceGenerationService);
export default instance;