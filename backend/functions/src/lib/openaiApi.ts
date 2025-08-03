import axios from 'axios';
import * as functions from 'firebase-functions';
import {
    ChatCompletionRequestMessage,
    Configuration,
    CreateChatCompletionRequest,
    CreateChatCompletionResponseChoicesInner,
    CreateCompletionRequest,
    CreateCompletionResponseChoicesInner,
    OpenAIApi,
} from 'openai';

type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>;

export function getChatGptMetaPrompt(lang: string) {
    const knowledgeCutoff = '2021-09-01';
    const currentDate = new Date().toLocaleDateString('pt-br').split('/').reverse().join('-');
    /* eslint-disable max-len */
    switch (lang) {
        case 'zh-CN':
            return `你是ChatGPT，由OpenAI训练的大型语言模型。回答尽可能简洁。 ${knowledgeCutoff} 当前日期：${currentDate}`;
        case 'zh-TW':
            return `你是ChatGPT，由OpenAI訓練的大型語言模型。回答盡可能簡潔。 ${knowledgeCutoff} 當前日期：${currentDate}`;
        case 'ja':
            return `あなたはChatGPTです。OpenAIによって訓練された大規模な言語モデルです。できるだけ簡潔に答えてください。 ${knowledgeCutoff} 現在の日付：${currentDate}`;
        case 'ko':
            return `당신은 ChatGPT입니다. OpenAI에 의해 훈련 된 대규모 언어 모델입니다. 가능한 한 간결하게 대답하십시오. ${knowledgeCutoff} 현재 날짜：${currentDate}`;
        case 'fr':
            return `Vous êtes ChatGPT, un grand modèle de langue entraîné par OpenAI. Répondez aussi concisément que possible. ${knowledgeCutoff} Date actuelle : ${currentDate}`;
        case 'de':
            return `Du bist ChatGPT, ein großes Sprachmodell, das von OpenAI trainiert wurde. Antworte so kurz wie möglich. ${knowledgeCutoff} Aktuelles Datum: ${currentDate}`;
        case 'es':
            return `Eres ChatGPT, un gran modelo de lenguaje entrenado por OpenAI. Responde lo más conciso posible. ${knowledgeCutoff} Fecha actual: ${currentDate}`;
        case 'it':
            return `Sei ChatGPT, un grande modello linguistico addestrato da OpenAI. Rispondi il più conciso possibile. ${knowledgeCutoff} Data attuale: ${currentDate}`;
        case 'ru':
            return `Вы ChatGPT, большая языковая модель, обученная OpenAI. Отвечайте как можно более конкретно. ${knowledgeCutoff} Текущая дата: ${currentDate}`;
        default:
            return `You are ChatGPT, a large language model trained by OpenAI. Answer as concisely as possible. ${knowledgeCutoff} Current date: ${currentDate}`;
    }
}

const azureChatGptEndpoint =
    'https://openai-api-backup.openai.azure.com/openai/deployments/gpt-35/chat/completions?api-version=2023-03-15-preview';
const azureDavinciEndpoint =
    'https://openai-api-backup.openai.azure.com/openai/deployments/text-davinci-003/completions?api-version=2022-12-01';

type MyCompletionRequest = CreateChatCompletionRequest & CreateCompletionRequest;

function callAzureApi(payload: Optional<MyCompletionRequest, 'messages'>, azureApiKey: string, timeout?: number) {
    const endpoint = payload.model === 'gpt-3.5-turbo' ? azureChatGptEndpoint : azureDavinciEndpoint;
    return axios.post(endpoint, payload, {
        headers: {
            'Content-Type': 'application/json',
            'api-key': azureApiKey,
        },
        timeout,
    });
}

