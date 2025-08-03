import { Configuration, OpenAIApi } from 'openai';
import { Bucket, File } from '@google-cloud/storage';
import { getStorage } from 'firebase-admin/storage';

import { cosineSimilarity } from '../utils';
import { defineSecret } from 'firebase-functions/params';

const openaiApiKey = defineSecret('OPENAI_API_KEY');

class Memory {
    private storageBucket: Bucket;
    private vectorDb: Record<string, number[]>;
    private openaiApiKey: string;
    private file: File;

    constructor(storagePath: string) {
        this.storageBucket = getStorage().bucket();
        this.openaiApiKey = openaiApiKey.value();
        this.file = this.storageBucket.file(storagePath);
        this.vectorDb = {};
    }

    public async readFromMemory(thought: string, limit: number = 5) {
        await this.load(); // TODO: load only once, not on every read
        const thoughtVector = (await this.getEmbedding([thought]))[0];
        return this.findNearest(thoughtVector, limit);
    }

    public async writeToMemory(reflections: string[]) {
        if (reflections.length === 0) {
            return;
        }

        const reflectionVectors = await this.getEmbedding(reflections);

        for (let i = 0; i < reflections.length; i++) {
            this.vectorDb[reflections[i]] = reflectionVectors[i];
        }

        await this.persist();
    }

    private async getEmbedding(input: string[], model = 'text-embedding-ada-002') {
        const configuration = new Configuration({ apiKey: this.openaiApiKey });
        const openai = new OpenAIApi(configuration);

        const res = await openai.createEmbedding({ input, model }, { timeout: 10000 });
        const embeddingObjs = res.data.data;
        return embeddingObjs.sort((a, b) => a.index - b.index).map((obj) => obj.embedding);
    }

    private findNearest(thought_vector: number[], limit: number, min_similarity: number = 0.7) {
        // find the most similar results that don't surpass the min_similarity

        // attach cosine similarity to each vector
        const similarity = Object.entries(this.vectorDb).map(([reflection, vector]) => {
            return {
                reflection: reflection,
                vector: vector,
                similarity: cosineSimilarity(thought_vector, vector),
            };
        });

        // sort by similarity
        similarity.sort((a, b) => b.similarity - a.similarity);

        // filter by min_similarity and take the top 'limit'
        return similarity.filter((s) => s.similarity >= min_similarity).slice(0, limit);
    }

    private async load() {
        try {
            const data = (await this.file.download())[0].toString();
            this.vectorDb = JSON.parse(data);
        } catch (error) {
            this.vectorDb = {};
            await this.persist();
        }
    }

    private async persist() {
        await this.file.save(JSON.stringify(this.vectorDb));
    }

    public async deleteMemories() {
        this.vectorDb = {};
        await this.persist();
    }
}

export { Memory };
