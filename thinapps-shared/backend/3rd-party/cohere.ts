import { HTTPService } from 'civkit';
import _ from 'lodash';

export interface CohereGenerateParameters {
    prompt: string;
    model?: string;
    num_generations?: number;
    max_tokens?: number;
    preset?: string;
    temperature?: number;
    k?: number;
    p?: number;
    frequency_penalty?: number;
    presence_penalty?: number;
    end_sequences?: string[];
    stop_sequences?: string[];
    return_likelihoods?: string;
    logit_bias?: { [k: string]: number };
    truncate?: string;
};

export interface CohereGenerateResponse {
    id: string;
    generations: Array<{
        id: string;
        text: string;
    }>;
    prompt: string;

}

export class CohereHTTP extends HTTPService {
    name = 'CoHere';

    constructor(public apiKey: string) {
        super('https://api.cohere.ai');

        this.baseHeaders['Authorization'] = `Bearer ${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }

    generate<T extends CohereGenerateParameters>(payload: T, opts?: typeof this['baseOptions']) {
        return this.postJson<CohereGenerateResponse>('/v1/generate', payload,
            { ...opts, responseType: 'json' }
        );
    }
}
