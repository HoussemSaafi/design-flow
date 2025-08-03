import { AssertionFailureError, AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractImageGenerationModel, BaseImageGenerationOptions, DependsOnN, TextToImageOptions } from "../base";
import { StabilityHTTP } from "../../../3rd-party";
import { SecretExposer } from "../../secrets";
import _ from "lodash";
import { injectable } from "tsyringe";
import { Logger } from "../../logger";

import { File } from 'undici';

export class WeightedPrompt extends AutoCastable {
    @Prop({
        required: true,
        validate: (x: string) => x.length > 0 && x.length <= 2000,
    })
    text!: string;

    @Prop()
    weight?: number;
}


export class StabilitySDModelOptions extends AutoCastable {
    @Prop({
        desc: `Height of the image in pixels. Must be in increments of 64 and pass the following validation:
    - For 768 engines: \
    589,824 ≤ height * width ≤ 1,048,576
    - All other engines: \
    262,144 ≤ height * width ≤ 1,048,576`,
        validate: (x: number) => x % 64 === 0,
    })
    height?: number;
    @Prop({
        desc: `Width of the image in pixels. Must be in increments of 64 and pass the following validation:
    - For 768 engines: \
    589,824 ≤ height * width ≤ 1,048,576
    - All other engines: \
    262,144 ≤ height * width ≤ 1,048,576`,
        validate: (x: number) => x % 64 === 0,
    })
    width?: number;

    @Prop({
        desc: `An array of text prompts to use for generation.`,
        arrayOf: WeightedPrompt,
        required: true,
        validateCollection: (x: WeightedPrompt[]) => x.length > 0,
    })
    text_prompts!: WeightedPrompt[];

    @Prop({
        desc: `How strictly the diffusion process adheres to the prompt text (higher values keep your image closer to your prompt)`,
        validate: (x: number) => x >= 0 && x <= 35,
    })
    cfg_scale?: number;

    @Prop({
    })
    clip_guidance_preset?: string;

    @Prop({
        desc: `Which sampler to use for the diffusion process. If this value is omitted we'll automatically select an appropriate sampler for you.`,
    })
    sampler?: string;

    @Prop({
        desc: `Number of images to generate`,
        validate: (x: number) => x >= 1 && x <= 10,
    })
    samples?: number;

    @Prop({
        desc: `Random noise seed (omit this option or use 0 for a random seed)`,
        validate: (x: number) => x >= 0 && x <= 4294967295,
    })
    seed?: number;

    @Prop({
        desc: `Number of diffusion steps to run`,
        validate: (x: number) => x >= 10 && x <= 150,
    })
    steps?: number;

    @Prop({
        desc: `Pass in a style preset to guide the image model towards a particular style. This list of style presets is subject to change.`,
    })
    style_preset?: string;

    @Prop({
        desc: `Extra parameters passed to the engine. These parameters are used for in-development or experimental features and may change without warning, so please use with caution.`
    })
    extras?: object;

    @Prop({
        desc: `Extra parameters passed to the engine. These parameters are used for in-development or experimental features and may change without warning, so please use with caution.`
    })
    init_image?: File;

    @Prop({
        desc: `Whether to use image_strength or step_schedule_* to control how much influence the init_image has on the result`,
    })
    init_image_mode?: string;

    @Prop({
        desc: `How much influence the init_image has on the diffusion process. Values close to 1 will yield images very similar to the init_image while values close to 0 will yield images wildly different than the init_image. The behavior of this is meant to mirror DreamStudio's "Image Strength" slider.

        This parameter is just an alternate way to set step_schedule_start, which is done via the calculation 1 - image_strength. For example, passing in an Image Strength of 35% (0.35) would result in a step_schedule_start of 0.65.`,

        validate: (x: number) => x >= 0 && x <= 1,
    })
    image_strength?: number;

    @Prop({
        desc: `Skips a proportion of the start of the diffusion steps, allowing the init_image to influence the final generated image. Lower values will result in more influence from the init_image, while higher values will result in more influence from the diffusion steps. (e.g. a value of 0 would simply return you the init_image, where a value of 1 would return you a completely different image.)`,
        validate: (x: number) => x >= 0 && x <= 1,
    })
    step_schedule_start?: number;

