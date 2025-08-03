import { ApplicationError, AsyncService, AutoCastable, DownstreamServiceFailureError, HTTPService, HTTPServiceRequestOptions, LoggerInterface, delay, marshalErrorLike } from 'civkit';
import { HarmfulContentError } from '../../lib/errors';

type ImageData = Buffer | string;
export interface BaseImageGenerationOptions<T> {
    prompt?: string | { prompt: string, weight: number; }[];
    steps?: number;
    cfgScale?: number;
    roughSize?: number;
    aspectRatio?: string;

    n?: number;

    modelSpecific?: Partial<T>;
    image?: ImageData | ImageData[];
    mask?: ImageData;
    seed?: number;
}

export interface TextToImageOptions<T> extends BaseImageGenerationOptions<T> {
    prompt: string | { prompt: string, weight: number; }[];
}
export interface ImageToImageOptions<T> extends BaseImageGenerationOptions<T> {
    image: ImageData | ImageData[];
}
export interface InpaintingOptions<T> extends BaseImageGenerationOptions<T> {
    mask: ImageData;
}
export interface UpscalingOptions<T> extends BaseImageGenerationOptions<T> {
    image: ImageData | ImageData[];
    scale: number;
}

export type DependsOnN<T extends BaseImageGenerationOptions<unknown>> = T['n'] extends void | null | undefined | 0 | 1 ? Buffer : T['n'] extends number ? Buffer[] : Buffer;

export abstract class AbstractImageGenerationModel<T = any, C = unknown> extends AsyncService {
    static aliases?: string[];
    static description?: string;

    static get textToImageSupported() {
        return this.prototype._runTextToImage
            && this.prototype._runTextToImage !== AbstractImageGenerationModel.prototype._runTextToImage;
    }
    static get imageToImageSupported() {
        return this.prototype._runImageToImage
            && this.prototype._runImageToImage !== AbstractImageGenerationModel.prototype._runImageToImage;
    }
    static get inpaintingSupported() {
        return this.prototype._runInpainting
            && this.prototype._runInpainting !== AbstractImageGenerationModel.prototype._runInpainting;
    }
    static get upscalingSupported() {
        return this.prototype._runUpscaling
            && this.prototype._runUpscaling !== AbstractImageGenerationModel.prototype._runUpscaling;
    }

    static nSupported?: boolean;
    static modelOptionsType?: typeof AutoCastable;

    abstract clients: C[];
    abstract logger: LoggerInterface;

