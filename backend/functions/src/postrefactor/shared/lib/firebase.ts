import { Also, AutoCastableMetaClass, Combine, Prop, PropOptions, RPCEnvelope, RPCOptions, RPC_TRANSFER_PROTOCOL_META_SYMBOL, TPM, extractTransferProtocolMeta, isAutoCastableClass, isConstructor, marshalErrorLike, rpcExport, stringifyErrorLike } from 'civkit';
import _ from 'lodash';
import { Readable } from 'stream';

import type { FunctionsErrorCode } from 'firebase-functions/lib/common/providers/https';
import { https } from 'firebase-functions';

const firebaseErrorMap = new WeakMap<typeof AutoCastableMetaClass, typeof AutoCastableMetaClass>();

export const FIREBASE_ERROR_NUMBER_MAP = new Map<number, FunctionsErrorCode>([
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

function firebaseErrorIfy(origClass: typeof AutoCastableMetaClass | any) {
    if (firebaseErrorMap.has(origClass)) {
        return firebaseErrorMap.get(origClass)!;
    }

    if (!isAutoCastableClass(origClass)) {
        return origClass || Object;
    }

    const typeName = `FirebaseFlavored${origClass.name}`;
    const tpm = extractTransferProtocolMeta(origClass.prototype);
    const fbCode = _.snakeCase(FIREBASE_ERROR_NUMBER_MAP.get(tpm?.code || 500) || 'unknown').toUpperCase();

    class WrappedError extends AutoCastableMetaClass {
        @Prop({
            type: String, default: fbCode, required: true,
            desc: 'Firebase error code.\n\nPer Firebase [spec](https://firebase.google.com/docs/reference/functions/firebase-functions.https.md#httpsfunctionserrorcode)',
            partOf: typeName,
        })
        status!: string;

        @Prop({
            type: String, required: true,
            desc: 'Error message.',
            partOf: typeName,
        })
        message!: string;

        @Prop({
            type: origClass,
            desc: 'The error details.',
            partOf: typeName,
        })
        details?: any;
    }

    Object.defineProperty(WrappedError, 'name', { value: typeName });

    firebaseErrorMap.set(origClass, WrappedError);

    return WrappedError;
}

export class FirebaseCompatEnvelope extends RPCEnvelope {
    override async wrap(data: any, meta?: object) {
        let code = 200;
        let status = 20000;
        let wrapOutput = true;
        const draft = await rpcExport(data);
        const tpm = extractTransferProtocolMeta(draft) || extractTransferProtocolMeta(data);

        if (tpm) {
            code = tpm.code || code;
            status = tpm.status || code;
        }

        if (
            draft instanceof Readable ||
            (typeof draft?.pipe === 'function') ||
            Buffer.isBuffer(draft)
        ) {
            wrapOutput = false;
        }

        return {
            tpm: {
                code: 200,
                status: 20000,
                contentType: wrapOutput ? 'application/json' : undefined,
                ...tpm
            },
            output: wrapOutput ? {
                code,
                status,
                result: draft,
                meta
            } : draft
        };
    }

    override describeWrap(rpcOptions: RPCOptions) {
        const envelopeClassName = this.constructor.name;
        const wrappedPropOptions: PropOptions<any> = {};
        if (rpcOptions.returnArrayOf) {
            wrappedPropOptions.arrayOf = rpcOptions.returnArrayOf;
        } else if (rpcOptions.returnDictOf) {
            wrappedPropOptions.dictOf = rpcOptions.returnDictOf;
        }

        let errorTypes;
        if (rpcOptions.throws) {
            const origErrorTypes = Array.isArray(rpcOptions.throws) ? rpcOptions.throws : [rpcOptions.throws];

            errorTypes = origErrorTypes.map((origErrCls) => {

                const errType = firebaseErrorIfy(origErrCls);
                const clsTpm = extractTransferProtocolMeta(isConstructor(origErrCls) ? origErrCls.prototype : origErrCls);
                const code = clsTpm?.code || 500;
                const status = clsTpm?.status || code * 100;


                @TPM({
                    contentType: 'application/json',
                    ...clsTpm,
                    code,
                    status,
                })
                @Also({
                    openapi: {
                        primitive: true
                    }
                })
                class WrappedError extends AutoCastableMetaClass {
                    @Prop({
                        type: errType, required: true,
                        desc: 'The error payload you expect',
                        partOf: envelopeClassName,
                    })
                    error!: any;
                }

                Object.defineProperty(WrappedError, 'name', {
                    value: `${this.constructor.name}Wrapped${origErrCls.name}`,
                });

                return WrappedError;
            });
        }

        if (
            wrappedPropOptions.arrayOf ||
            wrappedPropOptions.dictOf
        ) {
            @TPM({
                code: 200,
                status: 20000,
                contentType: 'application/json'
            })
            @Also({
                openapi: {
                    primitive: true
                }
            })
            class WrappedOutput extends AutoCastableMetaClass {
                @Prop({
                    type: Number, default: 200, required: true,
                    desc: 'Envelope code.\n\nMirror of HTTP status code',
                    partOf: envelopeClassName,
                })
                code!: number;

                @Prop({
                    type: Number, default: 20000, required: true,
                    desc: 'Envelope status.\n\nIn extension to HTTP status code',
                    partOf: envelopeClassName,
                })
                status!: number;

                @Prop({
                    ..._.pick(wrappedPropOptions, ['arrayOf', 'dictOf']),
                    desc: 'The result payload you expect',
                    partOf: envelopeClassName,
                })
                result!: any;

                @Prop({
                    type:
                        Array.isArray(rpcOptions.returnMetaType) ?
                            Combine(...rpcOptions.returnMetaType) :
                            rpcOptions.returnMetaType,
                    desc: 'The metadata that the payload sometimes came with',
                    partOf: envelopeClassName,
                })
                meta?: any;
            }

            const types = wrappedPropOptions.arrayOf || wrappedPropOptions.dictOf;

            const typeNames = Array.isArray(types) ? types.map((x) => x.name).filter(Boolean).join('And') : types.name;
            const metaNames = Array.isArray(rpcOptions.returnMetaType) ?
                rpcOptions.returnMetaType.map((x) => x.name).filter(Boolean).join('And') :
                rpcOptions.returnMetaType?.name;

            Object.defineProperty(WrappedOutput, 'name', {
                value: `${this.constructor.name}Wrapped${typeNames}${metaNames ? `WithMeta${metaNames}` : ''}`,
            });

            return {
                ..._.omit(rpcOptions, ['returnType', 'returnArrayOf', 'returnDictOf']),
                returnType: WrappedOutput as any,
                throws: errorTypes,
            };
        }
        const types = Array.isArray(rpcOptions.returnType) ? rpcOptions.returnType : [rpcOptions.returnType];
        const finalTypes = types.map((x) => {
            if (
                x === Readable ||
                (x?.prototype instanceof Readable) ||
                (typeof x?.prototype?.pipe) === 'function'
            ) {
                return x;
            } else if (
                x === Buffer ||
                x?.prototype instanceof Buffer
            ) {
                return x;
            }

            @Also({
                openapi: {
                    primitive: true
                }
            })
            class WrappedOutput extends AutoCastableMetaClass {

                protected get [RPC_TRANSFER_PROTOCOL_META_SYMBOL]() {
                    return {
                        code: 200,
                        status: 20000,
                        contentType: 'application/json',
                        ...x?.prototype?.[RPC_TRANSFER_PROTOCOL_META_SYMBOL],
                    };
                }

                @Prop({
                    type: Number, default: 200, required: true,
                    partOf: envelopeClassName,
                    desc: 'Envelope code.\n\nMirror of HTTP status code',
                })
                code!: number;

                @Prop({
                    type: Number, default: 20000, required: true,
                    partOf: envelopeClassName,
                    desc: 'Envelope status.\n\nIn extension to HTTP status code',
                })
                status!: number;

                @Prop({
                    type: x,
                    partOf: envelopeClassName,
                    desc: `The result payload you expect`,
                })
                result!: typeof x;

                @Prop({
                    type:
                        Array.isArray(rpcOptions.returnMetaType) ?
                            Combine(...rpcOptions.returnMetaType) :
                            rpcOptions.returnMetaType,
                    partOf: envelopeClassName,
                    desc: 'The metadata that the payload sometimes came with',
                })
                meta?: any;
            }

            const metaNames = Array.isArray(rpcOptions.returnMetaType) ?
                rpcOptions.returnMetaType.map((x) => x.name).filter(Boolean).join('And') :
                rpcOptions.returnMetaType?.name;

            Object.defineProperty(WrappedOutput, 'name', {
                value: `${this.constructor.name}Wrapped${x?.name}${metaNames ? `WithMeta${metaNames}` : ''}`,
            });

            return WrappedOutput;
        });

        return {
            ..._.omit(rpcOptions, ['returnType', 'returnArrayOf', 'returnDictOf']),
            returnType: finalTypes as any[],
            throws: errorTypes,
        };
    }


    override async wrapError(err: any) {
        let draft = await rpcExport(err);

        if (draft instanceof https.HttpsError) {
            const tpm = extractTransferProtocolMeta(err);

            return {
                tpm: {
                    code: draft.httpErrorCode.status,
                    status: draft.httpErrorCode.status * 100,
                    contentType: 'application/json',
                    ...tpm,
                },
                output: {
                    error: {
                        status: draft.httpErrorCode.canonicalName,
                        message: draft.message || stringifyErrorLike(err),
                        details: draft.details
                    }
                }
            };
        }

        if (err === draft) {
            draft = marshalErrorLike(err);
        }

        if (!(draft.code && draft.status && draft.message)) {
            draft = {
                code: 500,
                status: 50000,
                message: 'Unknown error',
                ...draft,
            };
        }

        const tpm = extractTransferProtocolMeta(err);

        return {
            tpm: {
                code: 500,
                status: 50000,
                contentType: 'application/json',
                ...tpm,
            },
            output: {
                error: {
                    status: _.snakeCase(FIREBASE_ERROR_NUMBER_MAP.get(tpm?.code || 500) || 'unknown').toUpperCase(),
                    message: draft.readableMessage || draft.message || stringifyErrorLike(err),
                    details: draft
                }
            }
        };
    }
}