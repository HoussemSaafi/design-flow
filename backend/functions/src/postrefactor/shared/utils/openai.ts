import tiktoken from 'tiktoken-node';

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


const encoders: any = {};

function getEncoder(encoding: string) {
    if (!encoders[encoding]) {
        encoders[encoding] = tiktoken.getEncoding(encoding);
    }

    return encoders[encoding];
}

export function countGPTToken(
    str?: string, model: 'gpt-3.5-turbo' | 'gpt-3.5-turbo-16k'| 'gpt-4' | 'text-davinci-003' = 'gpt-3.5-turbo'
) {
    if (!str) {
        return 0;
    }
    const encoder = model === 'text-davinci-003' ? getEncoder('p50k_base') : getEncoder('cl100k_base');

    return encoder.encode(str).length;
}