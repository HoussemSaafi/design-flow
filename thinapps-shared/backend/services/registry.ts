/* eslint-disable @typescript-eslint/no-magic-numbers */
import { ExpressRegistry, ApplicationError, RPCOptions, LoggerInterface, IntegrityEnvelope, setupTraceId, marshalErrorLike, OpenAPIManager, AsyncService } from 'civkit';
import { container, singleton } from 'tsyringe';
import * as functions from 'firebase-functions/v1';
import * as functionsV2 from 'firebase-functions/v2';
import express from 'express';
import cors from 'cors';
import type { FunctionsErrorCode } from 'firebase-functions/lib/common/providers/https';
import { defineSecret } from 'firebase-functions/params';
import { SECRETS } from './secrets';
import { TempFileManager } from './temp';
import { Logger } from './logger';
import _ from 'lodash';
import { AsyncContext } from './async-context';

export interface CloudFunctionOptions extends RPCOptions {
    cloudFunctionType: 'onCall';
    runtime?: functions.RuntimeOptions;
}

export interface CloudFunctionV2Options extends RPCOptions {
    cloudFunctionType: 'onCall2';
    runtime?: functionsV2.https.CallableOptions;
}

export interface HTTPFunctionOptions extends RPCOptions {
    cloudFunctionType: 'onRequest';
    runtime?: functions.RuntimeOptions;
    method?: ('get' | 'post' | 'put' | 'delete' | 'patch' | 'head' | 'options') |
    Array<('get' | 'post' | 'put' | 'delete' | 'patch' | 'head' | 'options')>;
}

export interface HTTPFunctionV2Options extends RPCOptions {
    cloudFunctionType: 'onRequest2';
    runtime?: functionsV2.https.HttpsOptions;
    method?: ('get' | 'post' | 'put' | 'delete' | 'patch' | 'head' | 'options') |
    Array<('get' | 'post' | 'put' | 'delete' | 'patch' | 'head' | 'options')>;
}

export const ERROR_NUMBER_MAP = new Map<number, FunctionsErrorCode>([
    [200, 'ok'],
    [201, 'ok'],
    [202, 'ok'],
    [400, 'invalid-argument'],
    [401, 'unauthenticated'],
    [403, 'permission-denied'],
    [404, 'not-found'],
    [409, 'already-exists'],
    [413, 'out-of-range'],
    [422, 'data-loss'],
    [429, 'resource-exhausted'],
    [451, 'invalid-argument'],
    [503, 'unavailable'],
    [500, 'internal'],
]);

@singleton()
export class CloudFunctionRegistry extends ExpressRegistry {
    static override envelope = IntegrityEnvelope;

    title = 'ThinApps';
    version = '1.0';
    logger!: LoggerInterface;
    container = container;
    tempFileManager: TempFileManager;

    constructor(
        tempFileManager: TempFileManager,
        protected globalLogger: Logger,
        public ctxMgr: AsyncContext,
    ) {
        super(...arguments);
        this.tempFileManager = tempFileManager;

        process.nextTick(async () => {
            await this.serviceReady();
        });
    }

    override async init() {
        await this.dependencyReady();
        this.logger = this.globalLogger.child({ service: this.constructor.name });
        this.emit('ready');
    }

    CloudFunction(options?: Partial<CloudFunctionOptions>) {
        const mangledOptions: Partial<CloudFunctionOptions> = {
            cloudFunctionType: 'onCall'
        };
        if (typeof options === 'string') {
            mangledOptions['name'] = options;
        } else if (options) {
            Object.assign(mangledOptions, options);
        }

        const r = this.RPCMethod(mangledOptions);

        return r;
    }
    CloudFunctionV2(options?: Partial<CloudFunctionV2Options>) {
        const mangledOptions: Partial<CloudFunctionV2Options> = {
            cloudFunctionType: 'onCall2'
        };
        if (typeof options === 'string') {
            mangledOptions['name'] = options;
        } else if (options) {
            Object.assign(mangledOptions, options);
        }

        const r = this.RPCMethod(mangledOptions);

        return r;
    }

