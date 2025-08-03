import { defineSecret } from 'firebase-functions/params';
import { container, singleton } from 'tsyringe';


export const SECRETS = [
    'OPENAI_API_KEY',
    'AZURE_API_KEY',
    'AZURE_OPENAI_KEYS',
    'ANTHROPIC_API_KEY',

    'REPLICATE_API_KEY',
    'JINA_CLOUD_API_KEY',
    'AZURE_VISION_API_KEY',
    'AZURE_VISION_API_KEY_2',
    'AZURE_TRANSLATOR_API_KEY',

    'MINIMAX_API_KEY',
    'MINIMAX_GROUP_ID',
    'COHERE_API_KEY',

    'MIDAPI_API_KEY',

    'STABILITY_AI_API_KEY',

    'HUBBLE_CLIENT_ID',
    'HUBBLE_CLIENT_SECRET',

    'JINA_CHAT_API_KEY',

    'BAIDU_WENXIN_CLIENT_ID',
    'BAIDU_WENXIN_CLIENT_SECRET',

    'AZURE_INDEXER_CREDENTIALS',

] as const;

@singleton()
export class SecretExposer {
    exposed: Record<typeof SECRETS[number], string> = {} as any;
    dynamic!: Record<string, string>;

    get bundle() {
        return SECRETS.map((x) => defineSecret(x));
    }

    constructor() {
        // Static secrets
        for (const x of SECRETS) {
            Object.defineProperty(this, x, {
                get: () => defineSecret(x).value(),
            });
        }

        // Dynamic secrets
        this.dynamic = new Proxy({
            get: (_target: any, prop: string) => {
                return defineSecret(prop).value();
            }
        }, {}) as any;
    }

    expose() {
        const final = this.exposed;
        for (const x of SECRETS) {
            Reflect.set(final, x, defineSecret(x).value());
        }

        return final;
    }
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface SecretExposer extends Record<typeof SECRETS[number], string> { }

const instance = container.resolve(SecretExposer);
export default instance;
