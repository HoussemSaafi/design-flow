import {
    AutoCastable,
    Prop, RPCHost,
    OperationNotAllowedError,
    ResourcePolicyDenyError,
    marshalErrorLike,
    AssertionFailureError,
    JSONPrimitive
} from 'civkit';
import { singleton } from 'tsyringe';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import _, { isInteger } from 'lodash';
import {
    AuthDTO, Pagination, CloudFunction, Param,
    Logger, LLMManager, OutputServerEventStream,
    CloudHTTPv2,
    ServiceDisabledError,
    Ctx,
    countGPTToken,
} from '../shared';
import { PromptAAS, PromptAASHistory } from '../db/prompt-as-a-service';
import { PromptRequest, PromptResponse } from '../db/prompt-optimizations';
import { Readable, isReadable, once } from 'stream';

import { getPreviewPrompt } from '../../promptGen';
import { CreditsControl } from '../shared/services/credits';


const db = getFirestore();
export class PatchPromptAASDto extends AutoCastable {
    @Prop({
        default: false
    })
    openToPublic!: boolean;

    @Prop({
        required: true
    })
    prompt!: string;

    @Prop({
        default: []
    })
    variableNames!: string[];

    @Prop({
        required: true
    })
    model!: string;

    @Prop({
        default: {},
        dictOf: Object
    })
    modelParameters!: Record<string, any>;

    @Prop({
        required: true
    })
    createdAt!: Date;

    @Prop({
        required: true
    })
    updatedAt!: Date;

    @Prop({
        required: true
    })
    lastAccessedAt!: Date;

    @Prop({
        default: 0
    })
    timesRan!: number;
}

async function createExample(uid: string) {
    const nowDate = new Date();
    const record = PromptAAS.from({
        uid: uid,
        available: true,
        openToPublic: false,
        name: 'Example Service: Rap Battle',
        model: 'chatgpt',
        prompt: `Create a rap battle in the style of Wild 'N Out between [characterA] and [characterB]. Each participant should have three rounds to showcase their skills, with each round having a specific theme or topic (e.g., meme, lifestyle, pop culture). The lyrics should be clever, witty, and showcase your creativity while also being appropriate for all audiences.

Please note that you should aim to make this an entertaining and engaging experience for both participants and any potential audience members. You may draw inspiration from existing rap battles but try to incorporate unique elements that highlight your individual strengths as rappers.`,
        variableNames: ['characterA', 'characterB'],
        quota: 20,
        createdAt: nowDate,
        updatedAt: nowDate,
        lastAccessedAt: nowDate,
    });

    await PromptAAS.save(record);
}

