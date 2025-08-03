import * as functions from 'firebase-functions';
import cohere from 'cohere-ai';
import { generateRequest } from 'cohere-ai/dist/models';

async function callCoGenerateApi(
    prompt: string,
    apiKey: string,
    overridePayload: Partial<generateRequest> = {},
    maxRetries = 3,
) {
    cohere.init(apiKey);

    // common parameters for all requests
    const commonPayload: generateRequest = {
        model: 'command-light',
        prompt,
        temperature: 0.5,
        max_tokens: 1000,
        k: 0,
        p: 0.75,
        frequency_penalty: 0,
        presence_penalty: 0,
        ...overridePayload,
        num_generations: 1,
    };

    functions.logger.debug('calling cohere Co.Generate API', { payload: commonPayload, overridePayload });

    let tries = 0;
    while (tries < maxRetries) {
        try {
            functions.logger.debug('calling cohere Co.Generate API', { payload: commonPayload });
            const response = await cohere.generate(commonPayload);
            return response.body.generations[0]?.text?.trim();
        } catch (error) {
            tries++;
            const delay = Math.floor(Math.random() * 1000);
            if (commonPayload.model === 'command') {
                commonPayload.model = 'command-light';
            }

            functions.logger.warn(
                `cohere Co.Generate API error, retrying ${commonPayload.model} ${tries} time in ${delay}ms`,
                error,
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }

    throw new Error(`Failed to call cohere Co.Generate API after ${maxRetries} tries`);
}

export { callCoGenerateApi };