    _runTextToImage<U extends TextToImageOptions<T>>(
        client: this['clients'][number],
        modelOpts: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnN<U>> {
        throw new Error('Not implemented');
    }
    _runImageToImage<U extends ImageToImageOptions<T>>(
        client: this['clients'][number],
        modelOpts: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnN<U>> {
        throw new Error('Not implemented');
    }
    _runInpainting<U extends InpaintingOptions<T>>(
        client: this['clients'][number],
        modelOpts: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnN<U>> {
        throw new Error('Not implemented');
    }
    _runUpscaling<U extends UpscalingOptions<T>>(
        client: this['clients'][number],
        modelOpts: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnN<U>> {
        throw new Error('Not implemented');
    }

    get textToImageSupported() {
        return (this.constructor as typeof AbstractImageGenerationModel).textToImageSupported;
    }
    get imageToImageSupported() {
        return (this.constructor as typeof AbstractImageGenerationModel).imageToImageSupported;
    }
    get inpaintingSupported() {
        return (this.constructor as typeof AbstractImageGenerationModel).inpaintingSupported;
    }
    get upscalingSupported() {
        return (this.constructor as typeof AbstractImageGenerationModel).upscalingSupported;
    }
    get nSupported() {
        return (this.constructor as typeof AbstractImageGenerationModel).nSupported || false;
    }

    async withClient<U extends (client: this['clients'][number]) => any>(func: U, options: {
        maxTry?: number;
        delayFactor?: number;
        reverseProviderPreference?: boolean;
        filterClients?: (client: any) => boolean;
    } = {}): Promise<ReturnType<U>> {
        await this.serviceReady();

        if (!this.clients.length) {
            throw new Error('Model client not ready');
        }

        const clients = options?.filterClients ? this.clients.filter(options.filterClients) : this.clients;

        const maxTry = options?.maxTry ?? 4;
        let i = 0;
        while (true) {
            for (const client of options.reverseProviderPreference ? [...clients].reverse() : clients) {
                if (typeof client !== 'object' || !client) {
                    throw new Error('Invalid client');
                }
                try {
                    this.logger.debug(`Calling ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}`);
                    const t0 = Date.now();

                    const r = await func(client);

                    this.logger.debug(`Call succeeded. ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name} in ${Date.now() - t0}ms.`);

                    return r;
                } catch (err: any) {
                    if (err?.cause instanceof ApplicationError) {
                        this.logger.error(`Failed to run ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${err.code}.`, { error: marshalErrorLike(err) });
                        throw err.cause;
                    }
                    const code = err.status || (err as any).code;
                    if ((((client as any).Error && err instanceof (client as any).Error) || err instanceof HarmfulContentError) && (typeof code === 'number')) {
                        if (code !== 20 && code !== 429 && !(code >= 500 && code < 600)) {
                            this.logger.error(`Failed to run ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${code}.`, { error: marshalErrorLike(err) });

                            throw new DownstreamServiceFailureError({
                                message: `Failed to run ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${code}.`,
                                err
                            });
                        }

                    }
                    if (++i >= maxTry) {
                        this.logger.error(`Failed to run ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. No tries left.`, { error: marshalErrorLike(err) });
                        throw err;
                    }
                    const delayMs = Math.floor((options?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                    this.logger.warn(`Failed to run ImageGeneration model ${this.constructor.name} with ${(client as any).name || client.constructor.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(err) });
                    await delay(delayMs);
                }
            }
        }

        throw new Error('unreachable');
    }

    textToImage<U extends Omit<TextToImageOptions<T>, 'prompt'>>(
        prompt: TextToImageOptions<T>['prompt'],
        modelOpts?: U,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: <T extends HTTPService>(client: T) => boolean;
        }
    ): Promise<DependsOnN<U>> {
        const requestOptions = execOpts?.requestOptions;

        this.logger.info(`Executing ${this.constructor.name} TextToImage Generation...`, { prompt, modelOpts, requestOptions });

        return this.withClient((client) => this._runTextToImage(client, { ...modelOpts, prompt }, requestOptions), execOpts) as any;
    }
    imageToImage<U extends Omit<ImageToImageOptions<T>, 'prompt' | 'image'>>(
        image: ImageToImageOptions<T>['image'],
        prompt: ImageToImageOptions<T>['prompt'],
        modelOpts?: U,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: <T extends HTTPService>(client: T) => boolean;
        }
    ): Promise<DependsOnN<U>> {
        const requestOptions = execOpts?.requestOptions;

        this.logger.info(`Executing ${this.constructor.name} ImageToImage Generation...`, { modelOpts, requestOptions });

        return this.withClient((client) => this._runImageToImage(client, { ...modelOpts, image, prompt }, requestOptions), execOpts) as any;
    }
    inpainting<U extends Omit<InpaintingOptions<T>, 'prompt' | 'image' | 'mask'>>(
        mask: InpaintingOptions<T>['mask'],
        image: InpaintingOptions<T>['image'],
        prompt: InpaintingOptions<T>['prompt'],
        modelOpts?: U,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: <T extends HTTPService>(client: T) => boolean;
        }
    ): Promise<DependsOnN<U>> {
        const requestOptions = execOpts?.requestOptions;

        this.logger.info(`Executing ${this.constructor.name} Inpainting Generation...`, { modelOpts, requestOptions });

        return this.withClient((client) => this._runInpainting(client, { ...modelOpts, image, mask, prompt }, requestOptions), execOpts) as any;
    }
    upscaling<U extends Omit<UpscalingOptions<T>, 'scale' | 'image'>>(
        image: UpscalingOptions<T>['image'],
        scale: UpscalingOptions<T>['scale'],
        modelOpts?: U,
        execOpts?: {
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: <T extends HTTPService>(client: T) => boolean;
        }
    ): Promise<DependsOnN<U>> {
        const requestOptions = execOpts?.requestOptions;

        this.logger.info(`Executing ${this.constructor.name} Upscaling Generation...`, { modelOpts, requestOptions });

        return this.withClient((client) => this._runUpscaling(client, { ...modelOpts, image, scale }, requestOptions), execOpts) as any;
    }

    protected getTextPrompt(cfg: TextToImageOptions<unknown>) {

        if (typeof cfg.prompt === 'string') {
            return this.parseTextPrompt(cfg.prompt).prompt;
        }

        if (Array.isArray(cfg.prompt)) {
            return cfg.prompt.filter((x) => x.weight >= 0).map((x) => x.prompt).join('\n');
        }

        return '';
    }

    protected getTextNegativePrompt(cfg: TextToImageOptions<unknown>) {
        if (typeof cfg.prompt === 'string') {
            return this.parseTextPrompt(cfg.prompt).negativePrompt;
        }

        if (Array.isArray(cfg.prompt)) {

            return cfg.prompt.filter((x) => x.weight < 0).map((x) => x.prompt).join('\n');
        }

        return undefined;
    }

    protected parseTextPrompt(text: string) {
        const [l1, l2, _l3] = text.split(/\r?\n/);

        if (l2 && l2.toLocaleLowerCase().startsWith('negative prompt:')) {

            return {
                prompt: l1.trim(),
                negativePrompt: l2.substring('negative prompt:'.length).trim(),
            };
        }

        return {
            prompt: text,
        };
    }

    parseAspectRatio(aspectRatio: string) {
        const [w, h] = aspectRatio.split(/[:x\*]/i).map((x) => parseFloat(x));

        return { w, h };
    }
}
