import {
    RPCHost,
    OperationNotAllowedError,
    ResourcePolicyDenyError,
    marshalErrorLike,
    ParamValidationError,
} from 'civkit';
import { singleton } from 'tsyringe';
import { CollectionReference, FieldValue, getFirestore } from 'firebase-admin/firestore';
import _ from 'lodash';
import { Readable, isReadable, once } from 'stream';

import {
    AuthDTO,
    Param,
    Logger,
    LLMManager,
    OutputServerEventStream,
    CloudHTTPv2,
    ServiceDisabledError,
    CloudFunctionV2,
    Pagination,
    Ctx,
} from '../postrefactor/shared';
import { CreditsControl } from '../postrefactor/shared/services/credits';

import { Database, QueryHistory } from './db';
import {
    createExampleDatabaseFarewellRhymes,
    createExampleDatabaseJinaAIInternship,
    createExampleDatabaseR2TransformMatrix,
} from './examples';
import * as prompts from './prompts';

const db = getFirestore();

type RowsRef = CollectionReference<{ value: string }>;

function isValidFirestoreDocumentId(documentId: string) {
    /*
    Constraints on document IDs (https://firebase.google.com/docs/firestore/quotas#collections_documents_and_fields):
        - Must be valid UTF-8 characters
        - Must be no longer than 1,500 bytes
        - Cannot contain a forward slash (/)
        - Cannot solely consist of a single period (.) or double periods (..)
        - Cannot match the regular expression __.*__
    */

    // Check UTF-8 byte length
    const byteLength = Buffer.from(documentId).length;
    // eslint-disable-next-line @typescript-eslint/no-magic-numbers
    if (byteLength > 1500 || byteLength === 0) {
        return false;
    }

    // Regex pattern to check for other constraints
    const pattern = /^(?!^\.$)(?!^\.\.$)(?!^__.*__)[^/]*$/;
    return pattern.test(documentId);
}

@singleton()
export class DatabaseHost extends RPCHost {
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

