import { AbstractLogger } from 'civkit';
import { container, singleton } from 'tsyringe';
import _ from 'lodash';
import * as functions from 'firebase-functions';
import { Writable } from 'stream';

(process.env as any).toJSON = function toJSON() {
    return 'Global process env object is omitted from output for security reasons';
};

class FirebaseLogTargetStream extends Writable {
    constructor() {
        super({ objectMode: true });
    }

    override _write(chunk: Record<string, any>, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
        const func = Reflect.get(functions.logger, chunk.level || 'debug') || functions.logger.debug;
        (chunk);
        const msg = chunk.service ? `[${chunk.service}] ${chunk.message}` : chunk.message;
        const dt = chunk.traceDt ? `[${chunk.traceDt}]` : '';
        func.call(functions.logger, `${dt}${msg}`, chunk);

        callback();
    }
}

@singleton()
export class Logger extends AbstractLogger {
    _targetStream!: FirebaseLogTargetStream;

    override init() {
        super.init(new FirebaseLogTargetStream());

        this.emit('ready');
    }

}


const logger = container.resolve(Logger);

export default logger;
