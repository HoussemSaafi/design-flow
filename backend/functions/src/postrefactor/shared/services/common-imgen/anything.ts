import { AssertionFailureError } from "civkit";
import { BaseImageGenerationOptions } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSD } from './stable-diffusion';

@injectable()
export class ReplicateAnythingV3 extends ReplicateSD {
    static override description = 'Anything v3 from Replicate';
    static override aliases = [
        'anything-v3', 'anything-v3-r', 'anything'
    ];

    // https://replicate.com/cjwbw/anything-v3-better-vae/versions
    static override replicateModel: string = '09a5805203f4c12da649ec1923bb7729517ca25fcac790e640eaa9ed66573b65';

    // By GPT
    roundToNearestAllowedValue(value: number, allowedSizes: number[] = [128, 256, 512, 640, 768, 896, 1024]): number {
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

}
