import { ApplicationError } from 'civkit';

import * as functionsV1 from 'firebase-functions/v1';
import * as functionsV2 from 'firebase-functions/v2';
import { CallableRequest, CallableFunction } from 'firebase-functions/v2/https';

import type { FunctionsErrorCode } from 'firebase-functions/lib/common/providers/https';

const FIREBASE_ERROR_NUMBER_MAP = new Map<number | string, FunctionsErrorCode>([
    [200, 'ok'],
    [201, 'ok'],
    [202, 'ok'],
    [400, 'invalid-argument'],
    [401, 'unauthenticated'],
    [403, 'permission-denied'],
    [404, 'not-found'],
    [409, 'already-exists'],
    [412, 'failed-precondition'],
    [413, 'out-of-range'],
    [422, 'data-loss'],
    [429, 'resource-exhausted'],
    [499, 'cancelled'],
    [501, 'unimplemented'],
    [503, 'unavailable'],
    [500, 'internal'],
]);

type CallableOptions = functionsV2.https.CallableOptions & { loginRequired?: boolean };

function onCall<T = any, R = any | Promise<any>>(handler: (request: CallableRequest<T>) => R): CallableFunction<T, R>;

function onCall<T = any, R = any | Promise<any>>(
    opts: CallableOptions,
    handler: (request: CallableRequest<T>) => R
): CallableFunction<T, R>;

function onCall<T = any, R = any | Promise<any>>(
    optsOrHandler: CallableOptions | ((req: CallableRequest<T>) => R),
    handler?: (req: CallableRequest<T>) => R
) {
    let opts;
    if (arguments.length === 1) {
        opts = {};
        handler = optsOrHandler as (req: CallableRequest) => R;
    } else {
        opts = optsOrHandler as CallableOptions;
    }

    const { loginRequired = true } = opts || { loginRequired: true };

    const run = async (req: CallableRequest) => {
        if (loginRequired && !req.auth) {
            throw new functionsV2.https.HttpsError(
                'failed-precondition',
                'The function must be called while authenticated.'
            );
        }

        try {
            return await handler!(req);
        } catch (error) {
            const url = `https://${req.rawRequest.hostname}${req.rawRequest.originalUrl}`;
            functionsV2.logger.error(`https.onCall error: ${url}`, error);
            if (error instanceof ApplicationError) {
                throw new functionsV2.https.HttpsError(
                    FIREBASE_ERROR_NUMBER_MAP.get(error.code) || 'internal',
                    error.message
                );
            }

            if (error instanceof functionsV2.https.HttpsError || error instanceof functionsV1.https.HttpsError) {
                throw error;
            }
            throw new functionsV2.https.HttpsError('internal', 'Internal error');
        }
    };

    return functionsV2.https.onCall(
        {
            ...opts,
            serviceAccount: 'prompt-ops@appspot.gserviceaccount.com',
        },
        run
    );
}

export { onCall };
