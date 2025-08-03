import { AsyncService, HTTPService, HTTPServiceRequestOptions } from 'civkit';

import { container, singleton } from 'tsyringe';
import { readdirSync } from 'fs';
import _ from 'lodash';

import { Logger } from '../logger';
import { AbstractImageGenerationModel, DependsOnN, ImageToImageOptions, InpaintingOptions, TextToImageOptions, UpscalingOptions } from './base';

function loadModulesDynamically(path: string) {
    const moduleDir = readdirSync(path,
        { withFileTypes: true, encoding: 'utf-8' });

    const modules = moduleDir.filter((x) => x.isFile() && x.name.endsWith('.js') || x.isDirectory()).map((x) => x.name);

    const apiClasses: (typeof AbstractImageGenerationModel<unknown>)[] = [];

    for (const m of modules) {
        try {
            // if (process.env.hasOwnProperty(`IMGEN_DISABLE_${m.toUpperCase()}`)) {
            //     continue;
            // }

            // FIXME: Does not work with esm
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const mod = require(`${path}/${m}`);

            for (const [_k, v] of Object.entries<Function>(mod)) {
                if (v.prototype instanceof AbstractImageGenerationModel) {
                    apiClasses.push(v as any);
                }
            }
        } catch (err) {
            // ignore
            console.warn(`Failed to load module ${m}`, err);
        }
    }

    return apiClasses;
}


@singleton()
export class ImgGenManager extends AsyncService {
    modelClasses: (typeof AbstractImageGenerationModel<unknown>)[];

    modelMap: Record<string, AbstractImageGenerationModel<unknown>> = {};
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
    ) {
        super(...arguments);

        this.modelClasses = loadModulesDynamically(__dirname);

        const instances: AsyncService[] = [];
        for (const x of this.modelClasses) {
            const instance: AbstractImageGenerationModel<unknown> = container.resolve(x as any);
            const names = _.uniq([x.name, x.name.toLowerCase(), ...(x.aliases || [])]);

            for (const n of names) {
                this.modelMap[n] = instance;
            }

            instances.push(instance);
        }

        this.dependsOn(...instances);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    getModel(name: string) {
        const mdl = this.modelMap[name];
        if (!mdl) {
            throw new Error(`Model not found: ${name}`);
        }

        return mdl;
    }
    hasModel(name: string) {
        return Boolean(this.modelMap[name]);
    }

    textToImage<U extends Omit<TextToImageOptions<T>, 'prompt'>, T>(
        model: string,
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
        return this.getModel(model).textToImage(prompt, modelOpts, execOpts);
    }
    imageToImage<U extends Omit<ImageToImageOptions<T>, 'prompt' | 'image'>, T>(
        model: string,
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
        return this.getModel(model).imageToImage(image, prompt, modelOpts, execOpts);
    }
    inpainting<U extends Omit<InpaintingOptions<T>, 'prompt' | 'image' | 'mask'>, T>(
        model: string,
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
        return this.getModel(model).inpainting(mask, image, prompt, modelOpts, execOpts);
    };
    upscaling<U extends Omit<UpscalingOptions<T>, 'scale' | 'image'>, T>(
        model: string,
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
        return this.getModel(model).upscaling(image, scale, modelOpts, execOpts);
    }

}

const instance = container.resolve(ImgGenManager);

export default instance;
