import * as functions from 'firebase-functions';
import { CollectionReference, DocumentData, FieldValue } from 'firebase-admin/firestore';

enum LogLevel {
    DEBUG = 'DEBUG',
    INFO = 'INFO',
    ERROR = 'ERROR',
}

class Logger {
    private logsCollection: CollectionReference<DocumentData>;

    constructor(logsCollection: CollectionReference<DocumentData>) {
        this.logsCollection = logsCollection;
    }

    public info(message: string, additionalData?: Record<string, unknown>) {
        return this.log(LogLevel.INFO, message, additionalData);
    }

    public debug(message: string, additionalData?: Record<string, unknown>) {
        return this.log(LogLevel.DEBUG, message, additionalData);
    }

    public error(message: string, additionalData?: Record<string, unknown>) {
        return this.log(LogLevel.ERROR, message, additionalData);
    }

    private async log(logLevel: LogLevel, message: string, additionalData?: Record<string, unknown>): Promise<void> {
        // if (color === 'blue') {
        //     message = `\x1b[34m${message}\x1b[0m`;
        // } else if (color === 'green') {
        //     message = `\x1b[32m${message}\x1b[0m`;
        // }

        if (logLevel === LogLevel.INFO) {
            functions.logger.info(`${logLevel}: ${message}`);
        }

        const logEntry = {
            ...additionalData,
            level: logLevel,
            message: message,
            timestamp: FieldValue.serverTimestamp(),
        };

        try {
            await this.logsCollection.doc(new Date().toISOString()).set(logEntry);
        } catch (e) {
            functions.logger.error('Error while logging', e);
        }
    }
}

export { Logger };
