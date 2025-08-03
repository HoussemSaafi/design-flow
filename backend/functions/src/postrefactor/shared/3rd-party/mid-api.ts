import { AsyncService, TimeoutError, delay } from 'civkit';
import axios from 'axios';
import _ from 'lodash';
// import type { Model, ModelVersion, Page, Prediction, WebhookEventType } from 'replicate';

export interface Task {
    taskId: string;
}

export interface Result {
    imageURL?: string;
    seed?: string;
    content?: string[];
    status?: string;
}

export class MidApiHTTP extends AsyncService {
    name = 'MidApi';

    _baseUri: string = 'https://api.midjourneyapi.io/v2';
    _baseHeaders: Record<string, string> = {};

    constructor(
        public token: string,
        public baseUri: string = 'https://api.midjourneyapi.io/v2',
    ) {
        super();

        this._baseUri = baseUri;
        this._baseHeaders['Authorization'] = `${token}`;
    }

    async postJson<T>(url: string, body: object) {
        const req = {
            method: 'post',
            maxBodyLength: Infinity,
            url: `${this._baseUri}${url}`,
            headers: {
                ...this._baseHeaders,
                'Content-Type': 'application/json',
            },
            data: JSON.stringify(body),
        };

        const { data } = await axios.request(req);
        return data as T;
    }

    imagine(input: { prompt: string }) {
        return this.postJson<Task>(`/imagine`, input);
    }

    result(input: { taskId: string }) {
        return this.postJson<Result>(`/result`, input);
    }

    async *iterPollResult(
        taskId: string,
        interval: number = 2000,
        maxAttempts: number = 180,
    ) {
        let lastCheckpoint = Date.now();
        const deadline = lastCheckpoint + maxAttempts * interval;

        while (lastCheckpoint <= deadline) {
            const now = Date.now();
            const dt = now - lastCheckpoint;
            if (dt < interval) {
                await delay(interval - dt);
            }

            lastCheckpoint = now;
            const result = await this.result({ taskId });

            const isResult = ['imageURL', 'seed', 'content'].some((key) =>
                result.hasOwnProperty(key),
            );

            if (isResult) {
                yield result;
                return result;
            } else {
                yield result;
            }
        }

        throw new TimeoutError('Result timeout');
    }

    async pollResult(
        taskId: string,
        interval: number = 2000,
        maxAttempts: number = 100,
    ) {
        let r: Result;

        for await (const result of this.iterPollResult(
            taskId,
            interval,
            maxAttempts,
        )) {
            r = result;
        }

        return r!;
    }
}
