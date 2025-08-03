import getLangDetectSystemPrompt from './lang-detect';
import getOutputPredictSystemPrompt from './output-predict';
import getSchemaGenSystemPrompt from './schema-gen';


export default {
    langDetect: getLangDetectSystemPrompt,
    outputPredict: getOutputPredictSystemPrompt,
    schemaGen: getSchemaGenSystemPrompt,
};