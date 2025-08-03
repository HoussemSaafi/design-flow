import { CollectionReference } from 'firebase-admin/firestore';
import _ from 'lodash';

import { countGPTToken } from '../postrefactor/shared';

type RowsRef = CollectionReference<{ value: string }>;

async function getSampleEntries(rowsRef: RowsRef) {
    const rowsSnapshot = await rowsRef.get();
    const rows = _.sampleSize(rowsSnapshot.docs, 100);

    const entries = [];
    let totalTokens = 0;
    for (const row of rows) {
        entries.push({ key: row.id, value: row.data().value });
        const tokenCount = countGPTToken(`"${row.id}": "${row.data().value}"`);
        totalTokens += tokenCount;
        if (totalTokens > 1000) {
            break;
        }
    }

    return entries;
}

async function version1(rowsRef: RowsRef, query: string) {
    const entries = await getSampleEntries(rowsRef);

    const entriesMap: Record<string, string> = {};
    for (const entry of entries) {
        entriesMap[entry.key] = entry.value;
    }

    let systemPrompt = 'You are a LLM database.';
    systemPrompt += ' Your task is to examine data entries and then, when a user provides an input,';
    systemPrompt += ' return a response that follows a similar pattern to the entries in the database.\n\n';
    systemPrompt += `#### START OF DATA ENTRIES\n${JSON.stringify(entriesMap, null, 2)}\n#### END OF DATA ENTRIES`;
    systemPrompt += '\n\nAnswer user query following samples.';
    systemPrompt += ' Keep your answers short and not conversational.';
    systemPrompt += ' Only answer the query, no explanation.';
    systemPrompt +=
        '\nNote: Please politely decline the request if the input is not relevant to the samples, do not match the pattern, or are clearly trolling.';

    return { systemPrompt, userPrompt: query };
}

async function version2(rowsRef: RowsRef, query: string) {
    const entries = await getSampleEntries(rowsRef);
    const entriesStr = entries.map((obj) => `${obj.key}=${obj.value}`).join('\n');

    const userPrompt = `You are solving a brain teaser involving a series of logical deductions and critical thinking skills and innovative solutions.
Only answer the query, no explanation.

${entriesStr}

    Find the pattern and try your best guess on:
    ${query}=`;

    return { systemPrompt: '', userPrompt };
}

export { version1, version2 };
