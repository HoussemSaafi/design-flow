import { AsyncService, marshalErrorLike, randomPick, delay } from 'civkit';
import { singleton, container } from 'tsyringe';
import { Logger } from './logger';
import { AzureIndexerHTTP } from '../3rd-party';
import { SecretExposer } from './secrets';

export interface AzureIndexerBizFunc {
    (azureIndexer: AzureIndexerHTTP): Promise<unknown>;
}

@singleton()
export class VideoDescriberService extends AsyncService {
    logger = this.globalLogger.child({ service: this.constructor.name });
    azureIndexerProviders: AzureIndexerHTTP[] = [];

    constructor(
        protected secretExposer: SecretExposer,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.azureIndexerProviders.length = 0;

        const credentials = JSON.parse(this.secretExposer['AZURE_INDEXER_CREDENTIALS']);

        this.azureIndexerProviders.push(new AzureIndexerHTTP(credentials));
        this.emit('ready');
    }

    *iterAzureIndexerProviders(): Generator<AzureIndexerHTTP, AzureIndexerHTTP> {
        while (true) {
            if (!this.azureIndexerProviders.length) {
                throw new Error('No Azure Indexer providers.');
            }
            yield randomPick(this.azureIndexerProviders);
        }
    }

    async withAzureIndexerProvider<
        P extends AzureIndexerBizFunc = AzureIndexerBizFunc
    >(
        func: P,
        runOptions?: {
            maxTry?: number;
            delayFactor?: number;
        }): Promise<Awaited<ReturnType<P>>> {

        const maxTry = runOptions?.maxTry ?? 4;

        let i = 0;
        for (const worker of this.iterAzureIndexerProviders()) {
            try {
                return await func(worker) as Awaited<ReturnType<P>>;
            } catch (e: any) {
                if (++i >= maxTry) {
                    this.logger.error(`Failed to run ${func.name || 'anonymous'} with ${worker.name}. No tries left.`, { error: marshalErrorLike(e) });
                    throw e;
                }
                const delayMs = Math.floor((runOptions?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                this.logger.warn(`Failed to run ${func.name || 'anonymous'} with ${worker.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(e) });
                await delay(delayMs);
            }
        }

        throw new Error('Impossible to reach here.');
    }

    async azureUploadAndIndex(videoPath: string) {
        this.logger.debug('Running Azure Upload & Index');
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            if (videoPath.startsWith('http')) {
                return provider.uploadAndIndexByUrl(videoPath);
            } else {
                return provider.uploadAndIndex(videoPath);
            }
        }, { delayFactor: 0.5 });
        this.logger.debug(`Azure Upload & Index completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }

    async azureGetInsights(videoId: string) {
        this.logger.debug('Running Azure Get Insights');
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            return provider.getInsights(videoId);
        }, { delayFactor: 0.5 });
        this.logger.debug(`Azure Get Insights completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }

    async azureGetThumbnail(videoId: string, thumbnailId: string) {
        this.logger.debug('Running Azure Get Thumbnail');
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            return provider.getThumbnail(videoId, thumbnailId);
        }, { delayFactor: 0.5 });
        this.logger.debug(`Azure Get Thumbnail completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }

    async azureGetVideoCaption(videoId: string) {
        this.logger.debug('Running Azure Get Video Caption');
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            return provider.getVideoCaption(videoId);
        }, { delayFactor: 0.5 });
        this.logger.debug(`Azure Get Video Caption completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }

    async azureDeleteVideo(videoId: string) {
        this.logger.debug(`Deleting Azure video by id: ${videoId}`);
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            return provider.deleteVideoById(videoId);
        }, { delayFactor: 0.5 });

        this.logger.debug(`Azure Delete Video completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }

    async azureVideoList() {
        this.logger.debug('Running Azure Video List');
        const t0 = Date.now();
        const r = await this.withAzureIndexerProvider(async (provider) => {
            return provider.getVideoList();
        }, { delayFactor: 0.5 });
        this.logger.debug(`Azure Video List completed in ${Date.now() - t0}ms.`);
        return {
            values: r,
        };
    }
}

const instance = container.resolve(VideoDescriberService);
export default instance;
