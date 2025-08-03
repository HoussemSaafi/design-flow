import { AssertionFailureError, AutoCastable, DownstreamServiceFailureError, Prop } from "civkit";
import { AbstractImageGenerationModel, BaseImageGenerationOptions, DependsOnN, TextToImageOptions } from "./base";
import { ReplicateHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { injectable } from "tsyringe";
import { Logger } from "../logger";

export class ReplicateKandinskyOptions extends AutoCastable {

    @Prop({
        desc: `Height must be one of the following: 256, 288, 432, 512, 576, 768, 1024`,
    })
    height?: number;

    @Prop({
        desc: `Width must be one of the following: 256, 288, 432, 512, 576, 768, 1024`,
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
        desc: `Number of denoising steps`,
        validate: (x: number) => x >= 1 && x <= 500,
    })
    num_inference_steps?: number;

    @Prop({
        desc: `Number of denoising steps for priors`,
        validate: (x: number) => x >= 1 && x <= 500,
    })
    num_inference_steps_prior?: number;
}

@injectable()
export class ReplicateKandinsky extends AbstractImageGenerationModel<ReplicateKandinskyOptions> {
    static override description = 'Kandinsky 2.2 from Replicate';
    static override aliases = [
        'kandinsky', 'kandinsky-2.2', 'kandinsky-r', 'kandinsky-2.2-r'
    ];
    static override modelOptionsType = ReplicateKandinskyOptions;

    // https://replicate.com/ai-forever/kandinsky-2.2/versions
    static replicateModel: string = 'ea1addaab376f4dc227f5368bbd8eff901820fd1cc14ed8cad63b29249e9d463';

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
    roundToNearestAllowedValue(value: number, allowedSizes: number[] = [256, 288, 432, 512, 576, 768, 1024]): number {
        let bestMatch = allowedSizes[0];
        let smallestDifference = Math.abs(bestMatch - value);

        // Iterate over the allowed sizes
        for (let size of allowedSizes) {
            // Calculate the difference between the current size and the target value
            let difference = Math.abs(size - value);

            // If this difference is smaller than the smallest difference found so far, update the best match
            if (difference < smallestDifference) {
                smallestDifference = difference;
                bestMatch = size;
            }
        }
        return bestMatch;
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
        if (min < 256 && max > 1024) {
            throw new AssertionFailureError(`Unsupported aspect ratio ${aspectRatioText}`);
        } else if (min < 256) {
            scaleFactor = 256 / min;
        } else if (max > 1024) {
            scaleFactor = 1024 / max;
        }

        w = Math.round(w * scaleFactor);
        h = Math.round(h * scaleFactor);

        return { width: this.roundToNearestAllowedValue(w), height: this.roundToNearestAllowedValue(h) };
    }

    protected _patchOpts(opts: ReplicateKandinskyOptions) {
        return opts;
    }

    override async _runTextToImage<U extends TextToImageOptions<ReplicateKandinskyOptions>>(client: this['clients'][number], modelOpts: U): Promise<DependsOnN<U>> {

        const size = this.getSize(modelOpts);

        const draftOptions = {
            seed: modelOpts.seed,
            num_inference_steps: modelOpts.steps,
            prompt: this.getTextPrompt(modelOpts),
            negative_prompt: this.getTextNegativePrompt(modelOpts),
            ...size,
            ...modelOpts?.modelSpecific,
            num_outputs: modelOpts.n || 1,
        };

        const opts = (this.constructor as typeof ReplicateKandinsky).modelOptionsType.from(draftOptions);

        const replicatePrediction = await client.createPrediction(
            (this.constructor as typeof ReplicateKandinsky).replicateModel,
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