    @CloudHTTPv2({
        tags: ['Database'],
        httpMethod: ['get', 'post'],
        path: '/db/:id/query',
        runtime: {
            memory: '512MiB',
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
            timeoutSeconds: 540,
        },
        returnType: [String, Object],
    })
    async db_runQuery(
        fbAuth: AuthDTO,
        @Ctx() ctx: any,
        @Param('id', { required: true }) id: string,
        @Param('query', { required: true }) query: string,
        @Param('stream', { required: true, default: false }) stream: boolean,
    ) {
        const record = await Database.fromFirestore(id);
        if (!record) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        let ignoreUnavailable = false;

        const userId = await fbAuth.solveUID();
        if (!record.openToPublic) {
            if (!userId || record.userId !== userId) {
                throw new OperationNotAllowedError('You do not have permission to access this resource');
            }
        }

        if (userId && record.userId === userId && (fbAuth.idToken || fbAuth.idTokenParsed)) {
            ignoreUnavailable = true;
        }

        if (!record.available && !ignoreUnavailable) {
            throw new OperationNotAllowedError('This service is currently unavailable');
        }

        if (!record.quota || record.quota <= 0) {
            throw new ServiceDisabledError('This service has reached its quota');
        }

        let outputStream: OutputServerEventStream | undefined;
        if (stream) {
            outputStream = new OutputServerEventStream();
        }

        const creditRecord = await this.creditsControl.secureLocalCreditRecordFor(record.userId);

        const historyRecord = QueryHistory.from({
            userId: record.userId,
            databaseId: id,
            query,
            stream,
            createdAt: new Date(),
            requestIpAddress: ctx.req.headers['x-forwarded-for'] || ctx.req.connection.remoteAddress,
        });
        const historyDoc = await QueryHistory.save(historyRecord, `${Database.collectionName}/${id}/dbQueryHistory`);

        const rowsRef = record._ref!.collection('rows') as RowsRef;

        const existingRow = await rowsRef.doc(query).get();
        if (existingRow.exists) {
            const row = existingRow.data();
            await historyDoc._ref!.update({ response: row?.value || '' });
            if (outputStream) {
                outputStream.push(row?.value || '');
                outputStream.end();
                return outputStream;
            }

            return row?.value || '';
        } else if (!record.interpolate) {
            await historyDoc._ref!.update({ response: '' });

            if (outputStream) {
                outputStream.push('');
                outputStream.end();
                return outputStream;
            }

            return '';
        }

        if (!this.llmManager.hasModel(record.model)) {
            throw new ResourcePolicyDenyError(`Unsupported model: ${record.model}`);
        }

        const { systemPrompt, userPrompt } = await prompts.version1(rowsRef, query);

        let final;

        const temperature = record.getTemperature();

        try {
            const r = await this.llmManager.run(record.model, {
                prompt: userPrompt,
                options: {
                    system: systemPrompt,
                    modelSpecific: {
                        ...record.modelParameters,
                        temperature,
                    },
                    ...record.modelParameters,
                    temperature,
                    n: 1, // Otherwise may be exploited.
                    stream,
                },
            });

            await record._ref!.update({
                lastAccessedAt: FieldValue.serverTimestamp(),
            });

            if (isReadable(r as any)) {
                const llmStream = r as any as Readable;
                const output: string[] = [];

                llmStream.on('data', (sse: string) => {
                    output.push(sse);
                    if (outputStream) {
                        outputStream.push(sse);
                    }
                });

                llmStream.on('error', async (err: any) => {
                    if (outputStream) {
                        outputStream.end();
                    }
                    await historyDoc._ref!.update({ error: JSON.stringify(marshalErrorLike(err)) });
                });

                once(llmStream, 'close')
                    .then(async () => {
                        await historyDoc._ref!.update({ response: output.join('') });
                    })
                    .catch(async (err) => {
                        await historyDoc._ref!.update({ error: JSON.stringify(marshalErrorLike(err)) });
                    })
                    .finally(() => {
                        if (outputStream) {
                            outputStream.end();
                        }
                    });
                final = outputStream;
            } else {
                final = r;
                await historyDoc._ref!.update({ response: final });
            }
        } catch (err: any) {
            this.logger.warn(`Database ${id} failed: ${marshalErrorLike(err)}`);
            await historyDoc._ref!.update({ error: JSON.stringify(marshalErrorLike(err)) });
            if (outputStream) {
                final = outputStream;
                outputStream.push(JSON.stringify({ error: marshalErrorLike(err) }));
                outputStream.end();
            } else {
                throw err;
            }
        }

        if ((creditRecord.memberLevel || 0) < 99) {
            await record._ref!.update({ quota: Database.OPS.increment(-1), timesRan: Database.OPS.increment(1) });
        }

        return final;
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_addOrUpdateRows(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('rows', { required: true }) rows: { key: string; value: string }[],
    ) {
        const uid = await fbAuth.assertUID();
        const record = await Database.fromFirestore(id);

        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const invalidKeys = rows.filter((row) => !isValidFirestoreDocumentId(row.key)).map((row) => row.key);
        if (invalidKeys.length > 0) {
            throw new ParamValidationError(`Invalid keys: '${invalidKeys.join("', '")}'`);
        }

        const rowsRef = record._ref!.collection('rows') as RowsRef;

        for (const r of rows) {
            await rowsRef.doc(r.key).set({ value: r.value }, { merge: true });
        }

        return { success: true };
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_deleteRows(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('keys', { required: true }) keys: string[],
    ) {
        const uid = await fbAuth.assertUID();
        const record = await Database.fromFirestore(id);

        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const invalidKeys = keys.filter((k) => !isValidFirestoreDocumentId(k));
        if (invalidKeys.length > 0) {
            throw new ParamValidationError(`Invalid keys: '${invalidKeys.join("', '")}'`);
        }

        const rowsRef = record._ref!.collection('rows') as RowsRef;

        for (const key of keys) {
            await rowsRef.doc(key).delete();
        }

        return { success: true };
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_create(
        fbAuth: AuthDTO,
        @Param('name', { required: true }) name: string,
        @Param('model', { required: true }) model: string,
        @Param('modelParameters', { dictOf: [Number, Boolean, String] })
        modelParameters?: Record<string, number | boolean | string>,
        @Param('openToPublic', { default: false }) openToPublic?: boolean,
    ) {
        const uid = await fbAuth.assertUID();

        const query = Database.COLLECTION.where('userId', '==', uid).where('name', '==', name);
        if ((await query.count().get()).data().count > 0) {
            throw new ResourcePolicyDenyError('A database with this name already exists');
        }

        await this.creditsControl.decreaseCreditsFor(uid, 1, 'CREATE_NEW_DATABASE');

        const nowDate = new Date();
        const record = Database.from({
            userId: uid,
            openToPublic,
            name,
            model,
            modelParameters,
            quota: 20,
            createdAt: nowDate,
            updatedAt: nowDate,
            lastAccessedAt: nowDate,
        });

        const saved = await Database.save(record);

        return saved;
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_list(fbAuth: AuthDTO, pagination: Pagination) {
        const uid = await fbAuth.assertUID();

        let query = Database.COLLECTION.where('userId', '==', uid);

        // get total timesRan for all databases
        let snapshot = await query.get();

        const userDoc = await db.collection('users').doc(uid).get();
        const user = userDoc.data();

        if (snapshot.empty && user?.hasCreatedExampleDatabases !== true) {
            await createExampleDatabaseFarewellRhymes(uid);
            await createExampleDatabaseR2TransformMatrix(uid);
            await createExampleDatabaseJinaAIInternship(uid);

            await db.collection('users').doc(uid).update({ hasCreatedExampleDatabases: true });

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

        const records = await Database.fromFirestoreQuery(
            query.offset(pagination.getOffset()).limit(pagination.getLimit()),
        );

        return pagination.setMeta(records, { total: (await totalPromise).data().count, totalRuns: totalRuns });
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_delete(fbAuth: AuthDTO, @Param('id') id: string) {
        const uid = await fbAuth.assertUID();

        const record = await Database.fromFirestore(id);
        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        await record._ref!.delete();

        const historyRecord = Database.DB.collection(`${Database.collectionName}/${id}/dbQueryHistory`).orderBy(
            '__name__',
        );
        const rowsRecord = Database.DB.collection(`${Database.collectionName}/${id}/rows`).orderBy('__name__');
        await Promise.all([Database.deleteQueryBatch(historyRecord), Database.deleteQueryBatch(rowsRecord)]);

        return record;
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_getSingle(fbAuth: AuthDTO, @Param('id') id: string) {
        const uid = await fbAuth.assertUID();

        const record = await Database.fromFirestore(id);
        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const rowsRef = record._ref!.collection('rows') as RowsRef;
        const rowsSnapshot = await rowsRef.get();
        const rows = rowsSnapshot.docs.map((doc) => {
            return { key: doc.id, value: doc.data().value };
        });

        return { ...record, rows };
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_patch(
        fbAuth: AuthDTO,
        @Param('id') id: string,
        @Param('name') name: string,
        @Param('openToPublic') openToPublic?: boolean,
        @Param('available') available?: boolean,
        @Param('model') model?: string,
        @Param('interpolate') interpolate?: boolean,
        @Param('modelParameters', { dictOf: [Number, Boolean, String] })
        modelParameters?: Record<string, number | boolean | string>,
        @Param('randomness') randomness?: 'deterministic' | 'random' | 'highly_random',
    ) {
        const uid = await fbAuth.assertUID();

        const record = await Database.fromFirestore(id);
        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const patch: any = {
            updatedAt: FieldValue.serverTimestamp(),
        };

        if (name !== undefined && name !== record.name) {
            const query = Database.COLLECTION.where('userId', '==', uid).where('name', '==', name);
            if ((await query.count().get()).data().count > 0) {
                throw new ResourcePolicyDenyError('A database with this name already exists');
            }
            patch.name = name;
        }
        if (openToPublic !== undefined) {
            patch.openToPublic = openToPublic;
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
        if (interpolate !== undefined) {
            patch.interpolate = interpolate;
        }
        if (randomness !== undefined) {
            patch.randomness = randomness;
        }

        await record._ref!.set(patch, { merge: true });

        const updated = await Database.fromFirestore(id);
        return updated;
    }

    @CloudFunctionV2({
        runtime: {
            secrets: ['STRIPE_SECRET_KEY'],
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_recharge(
        fbAuth: AuthDTO,
        @Param('id', { required: true }) id: string,
        @Param('creditsAmount', { required: true, validate: (x: number) => x > 0 && _.isInteger(x) })
        creditsAmount: number,
    ) {
        const uid = await fbAuth.assertUID();
        const record = await Database.fromFirestore(id);
        if (record?.userId !== uid) {
            throw new OperationNotAllowedError('You do not have permission to access this resource');
        }

        const creditRecord = await this.creditsControl.decreaseCreditsFor(
            uid,
            creditsAmount,
            'PURCHASE_DATABASE_QUOTA',
            { targetId: id },
        );

        const memberLevel = creditRecord.memberLevel || 0;

        let amount = creditsAmount * 10;
        if (memberLevel >= 3) {
            amount = creditsAmount * 50;
        } else if (memberLevel >= 2) {
            amount = creditsAmount * 30;
        } else if (memberLevel >= 1) {
            amount = creditsAmount * 20;
        }

        await record._ref!.update({ quota: Database.OPS.increment(amount) });

        const updated = await Database.fromFirestore(id);
        return updated;
    }

    @CloudFunctionV2({
        runtime: {
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
    })
    async db_queryHistoryList(fbAuth: AuthDTO, pagination: Pagination, @Param('id') id?: string) {
        const uid = await fbAuth.assertUID();

        let query: any;
        if (id) {
            query = QueryHistory.DB.collection(`${Database.collectionName}/${id}/dbQueryHistory`);
        } else {
            query = QueryHistory.DB.collectionGroup('dbQueryHistory').where('userId', '==', uid);
        }

        const totalPromise = query.count().get();
        for (const [key, direction] of pagination.getSort() || []) {
            query = query.orderBy(key, direction);
        }

        const records = await QueryHistory.fromFirestoreQuery(
            query.offset(pagination.getOffset()).limit(pagination.getLimit()),
        );

        return pagination.setMeta(records, { total: (await totalPromise).data().count });
    }
}
