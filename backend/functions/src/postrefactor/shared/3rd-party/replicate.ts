import { DownstreamServiceFailureError, HTTPService, TimeoutError, delay } from 'civkit';
import _ from 'lodash';
import type { Model, ModelVersion, Page, Prediction, WebhookEventType } from 'replicate';
import { InputServerEventStream } from '../lib';

export class ReplicateHTTP extends HTTPService {
    name = 'Replicate';

    constructor(public token: string, public baseUri: string = 'https://api.replicate.com/v1') {
        super(baseUri);

        this.baseHeaders['Authorization'] = `Token ${token}`;

        this.baseOptions.timeout = 1000 * 30;
    }

    getModel(modelPath: string) {
        return this.get<Model>(`/models/${modelPath}`);
    }

    getLatestVersionId(modelPath: string) {
        return this.getModel(modelPath).then((r) => r.data.latest_version?.id);
    }

    listModelVersions(modelPath: string) {
        return this.get<Page<ModelVersion>>(`/models/${modelPath}/versions`);
    }

    getVersionDetail(modelPath: string, version: string) {
        return this.get<ModelVersion>(`/models/${modelPath}/versions/${version}`);
    }

    async createPrediction(version: string,
        input: object, webhook?: string, webhook_events_filter?: WebhookEventType[], opts?: typeof this['baseOptions']
    ) {

        if (version.includes('/')) {
            const latestVersion = await this.getLatestVersionId(version);
            if (!latestVersion) {
                throw new Error(`Replicate model ${version} cannot be resolved`);
            }
            version = latestVersion;
        }

        return this.postJson<Prediction>(`/predictions`, {
            version,
            input,
            webhook,
            webhook_events_filter
        }, opts);
    }

    createStreamPrediction(version: string,
        input: object, webhook?: string, webhook_events_filter?: WebhookEventType[], opts?: typeof this['baseOptions']
    ) {
        return this.postJson<Prediction>(`/predictions`, {
            version,
            input,
            stream: true,
            webhook,
            webhook_events_filter
        }, opts);
    }

    checkPrediction(predictionId: string, opts?: typeof this['baseOptions']) {
        return this.get<Prediction>(`/predictions/${predictionId}`, opts);
    }

    async *iterPollPrediction(predictionId: string, interval: number = 1000, maxAttempts: number = 210, opts?: typeof this['baseOptions']) {
        let lastCheckpoint = Date.now();
        const deadline = lastCheckpoint + maxAttempts * interval;

        while (lastCheckpoint <= deadline) {
            const now = Date.now();
            const dt = now - lastCheckpoint;
            if (dt < interval) {
                await delay(interval - dt);
            }

            lastCheckpoint = now;
            const prediction = (await this.checkPrediction(predictionId, opts)).data;

            switch (prediction.status as typeof prediction['status'] | 'queued') {
                case 'starting':
                case 'queued': {
                    continue;
                }
                case 'processing': {
                    yield prediction;
                    continue;
                }

                case 'succeeded': {
                    yield prediction;
                    return prediction;
                }
                case 'failed': {
                    throw new DownstreamServiceFailureError({ message: 'Prediction failed', prediction });
                }
                case 'canceled': {
                    throw new DownstreamServiceFailureError({ message: 'Prediction canceled', prediction });
                }

                default: {
                    throw new Error('Unknown status');
                }
            }
        }

        throw new TimeoutError('Prediction timeout');
    }

    async pollPrediction(predictionId: string, interval: number = 2000, maxAttempts: number = 105, opts?: typeof this['baseOptions']) {
        let r: Prediction;
        for await (const prediction of this.iterPollPrediction(predictionId, interval, maxAttempts, opts)) {
            r = prediction;
        }

        return r!;
    }

    async expectStream(url: string, opts?: typeof this['baseOptions']) {
        const r = await this.get(url, {
            headers: {
                ...this.baseHeaders,
                'Accept': 'text/event-stream'
            },
            responseType: 'stream',
            timeout: 1000 * 3600,
            ...opts,
        });

        const sseStream = new InputServerEventStream();
        r.parsed.pipe(sseStream, { end: true });

        r.parsed.once('error', (err: any) => {
            sseStream.destroy(err);
        });

        sseStream.on('data', (sse) => {
            if (sse.event === 'error') {
                sseStream.destroy(new this.Error(sse.data?.detail));

                return;
            }

            if (sse.event === 'done') {
                sseStream.end();

                return;
            }
        });

        return sseStream;
    }
}
