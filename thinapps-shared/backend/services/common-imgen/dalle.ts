import { AutoCastable, HTTPServiceRequestOptions, Prop } from "civkit";
import { AbstractImageGenerationModel, DependsOnN, TextToImageOptions } from "./base";
import { OpenAIHTTP } from "../../3rd-party";
import { SecretExposer } from "../secrets";
import _ from "lodash";
import { injectable } from "tsyringe";
import { Logger } from "../logger";
import { CanvasService } from "../canvas";


export class DALLEModelOptions extends AutoCastable {
    @Prop({
        desc: `A text description of the desired image(s). The maximum length is 1000 characters.`,
        validate: (x: string) => x.length <= 1000,
        required: true,
    })
    prompt!: string;

    @Prop({
        desc: `The image to edit. Must be a valid PNG file, less than 4MB, and square. If mask is not provided, image must have transparency, which will be used as the mask.`,
        // required: true,
    })
    image?: string;

    @Prop({
        desc: `The number of images to generate. Must be between 1 and 10.`,
        validate: (x: number) => x >= 1 && x <= 10,
    })
    n?: number;

    @Prop({
        desc: `The size of the generated images. Must be one of 256x256, 512x512, or 1024x1024`,
    })
    size?: '256x256' | '512x512' | '1024x1024';

    @Prop({
        desc: `The format in which the generated images are returned. Must be one of url or b64_json.`,
    })
    response_format?: 'url' | 'b64_json';

    @Prop({
        desc: `A unique identifier representing your end-user, which can help OpenAI to monitor and detect abuse. Learn more.`,
    })
    user?: string;
}

@injectable()
export class DALLE extends AbstractImageGenerationModel<DALLEModelOptions> {
    static override description = 'OpenAI DALLE Model';
    static override aliases = ['dalle', 'dalle2'];
    static override modelOptionsType = DALLEModelOptions;

    override clients: Array<OpenAIHTTP> = [];

    logger = this.globalLogger.child({ class: this.constructor.name });

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
        protected canvasService: CanvasService,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.clients = [
            new OpenAIHTTP(this.secretExposer.OPENAI_API_KEY),
        ];
        this.emit('ready');
    }

    getSize(roughSize: number) {
        if (roughSize <= 256) {
            return `256x256`;
        } else if (roughSize <= 512) {
            return `512x512`;
        } else {
            return `1024x1024`;
        }
    }

    override async _runTextToImage<U extends TextToImageOptions<DALLEModelOptions>>(
        client: this['clients'][number],
        modelOpts: U,
        requestOptions?: HTTPServiceRequestOptions
    ): Promise<DependsOnN<U>> {

        const opts = DALLEModelOptions.from({
            size: this.getSize(modelOpts.roughSize || 512),
            prompt: this.getTextPrompt(modelOpts),
            ...modelOpts.modelSpecific,
            response_format: 'b64_json',
            n: modelOpts.n || 1,
        });
        const r = await client.imagesGenerations(opts, requestOptions);

        const buffs = r.parsed.data.map((x) => Buffer.from(x.b64_json!, 'base64'));

        return (opts.n === 1 ? buffs[0] : buffs) as any;
    }
}
