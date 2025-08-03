import { AssertionFailureError, Prop } from "civkit";
import { BaseImageGenerationOptions } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSD, ReplicateSDModelOptions } from './stable-diffusion';

export class OpenJourneyModelOptions extends ReplicateSDModelOptions {


    @Prop({
        desc: `Height must be one of the following: 128, 256, 384, 448, 512, 576, 640, 704, 768, 832, 896, 960, 1024`,
    })
    override height?: number;

    @Prop({
        desc: `Width must be one of the following: 128, 256, 384, 448, 512, 576, 640, 704, 768, 832, 896, 960, 1024`,
    })
    override width?: number;

    @Prop({
        desc: `Number of images to generate`,
        validate: (x: number) => x >= 1 && x <= 10,
    })
    override num_outputs?: number;

}

@injectable()
export class ReplicateOpenJourney extends ReplicateSD {
    static override description = 'OpenJourney from Replicate';
    static override aliases = [
        'openjourney-r', 'openjourney', 'midjourney', 'mj-r'
    ];
    static override modelOptionsType = OpenJourneyModelOptions;

    // https://replicate.com/prompthero/openjourney/versions
    static override replicateModel: string = 'ad59ca21177f9e217b9075e7300cf6e14f7e5b4505b87b9689dbd866e9768969';

    // By GPT
    roundToNearestAllowedValue(value: number, allowedSizes: number[] = [128, 256, 384, 448, 512, 576, 640, 704, 768, 832, 896, 960, 1024]): number {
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

    override getSize(opts: BaseImageGenerationOptions<any>) {
        const aspectRatioText = opts.aspectRatio || '1:1';
        let { w, h } = this.parseAspectRatio(aspectRatioText);
        const roughSize = opts.roughSize || 512;
        const unit = roughSize * roughSize / (w * h);
        w = Math.round(Math.sqrt(unit) * w);
        h = Math.round(Math.sqrt(unit) * h);

        const min = Math.min(w, h);
        const max = Math.max(w, h);

        let scaleFactor = 1;
        if (min < 128 && max > 1024) {
            throw new AssertionFailureError(`Unsupported aspect ratio ${aspectRatioText}`);
        } else if (min < 128) {
            scaleFactor = 128 / min;
        } else if (max > 1024) {
            scaleFactor = 1024 / max;
        }

        w = Math.round(w * scaleFactor);
        h = Math.round(h * scaleFactor);

        return { width: this.roundToNearestAllowedValue(w), height: this.roundToNearestAllowedValue(h) };
    }

    protected override _patchOpts(opts: ReplicateSDModelOptions) {

        if (opts.prompt && !opts.prompt.startsWith('mdjrny-v4 style')) {
            opts.prompt = `mdjrny-v4 style ${opts.prompt}`;
        }

        return opts;
    }

}