@singleton()
export class PromptAASHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected llmManager: LLMManager,
        protected creditsControl: CreditsControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudFunction()
    async listMyPromptAAS(
        fbAuth: AuthDTO,
        pagination: Pagination,
        // pagination: AnchorBasedPagination
    ) {
        const user = await fbAuth.assertUser();

        let query = PromptAAS.COLLECTION.where('uid', '==', user.uid);

        // get total timesRan for all the services
        let snapshot = await query.get();

        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();

        if (snapshot.empty && userData?.hasCreatedExamplePaas !== true) {
            await createExample(user.uid);

            await db.collection('users').doc(user.uid).update({ hasCreatedExamplePaas: true });

            snapshot = await query.get();
        }

        let totalRuns = 0;
        snapshot.forEach((doc) => {
            const data = doc.data();
            totalRuns += data.timesRan;
        });

        const totalPromise = query.count().get();

        for (const [key, direction] of pagination.getSort() || []) {
            query = query.orderBy(key, direction);
        }

        const records = await PromptAAS.fromFirestoreQuery(
            // query.startAfter(pagination.getAnchor()).limit(pagination.getLimit())
            query.offset(pagination.getOffset()).limit(pagination.getLimit())
        );

        return pagination.setMeta(records, { total: (await totalPromise).data().count, totalRuns: totalRuns });
    }

    @CloudFunction()
    async getSinglePromptAAS(
        fbAuth: AuthDTO,
        @Param('id') id: string
    ) {
        const user = await fbAuth.assertUser();

        const record = await PromptAAS.fromFirestore(id);

        if (record?.uid !== user.uid && !record?.openToPublic) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        return record;
    }

    @CloudFunction()
    async deleteSinglePromptAAS(
        fbAuth: AuthDTO,
        @Param('id') id: string
    ) {
        const uid = await fbAuth.assertUID();

        const record = await PromptAAS.fromFirestore(id);

        if (record?.uid !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const historyRecord = await PromptAASHistory.DB.collection(`promptAAS/${id}/promptAASHistory`).orderBy('__name__');
        if (PromptAASHistory.deleteQueryBatch) {
            await PromptAASHistory.deleteQueryBatch(historyRecord);
        }

        await record._ref!.delete();

        return record;
    }

    @CloudFunction()
    async patchSinglePromptAAS(
        fbAuth: AuthDTO,
        @Param('id') id: string,
        @Param('openToPublic') openToPublic?: boolean,
        @Param('prompt') prompt?: string,
        @Param('available') available?: boolean,
        @Param('model') model?: string,
        @Param('modelParameters', { dictOf: JSONPrimitive })
        modelParameters?: Record<string, JSONPrimitive>,
        @Param('recording') recording?: boolean,
        @Param('name') name?: string,
    ) {
        const user = await fbAuth.assertUser();

        const record = await PromptAAS.fromFirestore(id);

        if (record?.uid !== user.uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const patch: any = {
            updatedAt: FieldValue.serverTimestamp(),
        };

        if (openToPublic !== undefined) {
            patch.openToPublic = openToPublic;
        }
        if (prompt) {
            patch.prompt = prompt;
            patch.templateVars = PromptAAS.parsePrompt(prompt);
            patch.variableNames = PromptAAS.parsePrompt(prompt);
        }
        if (model) {
            patch.model = model;
        }
        if (!_.isEmpty(modelParameters)) {
            patch.modelParameters = modelParameters;
        }
        if (available !== undefined) {
            patch.available = available;
        }
        if (recording !== undefined) {
            patch.recording = recording;
        }
        if (name) {
            const query = await PromptAAS.COLLECTION.where('name', '==', name);
            if((await query.count().get()).data().count > 0) {
                throw new OperationNotAllowedError('Name already exists');
            }
            patch.name = name;
        }

        await record._ref!.set(patch, { merge: true });

        const updated = await PromptAAS.fromFirestore(id);

        return updated;
    }

    @CloudFunction({
        runtime: {
            secrets: ['STRIPE_SECRET_KEY']
        }
    })
    async rechargeSinglePromptAAS(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('creditsAmount', { required: true, validate: (x: number) => x > 0 && isInteger(x) })
        creditsAmount: number,
    ) {
        const uid = await fbAuth.assertUID();
        const record = await PromptAAS.fromFirestore(id);

        if (record?.uid !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const creditRecord = await this.creditsControl.decreaseCreditsFor(uid, creditsAmount, `PURCHASE_TEMPLATE_RUN_QUOTA`, {
            targetId: id,
        });

        const memberLevel = creditRecord.memberLevel || 0;

        let amount = creditsAmount * 10;
        if (memberLevel >= 3) {
            amount = creditsAmount * 50;
        } else if (memberLevel >= 2) {
            amount = creditsAmount * 30;
        } else if (memberLevel >= 1) {
            amount = creditsAmount * 20;
        }

        await record._ref!.update({ quota: PromptAAS.OPS.increment(amount) });

        const updated = await PromptAAS.fromFirestore(id);

        return updated;
    }


    @CloudHTTPv2({
        tags: ['PromptPerfect'],
        httpMethod: ['get', 'post'],
        path: '/:id',
        runtime: {
            memory: '512MiB',
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
            secrets: ['STRIPE_SECRET_KEY'],
            timeoutSeconds: 540,
        },
        returnType: [String, Object]
    })
    async executePromptAAS(
        fbAuth: AuthDTO,
        @Ctx() ctx: any,
        @Param('id', { required: true }) id: string,
        @Param('parameters', { dictOf: String, default: {} }) parameters: Record<string, string>,
    ) {
        const record = await PromptAAS.fromFirestore(id);
        if (!record) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        let ignoreUnavailable = false;

        const uid = await fbAuth.solveUID();
        if (!record.openToPublic) {
            if (!uid || record.uid !== uid) {
                throw new OperationNotAllowedError('You do not have permission to access this resource');
            }
        }
        if (uid && record.uid === uid && (fbAuth.idToken || fbAuth.idTokenParsed)) {
            ignoreUnavailable = true;
        }

        if (!record.available && !ignoreUnavailable) {
            throw new OperationNotAllowedError('This prompt service is currently unavailable');
        }

        const templateFunc = _.template(record.prompt.replace(/(\$?\[|\$\{)(\w+)(\]|\})/g, '[$2]'), { interpolate: PromptAAS.templateSepRegExp });

        for (const x of record.variableNames) {
            if (typeof parameters[x] !== 'string') {
                parameters[x] = '';
            }
        }

        const prompt = templateFunc(parameters);

        if (!record.quota || record.quota <= 0) {
            throw new ServiceDisabledError('This prompt service has reached its quota');
        }

        let historyRecord: any;
        if (record.recording) {
            const history = PromptAASHistory.from({
                uid: uid || record.uid,
                serviceId: id,
                query: JSON.stringify(parameters),
                stream: record.modelParameters.stream || false,
                createdAt: new Date(),
                requestIpAddress: ctx.req.headers['x-forwarded-for'] || ctx.req.connection.remoteAddress,
            });
            historyRecord = await PromptAASHistory.save(history, `promptAAS/${id}/promptAASHistory`);
        }

        let charge = true;
        const creditRecord = await this.creditsControl.secureLocalCreditRecordFor(record.uid);
        if ((creditRecord.memberLevel || 0) >= 99) {
            charge = false;
        }

        if (charge) {
            await record._ref!.update({ quota: PromptAAS.OPS.increment(-1), timesRan: PromptAAS.OPS.increment(1) });
        }

        let targetModel = record.model;
        if (record.model === 'claude') {
            targetModel = 'claude-instant-1';
        } else if (record.model === 'chatgpt' && countGPTToken(prompt) >= 4096 - 1024) {
            targetModel = 'gpt-3.5-turbo-16k';
        }

        let final;
        try {
            do {
                if (this.llmManager.hasModel(targetModel)) {
                    // LLM model.
                    const r = await this.llmManager.run(targetModel, {
                        prompt,
                        options: {
                            modelSpecific: {
                                ...record.modelParameters,
                            },
                            ...record.modelParameters,
                            n: 1, // Otherwise may be exploited.
                            stream: Boolean(record.modelParameters?.stream),
                        }
                    });

                    await record._ref!.update({
                        lastAccessedAt: FieldValue.serverTimestamp(),
                    });

                    if (isReadable(r as any)) {
                        const seStream = new OutputServerEventStream();
                        const responseStream = (r as any as Readable);
                        const output: string[] = [];
                        responseStream.pipe(seStream);

                        responseStream.on('data', (sse: string) => {
                            output.push(sse);
                        });

                        responseStream.on('error', async (err: any) => {
                            await historyRecord?._ref?.update({
                                error: JSON.stringify(marshalErrorLike(err))
                            });
                        });

                        once(responseStream, 'close').then(async () => {
                            await historyRecord?._ref?.update({ response: output.join('') });
                        }).catch(async (err) => {
                            await historyRecord?._ref?.update({
                                error: JSON.stringify(marshalErrorLike(err))
                            });
                        });

                        final = seStream;
                        break;
                    }
                    final = r;
                    await historyRecord?._ref?.update({ response: final });
                    break;
                }

                // This sucks, needs change.
                const whateverThisIs = await getPreviewPrompt(targetModel, prompt, record.modelParameters, {
                    isAfter: true,
                });

                final = whateverThisIs;
                await historyRecord?._ref?.update({ response: final });
                break;
            } while (false);
        } catch (err: any) {
            if (charge) {
                await record._ref!.update({ quota: PromptAAS.OPS.increment(1), timesRan: FieldValue.increment(-1) });
            }
            this.logger.warn(`PromptAAS ${id} failed: ${marshalErrorLike(err)}`);
            await historyRecord?._ref?.update({
                error: JSON.stringify(marshalErrorLike(err))
            });
            throw err;
        }

        if (!final) {
            if (charge) {
                await record._ref!.update({ quota: PromptAAS.OPS.increment(1), timesRan: FieldValue.increment(-1) });
            }
            throw new ResourcePolicyDenyError(`Unsupported model: ${record.model}`);
        }

        return final;
    }

    @CloudFunction()
    async createPromptAASFromOptimizedPrompt(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('openToPublic', { default: false }) openToPublic?: boolean,
    ) {
        const user = await fbAuth.assertUser();

        const optimizedPromptReq = await PromptRequest.fromFirestore(`${user.uid}/prompts/${id}`, 'user');
        const optimizedPromptRes = await PromptResponse.fromFirestore(`${user.uid}/prompts/${id}`, 'user');

        if (!optimizedPromptReq || !optimizedPromptRes) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        if (!optimizedPromptRes.promptOptimized) {
            throw new AssertionFailureError('No optimized prompt found');
        }

        const nowDate = new Date();
        const record = PromptAAS.from({
            uid: user.uid,
            openToPublic,
            prompt: optimizedPromptRes.promptOptimized,
            variableNames: PromptAAS.parsePrompt(optimizedPromptRes.promptOptimized!),
            model: optimizedPromptReq.targetModel,
            modelParameters: optimizedPromptReq.previewSettings,
            quota: 20,
            createdAt: nowDate,
            updatedAt: nowDate,
            lastAccessedAt: nowDate,
        });

        await PromptAAS.save(record);

        return record;
    }

    @CloudFunction()
    async createPromptAAS(
        fbAuth: AuthDTO,
        @Param('prompt', { required: true }) prompt: string,
        @Param('model', { required: true }) model: string,
        @Param('modelParameters', { dictOf: JSONPrimitive })
        modelParameters?: Record<string, JSONPrimitive>,
        @Param('openToPublic', { default: false }) openToPublic?: boolean,
        @Param('name', { default: '' }) name?: string,
        @Param('recording', { default: false }) recording?: boolean,
        // @Param('language', { default: 'en' }) language?: string,
    ) {
        const user = await fbAuth.assertUser();

        let newName = name;
        if (name) {
            const query = PromptAAS.COLLECTION.where('name', '==', name);
            const snapshot = await query.get();
            if (snapshot.size > 0) {
                const matches = /^(.*?)(\s+copy)(\s+\d+)?$/.exec(name);
                let count = 0;
                do {
                    const suffix = count ? `copy ${count}` : 'copy';
                    newName = `${matches?.[1] ?? name} ${suffix}`;
                    if (newName === name
                        || (await PromptAAS.COLLECTION.where('name', '==', newName).get()).size > 0) {
                        count++;
                        continue;
                    }
                    break;
                } while(true);
            }
        }

        const nowDate = new Date();
        const record = PromptAAS.from({
            uid: user.uid,
            openToPublic,
            prompt,
            variableNames: PromptAAS.parsePrompt(prompt),
            model,
            modelParameters,
            quota: 20,
            createdAt: nowDate,
            updatedAt: nowDate,
            lastAccessedAt: nowDate,
            name: newName,
            recording,
        });

        const saved = await PromptAAS.save(record);

        return saved;
    }

    @CloudFunction()
    async listMyPromptAASHistory(
        fbAuth: AuthDTO,
        pagination: Pagination,
        @Param('serviceId') serviceId?: string,
    ) {
        const user = await fbAuth.assertUser();

        let query: any;
        if(serviceId) {
          query = await PromptAASHistory.DB.collection(`promptAAS/${serviceId}/promptAASHistory`);
        } else {
          query = await PromptAASHistory.DB.collectionGroup('promptAASHistory').where('uid', '==', user.uid);
        }

        const totalPromise = query.count().get();

        for (const [key, direction] of pagination.getSort() || []) {
          query = query.orderBy(key, direction);
        }

        const records = await PromptAASHistory.fromFirestoreQuery(
          query.offset(pagination.getOffset()).limit(pagination.getLimit())
        );

        return pagination.setMeta(records, { total: (await totalPromise).data().count });
    }
}
