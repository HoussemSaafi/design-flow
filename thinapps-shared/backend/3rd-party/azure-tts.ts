import { HTTPService } from 'civkit';
import _ from 'lodash';
import { AzureVoiceItem } from './azure-types';
import { ProxyAgent } from 'undici';

const AZURE_REGION = 'eastus';

export class AzureTTSHTTP extends HTTPService {
    name = 'AzureTTS';
    constructor(public apiKey: string, public azureRegion: string = AZURE_REGION) {
        super(`https://${azureRegion}.tts.speech.microsoft.com`);

        this.baseHeaders['Ocp-Apim-Subscription-Key'] = `${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;

        let agent!: ProxyAgent;
        const proxyUri = process.env.http_proxy;
        if (proxyUri) {
            agent = new ProxyAgent({
                uri: proxyUri
            });
        }
        if (agent) {
          this.baseOptions.dispatcher = agent;
        }
    }

    // TODO: add result type of voice list
    async getVoiceList() {
      const result = await this.get<Array<AzureVoiceItem>>(`/cognitiveservices/voices/list`);
      return result.data;
    }

    async tts(ssml: string, opts?: typeof this['baseOptions']) {
        const result = await this.__request<Buffer>(
            'POST',
            `/cognitiveservices/v1`,
            undefined,
            {body: ssml},
            {
              ...opts,
              responseType: 'buffer',
              headers: {
                'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
                'User-Agent': 'SceneXpaidTTS',
                'Content-Type': 'application/ssml+xml',
              }
            }
        );

        return result.data;
    }
}
