import { AsyncService, DownstreamServiceFailureError, delay, marshalErrorLike } from 'civkit';
import { singleton, container } from 'tsyringe';
import _ from 'lodash';

import { OpenAIHTTP } from '../3rd-party/openai';
import { ReplicateHTTP } from '../3rd-party';
import { MidApiHTTP } from '../3rd-party/mid-api';

import { Logger } from '../services/logger';
import { SecretExposer } from '../services/secrets';

import { loop } from '../utils';

export interface TextToImageFunction<T extends object> {
    (prompt: string, options?: T): Promise<Buffer>
}
export interface TextToImageBizFunc<T extends object> {
    (worker: TextToImageFunction<T>): Promise<unknown>
}

@singleton()
export class ImageGenerationService extends AsyncService {
    openai!: OpenAIHTTP;
    replicate!: ReplicateHTTP;
    midApi!: MidApiHTTP;

    openaiProviders: Array<OpenAIHTTP> = [];
    replicateProviders: Array<ReplicateHTTP> = [];
    midapiProviders: Array<MidApiHTTP> = [];

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.openai = new OpenAIHTTP(this.secretExposer.OPENAI_API_KEY);
        this.replicate = new ReplicateHTTP(this.secretExposer.REPLICATE_API_KEY);
        this.midApi = new MidApiHTTP(this.secretExposer.MIDAPI_API_KEY);

        this.openaiProviders = [
            this.openai,
        ];

        this.replicateProviders = [
            this.replicate,
        ];

        this.midapiProviders = [
            this.midApi,
        ];

        this.emit('ready');
    }

    async withSome<
        T extends { name: string },
        P extends (provider: T) => Promise<unknown>,
    >(
        taskName: string,
        collection: Iterable<T>,
        func: P,
        runOptions?: {
            maxTry?: number;
            delayFactor?: number;
        }
    ) {
        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const provider of loop(collection)) {

            try {
                this.logger.debug(`Calling ${taskName} with ${provider.name}`);
                const t0 = Date.now();

                const r = await func(provider) as Awaited<ReturnType<P>>;
                this.logger.debug(`Call succeeded. ${taskName} with ${provider.name} in ${Date.now() - t0}ms.`);

                return r;
            } catch (e: any) {
                if (e?.response?.status === 400 && !e.message.includes('filtered')) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${provider.name}. Non-recoverable error.`, { error: marshalErrorLike(e) });
                    throw new DownstreamServiceFailureError({ error: e });
                    // throw e;
                }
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

    dalleTextToImage(prompt: string, options?: Partial<Parameters<OpenAIHTTP['imagesGenerations']>[0]>) {
        return this.withSome('DALLE TextToImage', this.openaiProviders, async (provider) => {
            const r = await provider.imagesGenerations({ ...options, prompt, n: 1, response_format: 'b64_json' });

            return Buffer.from(r.data.data[0].b64_json!, 'base64');
        });
    }

    openJourneyTextToImage(prompt: string, options?: object) {
        return this.withSome('OpenJourney TextToImage', this.replicateProviders, async (provider) => {
            // https://replicate.com/prompthero/openjourney/versions
            const p = await provider.createPrediction(
                '9936c2001faa2194a261c01381f90e65261879985476014a0a37a334593a05eb',
                { ...options, prompt });

            const r = await provider.pollPrediction(p.data.id);
            const url = r.output?.[0];

            if (!url) {
                throw new Error('No image generated.');
            }

            const res = await fetch(url);
            const buff = Buffer.from((await res.arrayBuffer()));

            return buff;
        });
    }

    kandinskyTextToImage(prompt: string, options?: object) {
        return this.withSome('Kandinsky TextToImage', this.replicateProviders, async (provider) => {
            const p = await provider.createPrediction(
                '601eea49d49003e6ea75a11527209c4f510a93e2112c969d548fbb45b9c4f19f',
                {...options, prompt}
            );

            const r = await provider.pollPrediction(p.data.id);
            const url = r.output?.[0];

            if (!url) {
                throw new Error('No image generated.');
            }

            const res = await fetch(url);
            const buff = Buffer.from((await res.arrayBuffer()));

            return buff;
        })
    }

    midjourneyTextToImage(prompt: string) {
        return this.withSome('Midjourney TextToImage', this.midapiProviders, async (provider) => {

            const t = await provider.imagine({prompt});
            const r = await provider.pollResult(t.taskId);
            const url = r.imageURL;

            if (!url) {
                throw new Error('No image generated.');
            }

            const res = await fetch(url);
            const buff = Buffer.from(await res.arrayBuffer());

            return buff;

        })
    }

    sdxlTextToImage(prompt: string, options?: object) {
        return this.withSome('Stable Difussion XL TextToImage', this.replicateProviders, async (provider) => {

            const p = await provider.createPrediction(
                '2f779eb9b23b34fe171f8eaa021b8261566f0d2c10cd2674063e7dbcd351509e',
                { ...options, prompt }
            )

            const r = await provider.pollPrediction(p.data.id);

            const url = r.output?.[0];

            if (!url) {
                throw new Error('No image generated.');
            }

            const res = await fetch(url);
            const buff = Buffer.from((await res.arrayBuffer()));

            return buff;

        })
    }

}

const instance = container.resolve(ImageGenerationService);
export default instance;
