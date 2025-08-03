import * as functions from 'firebase-functions';
import { AI_PROMPT, Client, HUMAN_PROMPT, SamplingParameters } from '@anthropic-ai/sdk';

async function callAnthropicApi(
    prompt: string,
    apiKey: string,
    overridePayload: Partial<SamplingParameters> = {},
    maxRetries = 3,
) {
    const client = new Client(apiKey);

    // common parameters for all requests
    const commonPayload: SamplingParameters = {
        model: 'claude-v1',
        prompt: `${HUMAN_PROMPT} ${prompt.trim()}${AI_PROMPT}`,
        stop_sequences: [HUMAN_PROMPT],
        temperature: 0.5,
        max_tokens_to_sample: 2000,
        top_p: -1,
        ...overridePayload,
    };

    let tries = 0;
    while (tries < maxRetries) {
        try {
            functions.logger.debug('calling Anthropic API', { payload: commonPayload });
            const sample = await client.complete(commonPayload);
            return sample.completion.trim();
        } catch (error) {
            tries++;
            const delay = Math.floor(Math.random() * 1000);
            if (commonPayload.model === 'claude-v1') {
                commonPayload.model = 'claude-instant-v1';
            }

            functions.logger.warn(
                `Anthropic API error, retrying ${commonPayload.model} ${tries} time in ${delay}ms`,
                error,
            );
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }

    throw new Error(`Failed to call Anthropic API after ${maxRetries} tries`);
}

export { callAnthropicApi };