    @Prop({
        desc: `Skips a proportion of the end of the diffusion steps, allowing the init_image to influence the final generated image. Lower values will result in more influence from the init_image, while higher values will result in more influence from the diffusion steps.`,
        validate: (x: number) => x >= 0 && x <= 1,
    })
    step_schedule_end?: number;

    @Prop({
        desc: `For any given pixel, the mask determines the strength of generation on a linear scale. This parameter determines where to source the mask from:

        MASK_IMAGE_WHITE will use the white pixels of the mask_image as the mask, where white pixels are completely replaced and black pixels are unchanged
        MASK_IMAGE_BLACK will use the black pixels of the mask_image as the mask, where black pixels are completely replaced and white pixels are unchanged
        INIT_IMAGE_ALPHA will use the alpha channel of the init_image as the mask, where fully transparent pixels are completely replaced and fully opaque pixels are unchanged`,
    })
    mask_source?: string;

    @Prop({
        desc: `Optional grayscale mask that allows for influence over which pixels are eligible for diffusion and at what strength. Must be the same dimensions as the init_image. Use the mask_source option to specify whether the white or black pixels should be inpainted.`
    })
    mask_image?: File;
}

@injectable()
export class StabilitySD extends AbstractImageGenerationModel<StabilitySDModelOptions> {
    static override description = 'StableDiffusion 2.1 from Stability API';
    static override aliases = ['stable-diffusion-s', 'stable-diffusion-2-s', 'stable-diffusion-2.1-s', 'sd-s', 'sd2-s', 'sd2.1-s'];
    static override modelOptionsType = StabilitySDModelOptions;

    override clients: Array<StabilityHTTP> = [];

    logger = this.globalLogger.child({ class: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.clients = [
            new StabilityHTTP(this.secretExposer.STABILITY_AI_API_KEY),
        ];
        this.emit('ready');
    }

    // By GPT
    roundToNearestMultipleOf64(w: number, h: number) {
        // Calculate the aspect ratio
        const aspectRatio = w / h;

        // Round width and height to the nearest multiple of 64
        const roundedWidth = Math.round(w / 64) * 64;
        const roundedHeight = Math.round(h / 64) * 64;

        // Calculate the aspect ratio after rounding
        const roundedAspectRatio = roundedWidth / roundedHeight;

        // Adjust width or height to minimize aspect ratio change
        if (roundedAspectRatio > aspectRatio) {
            // Increase height
            const newHeight = roundedWidth / aspectRatio;
            const roundedNewHeight = Math.round(newHeight / 64) * 64;
            return { width: roundedWidth, height: roundedNewHeight };
        } else {
            // Increase width
            const newWidth = roundedHeight * aspectRatio;
            const roundedNewWidth = Math.round(newWidth / 64) * 64;
            return { width: roundedNewWidth, height: roundedHeight };
        }
    }

    getSize(opts: BaseImageGenerationOptions<any>) {
        const aspectRatioText = opts.aspectRatio || '1:1';
        let { w, h } = this.parseAspectRatio(aspectRatioText);
        const roughSize = opts.roughSize || 512;
        const unit = roughSize * roughSize / (w * h);
        w = Math.round(Math.sqrt(unit) * w);
        h = Math.round(Math.sqrt(unit) * h);

        const min = Math.min(w, h);
        const max = Math.max(w, h);

        let scaleFactor = 1;
        if (min < 64 && max > 1024) {
            throw new AssertionFailureError(`Unsupported aspect ratio ${aspectRatioText} for stable-diffusion`);
        } else if (min < 64) {
            scaleFactor = 64 / min;
        } else if (max > 1024) {
            scaleFactor = 1024 / max;
        }

        w = Math.round(w * scaleFactor);
        h = Math.round(h * scaleFactor);

        return this.roundToNearestMultipleOf64(w, h);
    }

    override async _runTextToImage<U extends TextToImageOptions<StabilitySDModelOptions>>(client: this['clients'][number], modelOpts: U, requestOptions?: HTTPServiceRequestOptions | undefined): Promise<DependsOnN<U>> {

        const size = this.getSize(modelOpts);

        const draftOptions = {
            text_prompts: typeof modelOpts.prompt === 'string' ? [{ text: modelOpts.prompt }] : modelOpts.prompt,
            cfg_scale: modelOpts.cfgScale,
            seed: modelOpts.seed,
            steps: modelOpts.steps,
            ...size,
            ...modelOpts?.modelSpecific,
            samples: modelOpts.n || 1,
        };

        const opts = (this.constructor as typeof StabilitySD).modelOptionsType.from(draftOptions);

        const r = await client.textToImage({
            ...opts,
            engine_id: Math.max(size.width, size.height) > 512 ? `stable-diffusion-768-v2-1` : `stable-diffusion-512-v2-1`
        }, requestOptions);

        const buffs = r.parsed.artifacts.map((x) => Buffer.from(x.base64!, 'base64'));

        return (opts.samples === 1 ? buffs[0] : buffs) as any;
    }
}

@injectable()
export class StabilitySDXL extends StabilitySD {
    static override description = 'StableDiffusion XL 1.0 from Stability API';
    static override aliases = ['stable-diffusion-xl-s', 'sdxl-s'];

