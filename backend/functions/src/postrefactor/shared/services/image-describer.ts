import { AsyncService } from 'civkit';
import { singleton, container } from 'tsyringe';
import { CanvasService } from './canvas';
import { ImageCaptionService } from './image-caption';
import { Logger } from './logger';
import { Canvas, Image } from 'canvas';

export interface ImageCaption {
    x: number;
    y: number;
    name: string;
    width: number;
    height: number;
    caption: string;
}

@singleton()
export class ImageDescriberService extends AsyncService {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected canvasService: CanvasService,
        protected imageCaptionService: ImageCaptionService,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    async caption(img: Image | Canvas, question?: string) {
        this.logger.debug('Running simple BLIP2 captioning');
        const t0 = Date.now();

        const resized = this.canvasService.fitImageToSquareBox(img, 384);
        const dataUrl = await this.canvasService.canvasToDataUrl(resized);


        const p = await this.imageCaptionService.withBLIP2Provider((worker) => worker(dataUrl, question));
        this.logger.debug(`Simple BLIP2 captioning completed in ${Date.now() - t0}ms`);

        return p;
    }

    async caption2x2(img: Image | Canvas) {
        this.logger.debug('Running 2x2 captioning');
        const t0 = Date.now();

        const halfWidth = Math.floor(img.width / 2);
        const halfHeight = Math.floor(img.height / 2);

        const twoByTwoPatches: ImageCaption[] = [
            { x: 0, y: 0, name: 'original', width: img.width, height: img.height, caption: '' },
            { x: halfWidth / 2, y: halfHeight / 2, name: 'center', width: halfWidth, height: halfHeight, caption: '' },
            { x: 0, y: 0, name: 'topLeft', width: halfWidth, height: halfHeight, caption: '' },
            { x: halfWidth, y: 0, name: 'topRight', width: halfWidth, height: halfHeight, caption: '' },
            { x: 0, y: halfHeight, name: 'bottomLeft', width: halfWidth, height: halfHeight, caption: '' },
            { x: halfWidth, y: halfHeight, name: 'bottomRight', width: halfWidth, height: halfHeight, caption: '' },
        ];

        const captionPromises = twoByTwoPatches.map(async (x) => {
            const cropped = this.canvasService.corpImage(img, x.x, x.y, x.width, x.height);
            const resized = this.canvasService.fitImageToSquareBox(cropped, 384);
            const dataUrl = await this.canvasService.canvasToDataUrl(resized);

            const p = await this.imageCaptionService.withBLIP2Provider((worker) => worker(dataUrl, undefined)).catch((err) => {
                this.logger.warn('Failed to caption image', { err, patch: x });
            });
            if (p) {
                x.caption = p;
            }

            return p;
        });

        await Promise.allSettled(captionPromises);

        this.logger.debug(`2x2 captioning completed in ${Date.now() - t0}ms`);

        return twoByTwoPatches;
    }

    async caption3x3(img: Image | Canvas) {
        this.logger.debug('Running 3x3 captioning');
        const t0 = Date.now();

        const halfWidth = Math.floor(img.width / 2);
        const halfHeight = Math.floor(img.height / 2);

        const thirdWidth = Math.floor(img.width / 3);
        const thirdHeight = Math.floor(img.height / 3);

        const threeByThreePatches: ImageCaption[] = [
            { x: 0, y: 0, name: 'original', width: img.width, height: img.height, caption: '' },
            { x: halfWidth / 2, y: halfHeight / 2, name: 'center', width: halfWidth, height: halfHeight, caption: '' },
            { x: 0, y: 0, name: 'northWest', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: thirdWidth, y: 0, name: 'north', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: 2 * thirdWidth, y: 0, name: 'northEast', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: 0, y: thirdHeight, name: 'west', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: 2 * thirdWidth, y: thirdHeight, name: 'east', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: 0, y: 2 * thirdHeight, name: 'southWest', width: thirdWidth, height: thirdHeight, caption: '' },
            { x: thirdWidth, y: 2 * thirdHeight, name: 'south', width: thirdWidth, height: thirdHeight, caption: '' },
            {
                x: 2 * thirdWidth, y: 2 * thirdHeight, name: 'southEast', width: thirdWidth,
                height: thirdHeight, caption: ''
            },
        ];

        const captionPromises = threeByThreePatches.map(async (x) => {
            const cropped = this.canvasService.corpImage(img, x.x, x.y, x.width, x.height);
            const resized = this.canvasService.fitImageToSquareBox(cropped, 384);
            const dataUrl = await this.canvasService.canvasToDataUrl(resized);

            const p = await this.imageCaptionService.withBLIP2Provider((worker) => worker(dataUrl, undefined)).catch((err) => {
                this.logger.warn('Failed to caption image', { err, patch: x });
            });
            if (p) {
                x.caption = p;
            }

            return p;
        });

        await Promise.allSettled(captionPromises);

        this.logger.debug(`3x3 captioning completed in ${Date.now() - t0}ms`);

        return threeByThreePatches;
    }