async function textCompletion(
    prompt: string,
    options: {
        openaiApiKey: string;
        azureApiKey: string;
        maxRetries?: number;
        mimicChatGPT?: boolean;
        langChatGPT?: string;
        timeout?: number;
    },
    overridePayload?: Partial<MyCompletionRequest>,
) {
    const { openaiApiKey, azureApiKey, maxRetries = 3, mimicChatGPT = false, langChatGPT = 'en', timeout } = options;

    const configuration = new Configuration({ apiKey: openaiApiKey });
    const openai = new OpenAIApi(configuration);

    // common parameters for all requests
    const commonPayload = {
        model: 'gpt-3.5-turbo',
        temperature: 0.5,
        max_tokens: 2000,
        top_p: 1,
        frequency_penalty: 0.5,
        presence_penalty: 0,
        ...overridePayload,
    };

    const metaPrompt = mimicChatGPT ? getChatGptMetaPrompt(langChatGPT) : '';

    // Send the POST request to the API endpoint
    let tries = 0;
    let response;
    let useAzure = commonPayload.model === 'gpt-3.5-turbo' || commonPayload.model === 'text-davinci-003'; // default to Azure for gpt-3.5-turbo or davinci-003
    while (tries < maxRetries) {
        try {
            const model = commonPayload.model;
            const isChatModel = model === 'gpt-3.5-turbo' || model === 'gpt-4';

            if (isChatModel) {
                const messages: Array<ChatCompletionRequestMessage> = [{ role: 'user', content: prompt }];
                if (mimicChatGPT) {
                    messages.unshift({ role: 'system', content: metaPrompt });
                }

                if (useAzure) {
                    functions.logger.debug(`calling Azure API. Model: ${model}`, { ...commonPayload, messages });
                    response = await callAzureApi({ ...commonPayload, messages }, azureApiKey, timeout);
                    functions.logger.debug(`Successfully called Azure API. Model: ${model}`, response.data);
                } else {
                    functions.logger.debug(`calling OpenAI API. Model: ${model}`, { ...commonPayload, messages });
                    response = await openai.createChatCompletion({ ...commonPayload, messages }, { timeout });
                }
            } else {
                if (useAzure) {
                    functions.logger.debug(`calling Azure API. Model: ${model}`, { ...commonPayload, prompt });
                    response = await callAzureApi({ ...commonPayload, prompt }, azureApiKey, timeout);
                    functions.logger.debug(`Successfully called Azure API. Model: ${model}`, response.data);
                } else {
                    functions.logger.debug(`calling OpenAI API. Model: ${model}`, { ...commonPayload, prompt });
                    response = await openai.createCompletion({ ...commonPayload, prompt }, { timeout });
                }
            }

            const jsonResponse = response.data;
            if (jsonResponse.choices) {
                functions.logger.debug(jsonResponse);
                if (isChatModel) {
                    const choice = jsonResponse.choices[0] as CreateChatCompletionResponseChoicesInner;
                    return choice.message?.content?.trim() || '';
                } else {
                    const choice = jsonResponse.choices[0] as CreateCompletionResponseChoicesInner;
                    return choice.text?.trim() || '';
                }
            } else {
                functions.logger.warn(jsonResponse);
                throw new Error(response.statusText);
            }
        } catch (error: any) {
            // handle the error
            tries++;
            functions.logger.error(error.response?.data || error);

            if (error.response?.data.message.includes('maximum context length')) {
                throw new Error('Maximum context length exceeded, user prompt is too long');
            }

            if (commonPayload.model === 'gpt-4') {
                commonPayload.model = 'gpt-3.5-turbo';
                useAzure = true;
            } else if (useAzure) {
                functions.logger.warn(`Azure API error, retrying ${commonPayload.model} ${tries}`, {
                    error: error.response?.data || error,
                });
                useAzure = false;
            } else {
                if (commonPayload.model === 'gpt-3.5-turbo') {
                    commonPayload.model = 'text-davinci-003';
                } else {
                    commonPayload.model = 'gpt-3.5-turbo';
                }

                const delay = Math.floor(Math.random() * 1000);
                await new Promise((resolve) => setTimeout(resolve, delay));
                functions.logger.warn(`OpenAI API error, retrying ${commonPayload.model} ${tries} time in ${delay}ms`, {
                    error: error.response?.data || error,
                });
            }
        }
    }

    throw new Error(`Failed to call OpenAI after ${maxRetries} tries`);
}

export { textCompletion };