    roundToNearestWhitelistedSize(w: number, h: number) {
        // List of whitelisted dimensions
        const whitelistedSizes = [
            { width: 1024, height: 1024 },
            { width: 1152, height: 896 },
            { width: 1216, height: 832 },
            { width: 1344, height: 768 },
            { width: 1536, height: 640 },
            { width: 640, height: 1536 },
            { width: 768, height: 1344 },
            { width: 832, height: 1216 },
            { width: 896, height: 1152 }
        ];

        // Calculate the target aspect ratio
        const targetAspectRatio = w / h;

        // Initial best match is the first size in the list
        let bestMatch = whitelistedSizes[0];
        let smallestDifference = Math.abs(bestMatch.width / bestMatch.height - targetAspectRatio);

        // Iterate over the whitelisted sizes
        for (let size of whitelistedSizes) {
            // Calculate the difference between the aspect ratios
            let difference = Math.abs(size.width / size.height - targetAspectRatio);

            // If this difference is smaller than the smallest difference found so far, update the best match
            if (difference < smallestDifference) {
                smallestDifference = difference;
                bestMatch = size;
            }
        }

        // Return the width and height of the best match
        return { width: bestMatch.width, height: bestMatch.height };
    }

    override getSize(opts: BaseImageGenerationOptions<any>) {
        const aspectRatioText = opts.aspectRatio || '1:1';
        let { w, h } = this.parseAspectRatio(aspectRatioText);
        const roughSize = opts.roughSize || 512;
        const unit = roughSize * roughSize / (w * h);
        w = Math.round(Math.sqrt(unit) * w);
        h = Math.round(Math.sqrt(unit) * h);

        return this.roundToNearestWhitelistedSize(w, h);
    }

    override async _runTextToImage<U extends TextToImageOptions<StabilitySDModelOptions>>(client: this['clients'][number], modelOpts: U, requestOptions?: HTTPServiceRequestOptions | undefined): Promise<DependsOnN<U>> {

        const size = this.getSize(modelOpts);

        const draftOptions = {
            text_prompts: typeof modelOpts.prompt === 'string' ? [{ text: modelOpts.prompt }] : modelOpts.prompt,
            cfg_scale: modelOpts.cfgScale,
            seed: modelOpts.seed,
            steps: modelOpts.steps,
            ...size,
            ...modelOpts?.modelSpecific,
            samples: modelOpts.n || 1,
        };

        const opts = (this.constructor as typeof StabilitySDXL).modelOptionsType.from(draftOptions);

        const r = await client.textToImage({
            ...opts,
            engine_id: `stable-diffusion-xl-1024-v1-0`,
        }, requestOptions);

        const buffs = r.parsed.artifacts.map((x) => Buffer.from(x.base64!, 'base64'));

        return (opts.samples === 1 ? buffs[0] : buffs) as any;
    }
}