    async azureDenseCaption(img: Image | Canvas) {
        this.logger.debug('Running Azure Dense Captions');
        const t0 = Date.now();
        const resized = this.canvasService.fitImageToSquareBox(img, 1080);

        const r = await this.imageCaptionService.withAzureCognitiveProvider(async (provider) => {
            return provider.denseCaptions('image/png', await this.canvasService.canvasToBuffer(resized));
        }, { delayFactor: 0.5 });

        this.logger.debug(`Azure Dense Captions completed. ${r.length} captions retrieved in ${Date.now() - t0}ms.`);

        const captionIdx = new Map<string, typeof r[0]>();

        for (const x of r) {
            const indexed = captionIdx.get(x.text);
            if (indexed && indexed.confidence >= x.confidence) {
                continue;
            }
            captionIdx.set(x.text, x);
        }

        return {
            values: Array.from(captionIdx.values()),
            width: resized.width,
            height: resized.height,
        };
    }

    async azureOcr(img: Image | Canvas) {
        this.logger.debug('Running Azure Read');
        const t0 = Date.now();
        const resized = this.canvasService.fitImageToSquareBox(img, 1080);

        const r = await this.imageCaptionService.withAzureCognitiveProvider(async (provider) => {
            return provider.ocr('image/png', await this.canvasService.canvasToBuffer(resized));
        }, { delayFactor: 0.5 });

        this.logger.debug(`Azure Read completed. ${r.length} pages retrieved in ${Date.now() - t0}ms.`);

        return {
            values: r,
            width: resized.width,
            height: resized.height,
        };
    }

    async captionAfterAzureDense(img: Image | Canvas, azureCaptions: Awaited<ReturnType<this['azureDenseCaption']>>) {
        this.logger.debug(`Running captions on top of Azure Dense Captions results: ${azureCaptions.values.length} shards.`);
        const t0 = Date.now();
        const rescaleFactor = azureCaptions.width / img.width;
        let nModified = 0;
        const captionPromises = azureCaptions.values.map(async (x) => {

            const cropped = this.canvasService.corpImage(img,
                Math.floor(x.boundingBox.x / rescaleFactor),
                Math.floor(x.boundingBox.y / rescaleFactor),
                Math.ceil(x.boundingBox.w / rescaleFactor),
                Math.ceil(x.boundingBox.h / rescaleFactor),
            );
            const resized = this.canvasService.fitImageToSquareBox(cropped, 384);
            const dataUrl = await this.canvasService.canvasToDataUrl(resized);

            const p = await this.imageCaptionService.withBLIP2Provider((worker) => worker(dataUrl, undefined))
                .catch((err) => {
                    this.logger.warn('Failed to caption image', { err, patch: x });
                });

            if (!p) {
                return x.text;
            }

            if (x.text && x.text.includes(p)) {
                return x.text;
            }

            x.text = p;
            nModified += 1;

            return p;

        });

        await Promise.allSettled(captionPromises);
        this.logger.debug(`Captions on top of Azure Dense Captions results completed. ${nModified}/${azureCaptions.values.length} modified in ${Date.now() - t0}ms.`);

        return azureCaptions;
    }
}

const instance = container.resolve(ImageDescriberService);
export default instance;