import { AssertionFailureError, AutoCastable, DownstreamServiceFailureError, Prop } from "civkit";
import { AbstractImageGenerationModel, BaseImageGenerationOptions, DependsOnN, TextToImageOptions } from "../base";
import { ReplicateHTTP } from "../../../3rd-party";
import { SecretExposer } from "../../secrets";
import _ from "lodash";
import { injectable } from "tsyringe";
import { Logger } from "../../logger";

import { File } from 'undici';

export class ReplicateSDModelOptions extends AutoCastable {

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
        desc: `A text description of the desired image(s).`,
    })
    prompt!: string;

    @Prop({
        desc: `A text description of the desired image(s).`,
    })
    negative_prompt?: string;

    @Prop({
        desc: `How strictly the diffusion process adheres to the prompt text (higher values keep your image closer to your prompt)`,
        validate: (x: number) => x >= 0 && x <= 20,
    })
    guidance_scale?: number;

    @Prop({
        desc: `Which sampler to use for the diffusion process. If this value is omitted we'll automatically select an appropriate sampler for you.`,
    })
    scheduler?: string;

    @Prop({
        desc: `Number of images to generate`,
        validate: (x: number) => x >= 1 && x <= 4,
    })
    num_outputs?: number;

    @Prop({
        desc: `Random noise seed (omit this option or use 0 for a random seed)`,
        validate: (x: number) => x >= 0 && x <= 4294967295,
    })
    seed?: number;

    @Prop({
        desc: `Number of diffusion steps to run`,
        validate: (x: number) => x >= 1 && x <= 500,
    })
    num_inference_steps?: number;

    @Prop({
        desc: `Input image for img2img or inpaint mode`
    })
    image?: File;

    @Prop({
        desc: `Mask image for img2img or inpaint mode`
    })
    mask?: File;

    @Prop({
        desc: `Prompt strength when using init image. 1.0 corresponds to full destruction of information in init image`,
        validate: (x: number) => x > 0 && x <= 1,
    })
    prompt_strength?: number;
}

@injectable()
export class ReplicateSD extends AbstractImageGenerationModel<ReplicateSDModelOptions> {
    static override description = 'StableDiffusion 2.1 from Replicate';
    static override aliases = [
        'stable-diffusion-r', 'stable-diffusion-2-r', 'stable-diffusion-2.1-r',
        'sd-r', 'sd2-r', 'sd2.1-r'
    ];
    static override modelOptionsType = ReplicateSDModelOptions;

    // https://replicate.com/stability-ai/stable-diffusion/versions
    static replicateModel: string = 'ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4';

    override clients: Array<ReplicateHTTP> = [];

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
            new ReplicateHTTP(this.secretExposer.REPLICATE_API_KEY),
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

    protected _patchOpts(opts: ReplicateSDModelOptions) {
        return opts;
    }

    override async _runTextToImage<U extends TextToImageOptions<ReplicateSDModelOptions>>(client: this['clients'][number], modelOpts: U): Promise<DependsOnN<U>> {

        const size = this.getSize(modelOpts);

        const draftOptions = {
            seed: modelOpts.seed,
            num_inference_steps: modelOpts.steps,
            prompt: this.getTextPrompt(modelOpts),
            negative_prompt: this.getTextNegativePrompt(modelOpts),
            guidance_scale: modelOpts.cfgScale,
            ...size,
            ...modelOpts?.modelSpecific,
            num_outputs: modelOpts.n || 1,
        };

        const opts = (this.constructor as typeof ReplicateSD).modelOptionsType.from(draftOptions);

        // https://replicate.com/stability-ai/stable-diffusion/versions
        const replicatePrediction = await client.createPrediction(
            (this.constructor as typeof ReplicateSD).replicateModel,
            this._patchOpts(opts)
        );

        const predictionId = (await replicatePrediction).data.id;

        const r = await client.pollPrediction(predictionId);

        if (!r.output.length) {
            throw new DownstreamServiceFailureError(`No output from ${this.constructor.name} by ${client.name}`);
        }
        this.logger.debug(`${r.output?.length} images from ${this.constructor.name} by ${client.name}`);

        const buffs = await Promise.all(r.output.map(async (x: string) => {
            const res = await fetch(x);

            return Buffer.from((await res.arrayBuffer()));
        }));


        return (opts.num_outputs === 1 ? buffs[0] : buffs) as any;
    }

}


export class ReplicateSDXLModelOptions extends ReplicateSDModelOptions {

    @Prop({
        desc: `Prompt strength when using img2img / inpaint. 1.0 corresponds to full destruction of information in image`,
        validate: (x: number) => x > 0 && x <= 1,
    })
    override prompt_strength?: number;

    @Prop({
        desc: `Which refine style to use
    Allowed values:no_refiner, expert_ensemble_refiner, base_image_refiner
    Default value: no_refiner`,
    })
    refine?: string;