    CloudHTTP(options?: Partial<HTTPFunctionOptions>) {
        const mangledOptions: Partial<HTTPFunctionOptions> = {
            cloudFunctionType: 'onRequest'
        };
        if (typeof options === 'string') {
            mangledOptions['name'] = options;
        } else if (options) {
            Object.assign(mangledOptions, options);
        }

        const r = this.RPCMethod(mangledOptions);

        return r;
    }

    CloudHTTPv2(options?: Partial<HTTPFunctionV2Options>) {
        const mangledOptions: Partial<HTTPFunctionV2Options> = {
            cloudFunctionType: 'onRequest2'
        };
        if (typeof options === 'string') {
            mangledOptions['name'] = options;
        } else if (options) {
            Object.assign(mangledOptions, options);
        }

        const r = this.RPCMethod(mangledOptions);

        return r;
    }

    exportAll() {
        const final: Record<string, Function> = {};
        for (const [name, options] of this.conf) {
            const { cloudFunctionType, runtime } = options as any;

            switch (cloudFunctionType) {

                case 'onCall': {
                    const rt = functions.runWith({
                        ...runtime,
                        secrets: [...SECRETS.map((x) => defineSecret(x)), ...(runtime?.secrets || [])]
                    });

                    final[name] = rt.https.onCall(async (data, context) => {
                        setupTraceId();
                        const rpcHost = this.host(name);
                        const hostIsAsyncService = rpcHost instanceof AsyncService;
                        if (hostIsAsyncService && rpcHost.serviceStatus !== 'ready') {
                            // RPC host may be crippled, if this is the case, assert its back up again.
                            this.logger.info(`${rpcHost.constructor.name} is not ready upon a request, trying to bring it up...`);
                            await rpcHost.serviceReady();
                            this.logger.info(`${rpcHost.constructor.name} recovered successfully`);
                        }
                        const secrets: Record<string, string> = {};
                        if (runtime?.secrets?.length) {
                            for (const secret of runtime.secrets) {
                                if (typeof secret === 'string') {
                                    secrets[secret] = defineSecret(secret).value();
                                } else if (secret) {
                                    secrets[secret.name] = secret.value();
                                }
                            }
                        }
                        try {
                            const r = await this.call(name, { ...data, __body__: data }, { env: { ...context, secrets } });

                            if (!r.succ) {
                                this.logger.warn(`Error serving incoming request`, { err: marshalErrorLike(r.err) });
                                if (r.err?.stack) {
                                    this.logger.warn(`Stacktrace: \n`, r.err?.stack);
                                }
                                throw r.err;
                            }

                            // Shame on you, firebase
                            return JSON.parse(JSON.stringify(r.output));
                        } catch (err: any) {
                            if (err instanceof ApplicationError) {
                                throw new functions.https.HttpsError(
                                    ERROR_NUMBER_MAP.get(err.code as number) || 'unknown', err.message, err.detail);
                            }

                            throw new functions.https.HttpsError('internal', err.message, err.stack);
                        }
                    });
                    break;
                }

                case 'onCall2': {
                    // const mappedName = _.kebabCase(name);
                    const mappedName = name;
                    final[mappedName] = functionsV2.https.onCall({
                        invoker: 'public',
                        ...options.runtime,
                        secrets: [...SECRETS.map((x) => defineSecret(x)), ...(runtime?.secrets || [])]
                    }, async (callableRequest) => {
                        setupTraceId();
                        await this.serviceReady();
                        const rpcHost = this.host(name);
                        const hostIsAsyncService = rpcHost instanceof AsyncService;
                        if (hostIsAsyncService && rpcHost.serviceStatus !== 'ready') {
                            // RPC host may be crippled, if this is the case, assert its back up again.
                            this.logger.info(`${rpcHost.constructor.name} is not ready upon a request, trying to bring it up...`);
                            await rpcHost.serviceReady();
                            this.logger.info(`${rpcHost.constructor.name} recovered successfully`);
                        }
                        const secrets: Record<string, string> = {};
                        if (runtime?.secrets?.length) {
                            for (const secret of runtime.secrets) {
                                if (typeof secret === 'string') {
                                    secrets[secret] = defineSecret(secret).value();
                                } else if (secret) {
                                    secrets[secret.name] = secret.value();
                                }
                            }
                        }
                        try {
                            const r = await this.call(name, { ...callableRequest.data, __body__: callableRequest.data }, { env: { ...callableRequest, secrets } });

                            if (!r.succ) {
                                this.logger.warn(`Error serving incoming request`, { err: marshalErrorLike(r.err) });
                                if (r.err?.stack) {
                                    this.logger.warn(`Stacktrace: \n`, r.err?.stack);
                                }
                                throw r.err;
                            }


                            // Shame on you, firebase
                            return JSON.parse(JSON.stringify(r.output));
                        } catch (err: any) {
                            if (err instanceof ApplicationError) {
                                throw new functionsV2.https.HttpsError(
                                    ERROR_NUMBER_MAP.get(err.code as number) || 'unknown', err.message, err.detail);
                            }

                            throw new functionsV2.https.HttpsError('internal', err.message, err.stack);
                        }
                    });

                    // const nameVec = mappedName.split('-');
                    // _.set(final, nameVec, final[mappedName])

                    break;
                }

                case 'onRequest': {
                    const expressApp = express();
                    expressApp.use(express.json());
                    expressApp.use(express.urlencoded({ extended: true }));
                    expressApp.use(cors());
                    expressApp.use((_req, _res, next) => {
                        setupTraceId();
                        next();
                    });

                    if (options.method) {
                        const methods = Array.isArray(options.method) ? options.method : [options.method];
                        for (const method of methods) {
                            const func = Reflect.get(expressApp, method);
                            if (func) {
                                func.call(expressApp, options.path, this.makeShimController(name));
                            }
                        }
                    } else {
                        expressApp.use(this.makeShimController(name));
                    }

                    const rt = functions.runWith({
                        invoker: 'public',
                        ...runtime,
                        secrets: [...SECRETS.map((x) => defineSecret(x)), ...(runtime?.secrets || [])]
                    });

                    final[name] = rt.https.onRequest(expressApp);

                    break;
                }

                case 'onRequest2': {
                    const expressApp = express();
                    expressApp.use(express.json());
                    expressApp.use(express.urlencoded({ extended: true }));
                    expressApp.use(cors());
                    expressApp.use((_req, _res, next) => {
                        setupTraceId();
                        next();
                    });
                    const openAPIManager = new OpenAPIManager();
                    expressApp.get('/', (_req, res) => {
                        res.redirect(301, '/docs');
                    });
                    expressApp.get('/docs', (req, res) => {
                        this.logger.info(`Incoming URL: ${req.url}, ${req.originalUrl}`);
                        const content = `
                        <!DOCTYPE html>
                        <html>
                          <head>
                            <title>Redoc</title>
                            <!-- needed for adaptive design -->
                            <meta charset="utf-8"/>
                            <meta name="viewport" content="width=device-width, initial-scale=1">
                            <link href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700" rel="stylesheet">

                            <!--
                            Redoc doesn't change outer page styles
                            -->
                            <style>
                              body {
                                margin: 0;
                                padding: 0;
                              }
                            </style>
                          </head>
                          <body>
                            <div id="redoc-container"></div>
                            <script src="https://cdn.jsdelivr.net/npm/redoc@latest/bundles/redoc.standalone.js"> </script>
                            <script>
                              document.addEventListener('DOMContentLoaded', function() {
                                    Redoc.init('openapi.json${new URL(req.originalUrl, `${req.protocol}://${req.hostname}`).search}',
                                    {},
                                    document.getElementById('redoc-container'),
                                    ()=> {
                                        const apiTitle = document.querySelector('.api-info>h1').innerText;
                                        if (apiTitle) {
                                            document.title = apiTitle;
                                        }
                                    });
                              });
                            </script>
                          </body>
                        </html>
                        `;

                        res.status(200).end(content);
                    });
                    expressApp.get('/openapi.json', (req, res) => {
                        this.logger.info(`Incoming URL: ${req.url}`);
                        const baseURL = new URL(req.url, `${req.protocol}://${req.hostname}`);
                        baseURL.pathname = baseURL.pathname.replace(new RegExp(`/openapi\\.json$`, 'i'), '').replace(/\/+$/g, '');
                        baseURL.search = '';
                        const content = openAPIManager.createOpenAPIObject(baseURL.toString(), {
                            info: {
                                title: this.title,
                                version: this.version,
                                description: `${this.title} openAPI documentations`,
                                'x-logo': {
                                    url: this.logoUrl || `https://www.openapis.org/wp-content/uploads/sites/3/2018/02/OpenAPI_Logo_Pantone-1.png`
                                }
                            }
                        }, (this.constructor as typeof CloudFunctionRegistry).envelope, req.query as any);
                        res.statusCode = 200;
                        res.type('application/json');
                        res.end(JSON.stringify(content));
                    });

                    if (options.httpMethod && options.path) {
                        const methods = Array.isArray(options.httpMethod) ? options.httpMethod : [options.httpMethod];
                        for (const method of methods) {
                            const func = Reflect.get(expressApp, method);
                            if (func) {
                                func.call(expressApp, options.path || name, this.makeShimController(name));
                            }
                        }
                        openAPIManager.document(
                            (options.path || `/${name}`).split('/').map((x: string) => x.startsWith(':') ? `{${x.substring(1)}}` : x).join('/')
                            , methods, options);
                    }

                    expressApp.use(this.makeShimController(name));
                    openAPIManager.document(`/${name}`, ['post'], options);

                    // const mappedName = _.kebabCase(name);
                    const mappedName = name;
                    final[mappedName] = functionsV2.https.onRequest({
                        ...options.runtime,
                        secrets: [...SECRETS.map((x) => defineSecret(x)), ...(runtime?.secrets || [])]
                    }, expressApp);
                    // const nameVec = mappedName.split('-');
                    // _.set(final, nameVec, final[mappedName]);

                    break;
                }

