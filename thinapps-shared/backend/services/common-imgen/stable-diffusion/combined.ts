import { AutoCastable, HTTPServiceRequestOptions } from "civkit";
import { AbstractImageGenerationModel, DependsOnN, TextToImageOptions } from "../base";
import _ from "lodash";
import { injectable } from "tsyringe";
import { Logger } from "../../logger";
import { ReplicateSD, ReplicateSDXL } from "./replicate";
import { StabilitySD, StabilitySDXL } from "./stability";


@injectable()
export class StableDiffusion extends AbstractImageGenerationModel<unknown> {
    static override description = 'StableDiffusion 2.1 from multiple sources';
    static override aliases = ['stable-diffusion', 'stable-diffusion-2.1', 'sd', 'sd2', 'sd2.1'];
    static override modelOptionsType = AutoCastable;

    override clients = [this.stabilitySD, this.replicateSD];

    logger = this.globalLogger.child({ class: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected replicateSD: ReplicateSD,
        protected stabilitySD: StabilitySD,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.emit('ready');
    }

    override async _runTextToImage<U extends TextToImageOptions<unknown>>(client: this['clients'][number], modelOpts: U, requestOptions?: HTTPServiceRequestOptions | undefined): Promise<DependsOnN<U>> {
        return (client as AbstractImageGenerationModel).textToImage(modelOpts.prompt, modelOpts, { requestOptions });
    }
}

@injectable()
export class SDXL extends AbstractImageGenerationModel<unknown> {
    static override description = 'StableDiffusion XL 1.0 from multiple sources';
    static override aliases = ['stable-diffusion-xl', 'stable-diffusion-xl-1.0', 'sdxl'];
    static override modelOptionsType = AutoCastable;

    override clients = [this.stabilitySDXL, this.replicateSDXL];

    logger = this.globalLogger.child({ class: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected replicateSDXL: ReplicateSDXL,
        protected stabilitySDXL: StabilitySDXL,
    ) {
        super(...arguments);

        this.clients.push(this.replicateSDXL, this.stabilitySDXL);
    }

    override async init() {
        await this.dependencyReady();
        this.emit('ready');
    }

    override async _runTextToImage<U extends TextToImageOptions<unknown>>(client: this['clients'][number], modelOpts: U, requestOptions?: HTTPServiceRequestOptions | undefined): Promise<DependsOnN<U>> {

        return (client as AbstractImageGenerationModel).textToImage(modelOpts.prompt, modelOpts, { requestOptions });
    }
}