    @Prop({
        desc: `For expert_ensemble_refiner, the fraction of noise to use, between 0 and 1, defaults to 0.8`,
        validate: (x: number) => x > 0 && x <= 1,
    })
    high_noise_frac?: number;

    @Prop({
        desc: `For base_image_refiner, the number of steps to refine, defaults to num_inference_steps`,
        validate: (x: number) => x >= 0,
    })
    refine_steps?: number;

    @Prop({
        desc: `Applies a watermark to enable determining if an image is generated in downstream applications. If you have other provisions for generating or deploying images safely, you can use this to disable watermarking.`,
    })
    apply_watermark?: boolean;

    @Prop({
        desc: `LoRA additive scale. Only applicable on trained models.`,
        validate: (x: number) => x >= 0 && x <= 1,
    })
    lora_scale?: number;
}

@injectable()
export class ReplicateSDXL extends AbstractImageGenerationModel<ReplicateSDXLModelOptions> {
    static override description = 'StableDiffusionXL 1.0 from Replicate';
    static override aliases = [
        'stable-diffusion-xl-r',
        'sdxl-r', 'sdxl-1.0-r',
    ];
    static override modelOptionsType = ReplicateSDXLModelOptions;

    override clients: Array<ReplicateHTTP> = [];

    logger = this.globalLogger.child({ class: this.constructor.name });

    // https://replicate.com/stability-ai/sdxl/versions
    static replicateModel: string = '8beff3369e81422112d93b89ca01426147de542cd4684c244b673b105188fe5f';

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.clients = [
            new ReplicateHTTP(this.secretExposer.REPLICATE_API_KEY),
        ];
        this.emit('ready');
    }

    // By GPT
    roundToNearestMultipleOf8(w: number, h: number) {
        // Calculate the aspect ratio
        const aspectRatio = w / h;

        // Round width and height to the nearest multiple of 8
        const roundedWidth = Math.round(w / 8) * 8;
        const roundedHeight = Math.round(h / 8) * 8;

        // Calculate the aspect ratio after rounding
        const roundedAspectRatio = roundedWidth / roundedHeight;

        // Adjust width or height to minimize aspect ratio change
        if (roundedAspectRatio > aspectRatio) {
            // Increase height
            const newHeight = roundedWidth / aspectRatio;
            const roundedNewHeight = Math.round(newHeight / 8) * 8;
            return { width: roundedWidth, height: roundedNewHeight };
        } else {
            // Increase width
            const newWidth = roundedHeight * aspectRatio;
            const roundedNewWidth = Math.round(newWidth / 8) * 8;
            return { width: roundedNewWidth, height: roundedHeight };
        }
    }

    getSize(opts: BaseImageGenerationOptions<any>) {
        const aspectRatioText = opts.aspectRatio || '1:1';
        let { w, h } = this.parseAspectRatio(aspectRatioText);
        const roughSize = opts.roughSize || 1024;
        const unit = roughSize * roughSize / (w * h);
        w = Math.round(Math.sqrt(unit) * w);
        h = Math.round(Math.sqrt(unit) * h);

        return this.roundToNearestMultipleOf8(w, h);
    }

    protected _patchOpts(opts: ReplicateSDXLModelOptions) {
        return opts;
    }

    override async _runTextToImage<U extends TextToImageOptions<ReplicateSDModelOptions>>(client: this['clients'][number], modelOpts: U): Promise<DependsOnN<U>> {

        const size = this.getSize(modelOpts);

        const draftOptions = {
            seed: modelOpts.seed,
            num_inference_steps: modelOpts.steps,
            prompt: this.getTextPrompt(modelOpts),
            negative_prompt: this.getTextNegativePrompt(modelOpts),
            guidance_scale: modelOpts.cfgScale,
            ...size,
            ...modelOpts?.modelSpecific,
            num_outputs: modelOpts.n || 1,
        };

        const opts = (this.constructor as typeof ReplicateSDXL).modelOptionsType.from(draftOptions);

        // https://replicate.com/stability-ai/sdxl/versions
        const replicatePrediction = await client.createPrediction(
            (this.constructor as typeof ReplicateSDXL).replicateModel,
            this._patchOpts(opts)
        );

        const predictionId = (await replicatePrediction).data.id;

        const r = await client.pollPrediction(predictionId);

        if (!r.output.length) {
            throw new DownstreamServiceFailureError(`No output from ${this.constructor.name} by ${client.name}`);
        }
        this.logger.debug(`${r.output?.length} images from ${this.constructor.name} by ${client.name}`);

        const buffs = await Promise.all(r.output.map(async (x: string) => {
            const res = await fetch(x);

            return Buffer.from((await res.arrayBuffer()));
        }));

        return (opts.num_outputs === 1 ? buffs[0] : buffs) as any;
    }

}
