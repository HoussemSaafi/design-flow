import { AssertionFailureError } from "civkit";
import { BaseImageGenerationOptions } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSD } from './stable-diffusion';


@injectable()
export class ReplicateDreamShaper extends ReplicateSD {
    static override description = 'DreamShaper v1 from Replicate';
    static override aliases = [
        'dreamshaper-v1', 'dreamshaper-v1-r',
    ];

    // https://replicate.com/cjwbw/dreamshaper
    static override replicateModel: string = 'ed6d8bee9a278b0d7125872bddfb9dd3fc4c401426ad634d8246a660e387475b';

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
export class ReplicateDreamShaperV6 extends ReplicateDreamShaper {
    static override description = 'DreamShaper v6 from Replicate';
    static override aliases = [
        'dreamshaper-v6', 'dreamshaper-v6-r',
    ];

    // https://replicate.com/mcai/dreamshaper-v6/versions
    static override replicateModel: string = '8b0deb0306a54dec7c6e5c955b83320f5d8b7fc659769667e0e71e56d0f488ed';
}

@injectable()
export class ReplicateDreamShaperV7 extends ReplicateDreamShaper {
    static override description = 'DreamShaper v7 from Replicate';
    static override aliases = [
        'dreamshaper-v7', 'dreamshaper-v7-r', 'dreamshaper',
    ];

    // https://replicate.com/prompthero/dreamshaper/versions
    static override replicateModel: string = '6197db9cdf865a7349acaf20a7d20fe657d9c04cc0c478ec2b23565542715b95';
}

@injectable()
export class ReplicateDreamShaperV8 extends ReplicateDreamShaper {
    static override description = 'DreamShaper v8 from Replicate';
    static override aliases = [
        'dreamshaper-v8', 'dreamshaper-v8-r',
    ];

    // https://replicate.com/pagebrain/dreamshaper-v8/versions
    static override replicateModel: string = '6cb38fe374c4fd4d5bb6a18dcdd71b08512f25bbf1753f8db4bb22f1d5fea9be';
}