                default: {
                    break;
                }
            }

        }

        return final;
    }

    exportCombined(options: {
        prefix?: string;
        runtime?: Partial<functionsV2.https.HttpsOptions>;
    }, ...names: string[]) {
        const prefix = options.prefix || '';
        const expressApp = express();
        expressApp.use(express.json());
        expressApp.use(express.urlencoded({ extended: true }));
        expressApp.use(cors());
        expressApp.use((_req, _res, next) => {
            setupTraceId();
            next();
        });
        const openAPIManager = new OpenAPIManager();
        expressApp.get(`/`, (req, res) => {
            res.redirect(301, `/docs`);
        });
        expressApp.get(`/docs`, (req, res) => {
            this.logger.info(`Incoming URL: ${req.url}, ${req.originalUrl}`);
            const content = `
                    <!DOCTYPE html>
                    <html>
                      <head>
                        <title>Redoc</title>
                        <!-- needed for adaptive design -->
                        <meta charset="utf-8"/>
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <link href="https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700" rel="stylesheet">

                        <!--
                        Redoc doesn't change outer page styles
                        -->
                        <style>
                          body {
                            margin: 0;
                            padding: 0;
                          }
                        </style>
                      </head>
                      <body>
                        <div id="redoc-container"></div>
                        <script src="https://cdn.jsdelivr.net/npm/redoc@latest/bundles/redoc.standalone.js"> </script>
                        <script>
                          document.addEventListener('DOMContentLoaded', function() {
                                Redoc.init('openapi.json${new URL(req.originalUrl, `${req.protocol}://${req.hostname}`).search}',
                                {},
                                document.getElementById('redoc-container'),
                                ()=> {
                                    const apiTitle = document.querySelector('.api-info>h1').innerText;
                                    if (apiTitle) {
                                        document.title = apiTitle;
                                    }
                                });
                          });
                        </script>
                      </body>
                    </html>
                    `;

            res.status(200).end(content);
        });
        expressApp.get(`/openapi.json`, (req, res) => {
            this.logger.info(`Incoming URL: ${req.url}`);
            const baseURL = new URL(req.url, `${req.protocol}://${req.hostname}`);
            baseURL.pathname = baseURL.pathname.replace(new RegExp(`/openapi\\.json$`, 'i'), '').replace(/\/+$/g, '');
            baseURL.search = '';
            const content = openAPIManager.createOpenAPIObject(baseURL.toString(), {
                info: {
                    title: this.title,
                    version: this.version,
                    description: `${this.title} openAPI documentations`,
                    'x-logo': {
                        url: this.logoUrl || `https://www.openapis.org/wp-content/uploads/sites/3/2018/02/OpenAPI_Logo_Pantone-1.png`
                    }
                }
            }, (this.constructor as typeof CloudFunctionRegistry).envelope, req.query as any);
            res.statusCode = 200;
            res.type('application/json');
            res.end(JSON.stringify(content));
        });

        const secrets: any[] = [...SECRETS];
        const runtimeConf = {};
        for (const [name, options] of names.length ? names.map((x) => [x, this.conf.get(x)] as const) : this.conf) {
            if (!options) {
                continue;
            }
            const { runtime } = options as any;
            const bindPath1 = `${prefix}/${options.path || name}`.replaceAll(/\/+/g, '/');
            const bindPath2 = `${prefix}/${name}`.replaceAll(/\/+/g, '/');

            const methods = Array.isArray(options.httpMethod) ? options.httpMethod : [options.httpMethod].filter(Boolean);
            if (methods.length === 0) {
                methods.push('post');
            }
            for (const method of methods) {
                const func = Reflect.get(expressApp, method);
                if (func) {
                    func.call(expressApp, bindPath1, this.makeShimController(name));
                    if (bindPath2 !== bindPath1) {
                        func.call(expressApp, bindPath2, this.makeShimController(name));
                    }
                }
            }
            openAPIManager.document(bindPath1.split('/').map((x) => x.startsWith(':') ? `{${x.substring(1)}}` : x).join('/'), methods, options);
            if (bindPath2 !== bindPath1) {
                openAPIManager.document(bindPath2, methods, options);
            }

            if (runtime) {
                _.merge(runtimeConf, runtime)
                if (runtime.secrets) {
                    secrets.push(...runtime.secrets);
                }
            }
        }
        if (options.runtime?.secrets?.length) {
            secrets.push(...options.runtime.secrets);
        }
        return functionsV2.https.onRequest({
            ...runtimeConf,
            ...options.runtime,
            secrets: _.uniq(secrets),
        }, expressApp);
    }

    override decorators() {
        const superDecorators = super.decorators();

        return {
            ...superDecorators,
            RPCMethodV2: superDecorators.RPCMethod as (options?: Partial<CloudFunctionV2Options> | undefined) =>
                ReturnType<typeof superDecorators.RPCMethod>,
            CloudFunction: this.CloudFunction.bind(this),
            CloudHTTP: this.CloudHTTP.bind(this),
            CloudFunctionV2: this.CloudFunctionV2.bind(this),
            CloudHTTPv2: this.CloudHTTPv2.bind(this),
        };
    }

}

export const instance = container.resolve(CloudFunctionRegistry);

export const {
    CloudFunction,
    CloudHTTP,
    CloudFunctionV2,
    CloudHTTPv2,
    RPCMethodV2,
    Param,
    Ctx,
    RPCReflect,
    RPCMethod,
} = instance.decorators();

export default instance;
