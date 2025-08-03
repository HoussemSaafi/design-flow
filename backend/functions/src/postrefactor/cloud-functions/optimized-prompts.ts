import { RPCHost, assignTransferProtocolMeta } from 'civkit';
import { singleton } from 'tsyringe';
import { Query } from 'firebase-admin/firestore';
import _ from 'lodash';
import { Workbook } from 'exceljs';
import {
    AuthDTO, Pagination, CloudFunction,
    Logger, TextCompletionService, CloudHTTPv2,
} from '../shared';
import { OptimizedPrompt } from '../db/prompt-optimizations';


@singleton()
export class OptimizedPromptHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected textCompletionService: TextCompletionService,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudFunction({
        runtime: {
            // enforceAppCheck: true
        }
    })
    async listMyPrompts(
        fbAuth: AuthDTO,
        pagination: Pagination,
        // pagination: AnchorBasedPagination
    ) {
        const uid = await fbAuth.assertUID();

        let query: Query = OptimizedPrompt.DB.collection(`users/${uid}/prompts`);
        const totalPromise = query.count().get();

        for (const [k, d] of pagination.getSort() || [['createdAt', 'desc'], ['id', 'desc']]) {
            query = query.orderBy(k, d);
        }

        query = query.offset(pagination.getOffset()).limit(pagination.getLimit());

        const records = await OptimizedPrompt.fromFirestoreQuery(query);

        return pagination.setMeta(records, { total: (await totalPromise).data().count });
    }

    @CloudHTTPv2({
        tags: ['PromptPerfect'],
        runtime: {
            memory: '512MiB',
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
        httpMethod: ['get', 'post'],
    })
    async exportMyPromptsAsXlsx(
        fbAuth: AuthDTO,
    ) {
        const uid = await fbAuth.assertUID();

        const query: Query = OptimizedPrompt.DB.collection(`users/${uid}/prompts`).orderBy('createdAt', 'desc');

        const records = await OptimizedPrompt.fromFirestoreQuery(query);

        const excelWorkBook = new Workbook();
        const nowDate = new Date();
        excelWorkBook.creator = 'PromptPerfect';
        excelWorkBook.lastModifiedBy = 'PromptPerfect';
        excelWorkBook.created = nowDate;
        excelWorkBook.modified = nowDate;

        const promptsSheet = excelWorkBook.addWorksheet('Prompts');
        const streamlineSheet = excelWorkBook.addWorksheet('Streamline');
        const fewshotSheet = excelWorkBook.addWorksheet('Few-shot');
        const othersSheet = excelWorkBook.addWorksheet('Others');

        for (const sheet of [promptsSheet, streamlineSheet, fewshotSheet, othersSheet]) {
            sheet.columns = [
                { header: 'ID', key: 'id', width: 22, outlineLevel: 0 },
                { header: 'Created At', key: 'createdAt', width: 15 },
                {
                    header: 'Original Prompt', key: 'prompt', width: 50,
                    style: { alignment: { wrapText: true } }
                },
                { header: 'Target Model', key: 'targetModel', width: 13 },
                { header: 'Enabled Features', key: 'features', width: 18, outlineLevel: 2, },
                { header: 'Iterations', key: 'iterations', width: 12, outlineLevel: 2, },
                {
                    header: 'Optimized Prompt', key: 'promptOptimized', width: 100,
                    style: { alignment: { wrapText: true } }
                },
                { header: 'Optimization Explain', key: 'explain', width: 50, style: { alignment: { wrapText: true } } },
                { header: 'Credit Cost', key: 'credits', width: 12, outlineLevel: 2, },
                { header: 'Language', key: 'language', width: 12 },
                {
                    header: 'Preview Results - Before', key: 'previewResultsBefore', width: 100,
                    style: { alignment: { wrapText: true } },
                    outlineLevel: 1,
                },
                {
                    header: 'Preview Results - After', key: 'previewResultsAfter', width: 100,
                    style: { alignment: { wrapText: true } },
                    outlineLevel: 1,
                },
            ];
        }

        for (const record of records) {
            const patched = {
                id: record.id,
                createdAt: record.createdAt,
                prompt: record.prompt,
                targetModel: record.targetModel,
                features: record.features.join(', '),
                iterations: record.iterations,
                promptOptimized: record.promptOptimized,
                explain: record.explain,
                credits: record.credits,
                language: record.language,
                previewResultsBefore: record.previewResults?.before,
                previewResultsAfter: record.previewResults?.after,
            };

            if (record.features.includes('streamline')) {
                streamlineSheet.addRow(patched);
            } else if (record.features.includes('fewshot')) {
                fewshotSheet.addRow(patched);
            } else if (
                record.features.includes('arena') ||
                record.features.includes('no_op') ||
                record.features.includes('no_before_preview')) {
                othersSheet.addRow(patched);
            } else {
                promptsSheet.addRow(patched);
            }
        }

        const buff = await excelWorkBook.xlsx.writeBuffer();

        return assignTransferProtocolMeta(buff, {
            contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            headers: {
                'Content-Disposition': `attachment; filename*=utf-8''${encodeURIComponent(`prompt-perfect-export-${uid}-${nowDate.valueOf()}.xlsx`)}`
            }
        });
    }
}
