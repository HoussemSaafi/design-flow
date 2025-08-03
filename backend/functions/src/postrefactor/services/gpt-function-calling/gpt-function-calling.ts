import { AsyncService, DownstreamServiceFailureError } from 'civkit';
import { singleton } from 'tsyringe';
import { LLMManager, Logger } from '../../shared';
import prompts from './prompts';
import HJson from 'hjson';
import Ajv from 'ajv';

@singleton()
export class GPTFunctionCallingControl extends AsyncService {

    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected llmManager: LLMManager,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    async analyzeSourceCode(sourceCode: string, sourceCodeLang?: string) {
        const profile = prompts.schemaGen.from({
            sourceCode,
            sourceCodeLang
        });

        try {
            return await this.llmManager.runProfile(profile);
        } catch (err) {
            throw new DownstreamServiceFailureError({ message: `Failed to analyze source code.`, cause: err });
        }
    }

    validateJSONSchema(jsonSchema: object, dataVar?: string) {
        const ajv = new Ajv({ allErrors: true });

        if (!ajv.validateSchema(jsonSchema)) {
            const errors = ajv.errorsText(ajv.errors, { dataVar });
            throw new Error(errors);
        }

        return jsonSchema;
    }

    protected parseSchemaGenModelResponse(modelResponse: string) {
        const parsed = HJson.parse(modelResponse);
        if (!(parsed.json_schema?.name && parsed.json_schema?.description)) {
            throw new Error('json_schema.name and json_schema.description required but not provided.');
        }
        const ajv = new Ajv({ allErrors: true });

        if (!ajv.validateSchema(parsed.json_schema.parameters)) {
            const errors = ajv.errorsText(ajv.errors, { dataVar: 'parameters' });
            throw new Error(errors);
        }

        return parsed as {
            json_schema: any,
            pseudo_return_examples: any[],
        };
    }

    async detectProgrammingLanguage(sourceCode: string) {
        const profile = prompts.langDetect.from({
            sourceCode
        });

        const r = await this.llmManager.runProfile(profile);

        return r;
    }

    async predictOutput(input: object | string, jsonSchema: object | string, examples: any[], sourceCode?: string) {

        const profile = prompts.outputPredict.from({
            input: typeof input === 'string' ? input : JSON.stringify(input),
            jsonSchema: typeof jsonSchema === 'string' ? jsonSchema : JSON.stringify(jsonSchema),
            examples,
            sourceCode,
        });

        const r = await this.llmManager.runProfile(profile);

        return r.data;

    }
}
