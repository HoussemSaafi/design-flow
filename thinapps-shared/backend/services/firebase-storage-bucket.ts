import { AsyncService } from 'civkit';
import { singleton, container } from 'tsyringe';
import _ from 'lodash';

import { Logger } from '../services/logger';

import { getStorage } from 'firebase-admin/storage';
import { Bucket, SaveOptions, File } from '@google-cloud/storage';

@singleton()
export class FirebaseStorageBucketControl extends AsyncService {
    logger = this.globalLogger.child({ service: this.constructor.name });

    bucket!: Bucket;

    constructor(
        protected globalLogger: Logger
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.bucket = getStorage().bucket();

        this.emit('ready');
    }

    async saveFile(path: string, buff: Buffer, opts?: SaveOptions) {
        const file = this.bucket.file(path);
        await file.save(buff, opts);

        return file;
    }

    async makePublic(file: File) {
        await file.makePublic();

        return file.publicUrl();
    }

    async savePublicFile(path: string, buff: Buffer, opts?: SaveOptions) {
        const r = await this.saveFile(path, buff, opts);

        return this.makePublic(r);
    }

    async deleteFile(path: string) {
        return this.bucket.file(path).delete();
    }

    async deletePrefix(prefix: string) {
        return this.bucket.deleteFiles({prefix});
    }

}

const instance = container.resolve(FirebaseStorageBucketControl);
export default instance;
