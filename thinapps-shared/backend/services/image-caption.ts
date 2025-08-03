import { AsyncService, delay, HTTPService, marshalErrorLike, randomPick } from 'civkit';
import { singleton, container } from 'tsyringe';

import { AzureCognitiveHTTP, ReplicateHTTP, JACInferenceHTTP } from '../3rd-party';
import { Document } from '../interfaces';
import { Logger } from './logger';
import { SecretExposer } from './secrets';

export interface ImageCaptionFunc {
    (imageUri: string, question?: string): Promise<string>;
}

export interface ImageCaptionBizFunc {
    (worker: ImageCaptionFunc): Promise<unknown>
}

export interface AzureCognitiveBizFunc {
    (azureCognitive: AzureCognitiveHTTP): Promise<unknown>
}

@singleton()
export class ImageCaptionService extends AsyncService {

    replicateProviders: ReplicateHTTP[] = [];
    jacInferenceProviders: JACInferenceHTTP[] = [];
    azureCognitiveProviders: AzureCognitiveHTTP[] = [];

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.replicateProviders.length = 0;
        this.jacInferenceProviders.length = 0;
        this.azureCognitiveProviders.length = 0;

        this.replicateProviders.push(new ReplicateHTTP(this.secretExposer['REPLICATE_API_KEY']));
        this.jacInferenceProviders.push(new JACInferenceHTTP(this.secretExposer['JINA_CLOUD_API_KEY']));
        this.azureCognitiveProviders.push(new AzureCognitiveHTTP(this.secretExposer['AZURE_VISION_API_KEY']));
        const azure2 = new AzureCognitiveHTTP(this.secretExposer['AZURE_VISION_API_KEY_2'], 'https://scenex2.cognitiveservices.azure.com');
        azure2.name = `${azure2.name}2`;
        this.azureCognitiveProviders.push(azure2);

        this.emit('ready');
    }

    async callReplicateBLIP2Caption(provider: ReplicateHTTP, imageUri: string, question?: string) {
        this.logger.debug(`Calling Replicate BLIP2 Caption using ${provider.name}`);
        const t0 = Date.now();
        const payload: any = {
            image: imageUri,
        };
        if (question) {
            payload.question = question;
        } else {
            payload.caption = true;
        }
        // andreasjansson/blip-2
        const rp = await provider.createPrediction('4b32258c42e9efd4288bb9910bc532a69727f9acd26aa08e175713a0a857a608',
            payload
        );

        const predictionId = rp.data.id;

        const r = await provider.pollPrediction(predictionId);

        this.logger.debug(`Replicate BLIP2 Caption completed in ${Date.now() - t0}ms`);
        return r.output;
    }

    async callJACInferenceBLIP2Caption(provider: JACInferenceHTTP, imageUri: string, question?: string) {
        this.logger.debug(`Calling JAC BLIP2 Inference Caption using ${provider.name}, question: ${question}`);
        const t0 = Date.now();

        let doc: Partial<Document> = {
            uri: imageUri,
            tags: question ? { 'prompt': question } : {}
        };
        if (imageUri.startsWith('data:')) {
            const markerIdx = imageUri.indexOf(';base64,');

            doc = {
                blob: imageUri.substring(markerIdx + 8),
                mime_type: imageUri.substring(5, markerIdx),
                tags: question ? { 'prompt': question } : {},
            };
        }

        const r = await (doc.tags?.prompt ? provider.vqa(doc as any) : provider.caption(doc));

        this.logger.debug(`JAC BLIP2 Inference Caption completed in ${Date.now() - t0}ms, response: "${r}"`);

        return r;
    }

    *getWorkers<T extends HTTPService>(
        providers: T[],
        caption_function: (provider: T, imageUri: string, question?: string) => Promise<string>
    ): Generator<ImageCaptionFunc> {
        for (const provider of providers) {
            const worker = (imageUri: string, question?: string) => {
                return caption_function(provider, imageUri, question);
            };
            Object.defineProperty(worker, 'name', { value: `bLIP2CaptionProvidedBy${provider.constructor.name}` });
            yield worker as ImageCaptionFunc;
        }
    }

    *iterBLIP2CaptionProviders(): Generator<ImageCaptionFunc, ImageCaptionFunc> {
        while (true) {
            if (!this.jacInferenceProviders.length && !this.replicateProviders.length) {
                throw new Error('No BLIP2 providers.');
            }
            yield* this.getWorkers(this.jacInferenceProviders, this.callJACInferenceBLIP2Caption.bind(this));
            yield* this.getWorkers(this.replicateProviders, this.callReplicateBLIP2Caption.bind(this));
        }
    }

    async withBLIP2Provider<T extends Parameters<this['iterBLIP2CaptionProviders']> =
        Parameters<this['iterBLIP2CaptionProviders']>,
        P extends ImageCaptionBizFunc = ImageCaptionBizFunc
    >(
        func: P,
        runOptions?: {
            modelOptions?: T[1]
            maxTry?: number;
            delayFactor?: number;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const worker of this.iterBLIP2CaptionProviders()) {
            try {
                return await func(worker) as Awaited<ReturnType<P>>;
            } catch (e: any) {
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${worker.name}. No tries left.`, { error: marshalErrorLike(e), stack: e?.stack });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${worker.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e), stack: e?.stack });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }

    *iterAzureCognitiveProviders(): Generator<AzureCognitiveHTTP, AzureCognitiveHTTP> {
        while (true) {
            if (!this.azureCognitiveProviders.length) {
                throw new Error('No Azure Cognitive providers.');
            }
            yield randomPick(this.azureCognitiveProviders);
            // for (const provider of this.azureCognitiveProviders) {
            //     yield provider;
            // }
        }
    }

    async withAzureCognitiveProvider<
        P extends AzureCognitiveBizFunc = AzureCognitiveBizFunc
    >(
        func: P,
        runOptions?: {
            maxTry?: number;
            delayFactor?: number;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const worker of this.iterAzureCognitiveProviders()) {
            try {
                return await func(worker) as Awaited<ReturnType<P>>;
            } catch (e: any) {
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${worker.name}. No tries left.`, { error: marshalErrorLike(e) });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${worker.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e) });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }

}


const instance = container.resolve(ImageCaptionService);
export default instance;