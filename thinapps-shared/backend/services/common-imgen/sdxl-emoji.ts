import _ from "lodash";
import { injectable } from "tsyringe";
import { ReplicateSDXL, ReplicateSDXLModelOptions } from './stable-diffusion';


@injectable()
export class SDXLEmoji extends ReplicateSDXL {
    static override description = 'SDXL LORA emoji from Replicate';
    static override aliases = [
        'sdxl-emoji',
    ];

    // https://replicate.com/fofr/sdxl-emoji/versions
    static override replicateModel: string = 'fofr/sdxl-emoji';

    protected override  _patchOpts(opts: ReplicateSDXLModelOptions) {

        if (opts.prompt) {
            opts.prompt = `A TOK emoji of ${opts.prompt}`;
        }

        return opts;
    }

}
