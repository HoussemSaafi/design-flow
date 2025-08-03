import { AbstractTempFileManger } from 'civkit';
import { container, singleton } from 'tsyringe';
import os from 'os';

@singleton()
export class TempFileManager extends AbstractTempFileManger {

    rootDir!: string;

    constructor() {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.rootDir = os.tmpdir();

        await super.init();

        this.emit('ready');
    }

}

const tempFileManager = container.resolve(TempFileManager);

export default tempFileManager;
