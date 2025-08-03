import { AssertionFailureError } from "civkit";
import { BaseImageGenerationOptions } from "./base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSD } from './stable-diffusion';


@injectable()
export class ReplicateDeliberateV2 extends ReplicateSD {
    static override description = 'Deliberate v2 from Replicate';
    static override aliases = [
        'deliberate-v2', 'deliberate-v2-r',
    ];

    // https://replicate.com/mcai/deliberate-v2/versions
    static override replicateModel: string = '8e6663822bbbc982648e3c34214cf42d29fe421b2620cc33d8bda767fc57fe5a';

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
export class ReplicateDeliberateV3 extends ReplicateDeliberateV2 {
    static override description = 'Deliberate v3 from Replicate';
    static override aliases = [
        'deliberate-v3', 'deliberate-v3-r', 'deliberate'
    ];

    // https://replicate.com/pagebrain/deliberate-v3/versions
    static override replicateModel: string = '1851b62340ae657f05f8b8c8a020e3f9a46efde9fe80f273eef026c0003252ac';

}
