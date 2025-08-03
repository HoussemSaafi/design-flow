import { singleton, container } from 'tsyringe';
import { AsyncService, ParamValidationError, SubmittedDataMalformedError, downloadFile } from 'civkit';
import fsp from 'fs/promises';

import canvas from 'canvas';

import { Logger } from './logger';
import { TempFileManager } from './temp';

@singleton()
export class CanvasService extends AsyncService {

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected temp: TempFileManager,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    async loadImage(uri: string | Buffer) {
        if (Buffer.isBuffer(uri) || uri.startsWith('data:')) {
            // this.logger.debug('Loading image from dataUri');
            const theImage = await canvas.loadImage(uri);
            // this.logger.debug('Load complete');

            return theImage;
        }
        this.logger.debug(`Downloading image from url: ${uri}`, { uri });
        const t0 = Date.now();
        const dest = this.temp.alloc();
        try {
            await downloadFile(uri, dest);
        } catch (err) {
            this.logger.warn(`Failed to download image ${uri}`, { uri });
            throw new ParamValidationError(`Failed to download image: ${uri}`);
        }
        const t1 = Date.now();
        try {
            const theImage = await canvas.loadImage(dest);
            this.temp.bindPathTo(theImage, dest);
            this.logger.debug(`Load complete, downloaded in ${t1 - t0}ms, loaded in ${Date.now() - t1}ms`);

            return theImage;
        } catch (err: any) {
            if (err?.message?.includes('Unsupported image type')) {
                this.logger.warn(`Failed to download image ${uri}`, { uri, wgetResult: await fsp.readFile(dest, { encoding: 'utf-8' }).catch((_err) => null) });
                throw new SubmittedDataMalformedError(`Unknown image format for ${uri}`);
            }
            throw err;
        }
    }

    fitImageToSquareBox(image: canvas.Image | canvas.Canvas, size: number = 1024) {
        // this.logger.debug(`Fitting image(${image.width}x${image.height}) to ${size} box`);
        // const t0 = Date.now();
        if (image.width <= size && image.height <= size) {
            if (image instanceof canvas.Canvas) {
                return image;
            }
            const canvasInstance = canvas.createCanvas(image.width, image.height);
            const ctx = canvasInstance.getContext('2d');
            ctx.drawImage(image, 0, 0, image.width, image.height, 0, 0, canvasInstance.width, canvasInstance.height);
            // this.logger.debug(`No need to resize, copied to canvas in ${Date.now() - t0}ms`);

            return canvasInstance;
        }

        const aspectRatio = image.width / image.height;

        const resizedWidth = Math.round(aspectRatio > 1 ? size : size * aspectRatio);
        const resizedHeight = Math.round(aspectRatio > 1 ? size / aspectRatio : size);

        const canvasInstance = canvas.createCanvas(resizedWidth, resizedHeight);
        const ctx = canvasInstance.getContext('2d');
        ctx.drawImage(image, 0, 0, image.width, image.height, 0, 0, resizedWidth, resizedHeight);
        // this.logger.debug(`Resized to ${resizedWidth}x${resizedHeight} in ${Date.now() - t0}ms`);

        return canvasInstance;
    }

    corpImage(image: canvas.Image | canvas.Canvas, x: number, y: number, w: number, h: number) {
        // this.logger.debug(`Cropping image(${image.width}x${image.height}) to ${w}x${h} at ${x},${y}`);
        // const t0 = Date.now();
        const canvasInstance = canvas.createCanvas(w, h);
        const ctx = canvasInstance.getContext('2d');
        ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
        // this.logger.debug(`Crop complete in ${Date.now() - t0}ms`);

        return canvasInstance;
    }

    canvasToDataUrl(canvas: canvas.Canvas, mimeType?: 'image/png' | 'image/jpeg') {
        // this.logger.debug(`Exporting canvas(${canvas.width}x${canvas.height})`);
        // const t0 = Date.now();
        return new Promise<string>((resolve, reject) => {
            canvas.toDataURL((mimeType || 'image/png') as 'image/png', (err, dataUrl) => {
                if (err) {
                    reject(err);
                } else {
                    // this.logger.debug(`Export completed in ${Date.now() - t0}ms`);
                    resolve(dataUrl);
                }
            });
            // this.logger.debug(`Create export took ${Date.now() - t0}ms`);
        });
    }

    canvasToBuffer(canvas: canvas.Canvas, mimeType?: 'image/png' | 'image/jpeg') {
        // this.logger.debug(`Exporting canvas(${canvas.width}x${canvas.height})`);
        // const t0 = Date.now();
        return new Promise<Buffer>((resolve, reject) => {
            canvas.toBuffer((err, dataUrl) => {
                if (err) {
                    reject(err);
                } else {
                    // this.logger.debug(`Export completed in ${Date.now() - t0}ms`);
                    resolve(dataUrl);
                }
            }, (mimeType || 'image/png') as 'image/png',);
            // this.logger.debug(`Create export took ${Date.now() - t0}ms`);
        });
    }

}

const instance = container.resolve(CanvasService);
export default instance;