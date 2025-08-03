import { AssertionFailureError } from "civkit";
import { BaseImageGenerationOptions } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSD } from './stable-diffusion';


@injectable()
export class ReplicateAbsoluteReality extends ReplicateSD {
    static override description = 'absolutereality-v1.0 from Replicate';
    static override aliases = [
        'absolutereality-v1.0', 'absolutereality-v1.0-r',
    ];

    // https://replicate.com/mcai/absolutebeauty-v1.0/versions
    static override replicateModel: string = 'd6558ad723d87f42923b40354489aac67e7d893a7c5f8a88c1c393d2be4fbcdb';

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
}

@injectable()
export class ReplicateAbsoluteReality18 extends ReplicateAbsoluteReality {
    static override description = 'Deliberate v3 from Replicate';
    static override aliases = [
        'absolutereality-v1.8', 'absolutereality-v1.8-r', 'absolutereality'
    ];

    // https://replicate.com/pagebrain/absolutereality-v1-8-1
    static override replicateModel: string = '1c9d76b62790e891aefc6c015e576a2ba27ddb08d013936a4e6d205210e2e332';

}
