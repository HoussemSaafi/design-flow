import { RPCHost, RequestedEntityNotFoundError } from 'civkit';
import { singleton } from 'tsyringe';
import { FieldValue, Query } from 'firebase-admin/firestore';
import _ from 'lodash';

import {
    AuthDTO,
    Pagination,
    CloudFunction,
    Param,
    Logger,
    LLMManager,
    countGPTToken,
} from '../shared';
import {
    CHAT_GPT_FUNCTION_CALL_MODE,
    CHAT_GPT_ROLE,
    ChatGPTFunctionCall,
    ChatGPTMessage,
    ChatGPTModelOptions,
} from '../shared/services/common-llm/gpt-35';
import { FunctionsFunction, FunctionsProject } from '../db/functions';
import { CreditsControl } from '../shared/services/credits';
import { GPTFunctionCallingControl } from '../services/gpt-function-calling/gpt-function-calling';

export enum FUNCTIONS_ENABLED_MODEL {
    GPT35 = 'gpt-3.5-turbo',
    GPT3516k = 'gpt-3.5-turbo-16k',
    GPT4 = 'gpt-4',
}

@singleton()
export class FunctionsHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected llmManager: LLMManager,
        protected creditsControl: CreditsControl,
        protected gptFunctionsCallingControl: GPTFunctionCallingControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudFunction()
    async listMyProjects(fbAuth: AuthDTO, pagination: Pagination) {
        const uid = await fbAuth.assertUID();

        let query: Query = FunctionsProject.DB.collection(`users/${uid}/projects`);

        const totalPromise = query.count().get();

        for (const [key, direction] of pagination.getSort() || []) {
            query = query.orderBy(key, direction);
        }

        const records = await FunctionsProject.fromFirestoreQuery(
            query.offset(pagination.getOffset()).limit(pagination.getLimit()),
        );

        return pagination.setMeta(records, {
            total: (await totalPromise).data().count,
        });
    }

    @CloudFunction()
    async getSingleProject(fbAuth: AuthDTO, @Param('id') id: string) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(id, `users/${uid}/projects`);

        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        return record;
    }

    @CloudFunction()
    async createSingleProject(
        fbAuth: AuthDTO,
        @Param('name', { required: true }) name: string,
        @Param('model', { required: true, type: FUNCTIONS_ENABLED_MODEL })
        model: FUNCTIONS_ENABLED_MODEL,
        @Param('description', { default: '' }) description?: string,
        @Param('functions', { dictOf: FunctionsFunction })
        functions?: Record<string, FunctionsFunction>,
    ) {
        const uid = await fbAuth.assertUID();

        const nowDate = new Date();
        const record = FunctionsProject.from({
            uid,
            name,
            model,
            description,
            createdAt: nowDate,
            updatedAt: nowDate,
        });

        if (!_.isEmpty(functions)) {
            const allFunctions: any = {};
            for (const val of Object.values(functions)) {
                const fn = FunctionsFunction.from(val);
                const fnSchema = fn.jsonSchema;

                if (!fn.sourceCode || typeof fnSchema === 'string' || _.isEmpty(fnSchema)) {
                    continue;
                }

                if (!fnSchema.parameters || _.isEmpty(fnSchema.parameters) || !fnSchema.parameters.properties) {
                    fnSchema.parameters = { type: 'object', properties: {}, required: [] };
                }

                this.gptFunctionsCallingControl.validateJSONSchema(fnSchema.parameters, 'parameters');

                fn.name = fnSchema.name;
                allFunctions[fnSchema.name] = fn.degradeForFireStore();

                if (!fn.language) {
                    const lang = await this.gptFunctionsCallingControl.detectProgrammingLanguage(fn.sourceCode);
                    allFunctions[fnSchema.name] = {
                        ...allFunctions[fnSchema.name],
                        language: lang
                    };
                }
            }
            record.functions = allFunctions;
        }

        const saved = await FunctionsProject.save(record, `users/${uid}/projects`);

        const result = await FunctionsProject.fromFirestore(saved._id!, `users/${uid}/projects`);
        return result;
    }

    @CloudFunction()
    async deleteSingleProject(fbAuth: AuthDTO, @Param('id') id: string) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(id, `users/${uid}/projects`);

        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        await record._ref!.delete();

        return record;
    }

    @CloudFunction()
    async patchSingleProject(
        fbAuth: AuthDTO,
        @Param('id') id: string,
        @Param('name') name?: string,
        @Param('description') description?: string,
        @Param('model', { type: FUNCTIONS_ENABLED_MODEL })
        model?: FUNCTIONS_ENABLED_MODEL,
        @Param('functions', { dictOf: FunctionsFunction })
        functions?: Record<string, FunctionsFunction>,
    ) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(id, `users/${uid}/projects`);

        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        const now = new Date();
        const patch: any = {
            updatedAt: now,
            functions: {},
        };

        if (name) {
            patch.name = name;
        }
        if (description) {
            patch.description = description;
        }
        if (model) {
            patch.model = model;
        }
        if (!_.isEmpty(functions)) {
            for (const [key, val] of Object.entries(functions)) {
                const fn = FunctionsFunction.from(val);
                const fnSchema = fn.jsonSchema;

                if (typeof fnSchema === 'string') {
                    continue;
                }

                if (!fnSchema.parameters || _.isEmpty(fnSchema.parameters) || !fnSchema.parameters.properties) {
                    fnSchema.parameters = { type: 'object', properties: {}, required: [] };
                }

                this.gptFunctionsCallingControl.validateJSONSchema(fnSchema.parameters, 'parameters');

                fn.name = fnSchema.name;
                patch.functions[fnSchema.name] = fn.degradeForFireStore();

                if (fnSchema.name !== key) {
                    patch.functions[key] = FieldValue.delete();
                }

                if (fn.language) {
                    patch.functions[fn.name].language = fn.language;
                } else if (fn.sourceCode) {
                    patch.functions[fn.name].language =
                        await this.gptFunctionsCallingControl.detectProgrammingLanguage(fn.sourceCode);
                }
            }
        }

        await record._ref!.set(patch, { merge: true });

        const updated = await FunctionsProject.fromFirestore(id, `users/${uid}/projects`);

        return updated;
    }

    @CloudFunction({ runtime: { memory: '512MB' } })
    async createOrUpdateSingleFunction(
        fbAuth: AuthDTO,
        @Param('projectId', { required: true }) projectId: string,
        @Param('sourceCode', { required: true }) sourceCode: string,
        @Param('name') name?: string, // name provided means update existing function
    ) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(projectId, `users/${uid}/projects`);

        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        await this.creditsControl.assertCreditsFor(uid, 1);

        const language = await this.gptFunctionsCallingControl.detectProgrammingLanguage(sourceCode);
        const result = await this.gptFunctionsCallingControl.analyzeSourceCode(sourceCode, language);

        const jsonSchema = result.json_schema;
        if (!name) {
            name = jsonSchema.name;
        }
        if (jsonSchema.name !== name) {
            jsonSchema.name = name;
        }
        if (_.isEmpty(jsonSchema.parameters)) {
            jsonSchema.parameters = { type: 'object', properties: {}, required: [] };
        }

        const now = new Date();

        const patch: any = {
            functions: {},
            updatedAt: now,
        };

        patch.functions[name!] = FunctionsFunction.from({
            projectId,
            name,
            sourceCode,
            jsonSchema,
            language,
            exampleOutputs: result.pseudo_return_examples,
        }).degradeForFireStore();

        await record._ref!.set(patch, { merge: true });

        const updated = await FunctionsProject.fromFirestore(projectId, `users/${uid}/projects`);

        await this.creditsControl.decreaseCreditsFor(uid, 1, 'FUNCTION_CREATION', {
            projectId,
            functionName: name,
        });

        return { project: updated, functionName: name };
    }

    @CloudFunction({
        runtime: { memory: '512MB' },
        returnArrayOf: ChatGPTMessage,
    })
    async runFunctions(
        fbAuth: AuthDTO,
        @Param('projectId', { required: true }) projectId: string,
        @Param('messages', { required: true, arrayOf: ChatGPTMessage }) messages: ChatGPTMessage[],
        @Param('callFunction') callFunction?: string,
        @Param('functionNames', { arrayOf: String }) functionNames?: string[],
    ) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(projectId, `users/${uid}/projects`);
        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        const functions = functionNames?.length ? _.pick(record.functions, functionNames) : record.functions;

        for (const x of Object.values(functions)) {
            if (typeof x.jsonSchema === 'string') {
                try {
                    const r = JSON.parse(x.jsonSchema);

                    x.jsonSchema = r;
                } catch (err) {
                    x.jsonSchema = {};
                }
            }

            if (typeof x.exampleOutputs === 'string') {
                try {
                    const r = JSON.parse(x.exampleOutputs);

                    x.exampleOutputs = r;
                } catch (err) {
                    x.exampleOutputs = [];
                }
            }
        }

        const jsonSchemas = Object.entries(functions).map(([key, val]) => {
            if (typeof val.jsonSchema === 'string') {
                return { name: key, parameters: val.jsonSchema };
            }

            return { ...val.jsonSchema, name: key };
        });

        const tokenCount = countGPTToken(
            messages.map((x) => x.content || '').join('') +
            Object.values(functions).map((x) => x.jsonSchema)
        );
        let useModel = record.model || FUNCTIONS_ENABLED_MODEL.GPT35;
        if (useModel === FUNCTIONS_ENABLED_MODEL.GPT35 && tokenCount >= 4096 - 1024) {
            useModel = FUNCTIONS_ENABLED_MODEL.GPT3516k;
        }

        const result = await this.llmManager.run<ChatGPTModelOptions, string | ChatGPTFunctionCall>(useModel, {
            prompt: '',
            options: {
                modelSpecific: {
                    messages: [...messages],
                    functions: jsonSchemas,
                    function_call: callFunction ? { name: callFunction } : CHAT_GPT_FUNCTION_CALL_MODE.AUTO,
                },
            },
        });

        if (typeof result === 'string') {
            messages.push({ role: CHAT_GPT_ROLE.ASSISTANT, content: result });

            return messages;
        }

        messages.push({
            role: CHAT_GPT_ROLE.ASSISTANT,
            function_call: result
        });

        const func = functions[result.name];

        if (!func) {
            messages.push({
                role: CHAT_GPT_ROLE.FUNCTION,
                name: result.name,
                content: `Error: Function(${result.name}) not found`
            });

            return messages;
        }

        const predictedOutput = await this.gptFunctionsCallingControl.predictOutput(
            result.arguments, func.jsonSchema, func.exampleOutputs, func.sourceCode
        );

        messages.push({ role: CHAT_GPT_ROLE.FUNCTION, name: result.name, content: JSON.stringify(predictedOutput) });

        return messages;
    }

    @CloudFunction()
    async deleteFunction(
        fbAuth: AuthDTO,
        @Param('projectId', { required: true }) projectId: string,
        @Param('names', { required: true }) names: string[],
    ) {
        const uid = await fbAuth.assertUID();

        const record = await FunctionsProject.fromFirestore(projectId, `users/${uid}/projects`);

        if (!record) {
            throw new RequestedEntityNotFoundError('Project not found');
        }

        const leftFunctions: Record<string, any> = _.omit(record.functions, names);
        for (const [key, value] of Object.entries(leftFunctions)) {
            const fn = FunctionsFunction.from(value);
            leftFunctions[key] = FunctionsFunction.from({
                projectId,
                name: fn.name,
                sourceCode: fn.sourceCode,
                jsonSchema: fn.jsonSchema,
                language: fn.language,
                exampleOutputs: fn.exampleOutputs,
            }).degradeForFireStore();
        }

        await record._ref!.update({
            functions: leftFunctions,
            updatedAt: new Date(),
        });

        const updated = await FunctionsProject.fromFirestore(projectId, `users/${uid}/projects`);

        return updated;
    }
}
