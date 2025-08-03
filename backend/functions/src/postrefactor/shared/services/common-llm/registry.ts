import { ApplicationError, AsyncService, HTTPServiceRequestOptions, delay, isAutoCastableClass, marshalErrorLike } from 'civkit';

import { container, singleton } from 'tsyringe';
import { readdirSync } from 'fs';
import _ from 'lodash';

import { Logger } from '../logger';
import { AbstractLLM, DependsOnOptions, LLMDto, LLMModelOptions } from './base';
import { HarmfulContentError } from '../../lib/errors';
import { Readable, isReadable } from 'stream';
import { PromptProfile } from './prompt-profile';

function loadModulesDynamically(path: string) {
    const moduleDir = readdirSync(path,
        { withFileTypes: true, encoding: 'utf-8' });

    const modules = moduleDir.filter((x) => x.isFile() && x.name.endsWith('.js')).map((x) => x.name);

    const apiClasses: (typeof AbstractLLM<unknown>)[] = [];

    for (const m of modules) {
        try {
            // if (process.env.hasOwnProperty(`LLM_DISABLE_${m.toUpperCase()}`)) {
            //     continue;
            // }

            // FIXME: Does not work with esm
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const mod = require(`${path}/${m}`);

            for (const [_k, v] of Object.entries<Function>(mod)) {
                if (v?.prototype instanceof AsyncService && (v as any).windowSize) {
                    apiClasses.push(v as any);
                }
            }
        } catch (err) {
            // ignore
            console.warn(`Failed to load module ${m}`, err);
        }
    }

    return apiClasses;
}

@singleton()
export class LLMManager extends AsyncService {
    modelClasses: (typeof AbstractLLM<unknown>)[];

    modelMap: Record<string, AbstractLLM<unknown>> = {};
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
    ) {
        super(...arguments);

        this.modelClasses = loadModulesDynamically(__dirname);

        const instances = [];
        for (const x of this.modelClasses) {
            const instance: AbstractLLM<unknown> = container.resolve(x as any);
            const names = _.uniq([x.name, x.name.toLowerCase(), ...(x.aliases || [])]);

            for (const n of names) {
                this.modelMap[n] = instance;
            }

            instances.push(instance);
        }

        this.dependsOn(...instances);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    getModel(name: string) {
        const mdl = this.modelMap[name];
        if (!mdl) {
            throw new Error(`Model not found: ${name}`);
        }

        return mdl;
    }

    hasModel(name: string) {
        return Boolean(this.modelMap[name]);
    }

    async withModel(model: string, func: (mdl: AbstractLLM<unknown>, client: unknown) => any, options: {
        maxTry?: number;
        delayFactor?: number;
        reverseProviderPreference?: boolean;
        filterClients?: (client: AbstractLLM<unknown>['clients'][number]) => boolean;
    } = {}): Promise<ReturnType<typeof func>> {
        const instance = this.getModel(model);

        if (!instance) {
            throw new Error(`Model not found: ${model}`);
        }

        await instance.serviceReady();

        if (!instance.clients.length) {
            throw new Error('Model client not ready');
        }

        const clients = options?.filterClients ? instance.clients.filter(options.filterClients) : instance.clients;
        const maxTry = options?.maxTry ?? 4;
        let i = 0;
        while (true) {
            for (const client of options.reverseProviderPreference ? [...clients].reverse() : clients) {
                if (typeof client !== 'object' || !client) {
                    throw new Error('Invalid client');
                }
                try {
                    this.logger.debug(`Calling LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name}`);
                    const t0 = Date.now();

                    const r = await func(instance, client);

                    if (isReadable(r as any)) {
                        (r as unknown as Readable).once('end', () => {
                            this.logger.debug(`Streaming succeeded. LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name} in ${Date.now() - t0}ms.`);
                        });
                    } else {
                        this.logger.debug(`Call succeeded. LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name} in ${Date.now() - t0}ms.`);
                    }

                    return r;
                } catch (err: any) {
                    if (err?.cause instanceof ApplicationError) {
                        this.logger.error(`Failed to run LLM model ${this.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${err.code}.`, { error: marshalErrorLike(err) });
                        throw err.cause;
                    }
                    const code = err.status || (err as any).code;
                    if ((((client as any).Error && err instanceof (client as any).Error)|| err instanceof HarmfulContentError) && (typeof code === 'number')) {
                        if (code !== 20 && code !== 429 && !(code >= 500 && code < 600)) {
                            this.logger.error(`Failed to run LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name}. Non recoverable error: Code ${code}.`, { error: marshalErrorLike(err) });

                            throw err;
                        }

                    }
                    if (++i >= maxTry) {
                        this.logger.error(`Failed to run LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name}. No tries left.`, { error: marshalErrorLike(err) });
                        throw err;
                    }
                    const delayMs = Math.floor((options?.delayFactor ?? 1) * (1 + Math.random() * 0.4 - 0.2) * 100);
                    this.logger.warn(`Failed to run LLM model ${instance.constructor.name} with ${(client as any).name || client.constructor.name}, retrying after ${delayMs}ms...`, { error: marshalErrorLike(err) });
                    await delay(delayMs);
                }
            }
        }

        throw new Error('unreachable');
    }

    run<T, R = string>(model: string, options: {
        prompt: string,
        options?: LLMModelOptions<T>,
        requestOptions?: HTTPServiceRequestOptions,

        maxTry?: number;
        delayFactor?: number;
        reverseProviderPreference?: boolean;
    }): Promise<DependsOnOptions<LLMModelOptions<T>, R>> {

        const mdl = this.getModel(model);

        if (!mdl) {
            throw new Error(`Model not found: ${model}`);
        }

        return mdl.exec(options.prompt, options.options, options);
    }

    runStructured<U extends (typeof LLMDto), T = unknown>(
        model: string,
        expectOutputClass: U,
        input: string | NonNullable<LLMModelOptions<T>['messages']>,
        options: {
            options?: LLMModelOptions<T>,
            requestOptions?: HTTPServiceRequestOptions,

            maxTry?: number;
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: (client: unknown) => boolean;
            asyncValidate?: (parsed: InstanceType<U>, raw: string) => Promise<boolean>;
        }) {

        const mdl = this.getModel(model);

        if (!mdl) {
            throw new Error(`Model not found: ${model}`);
        }

        return mdl.structured(expectOutputClass, input, options.options, _.omit(options, 'options'));
    }

    async runProfile<R extends PromptProfile, T = unknown>(
        profile: R,
        options: {
            options?: LLMModelOptions<T>,
            maxTry?: number;
            requestOptions?: HTTPServiceRequestOptions,
            delayFactor?: number;
            reverseProviderPreference?: boolean;
            filterClients?: (client: unknown) => boolean;
        } = {}): Promise<NonNullable<R['modelOutput']>> {
        await this.serviceReady();

        const systemPrompt = profile.renderSystemPrompt();
        const prompt = profile.renderPrompt();
        const mdlPreference = profile.selectModel();

        const mdl = this.getModel(mdlPreference);

        if (!mdl) {
            throw new Error(`Model not found: ${mdlPreference}`);
        }
        const modelOutputDto = profile.modelOutputDto;
        if (isAutoCastableClass(modelOutputDto) ||
            modelOutputDto === String ||
            modelOutputDto === Number ||
            modelOutputDto === Boolean
        ) {
            const r = await mdl.structured(modelOutputDto, prompt, {
                system: systemPrompt,
                ...options?.options,
            }, {
                ..._.omit(options, 'options'),
                asyncValidate: profile.acceptModelOutput.bind(profile),
            });

            return r;
        }

        const r = await mdl.exec('', {
            messages: ((typeof prompt === 'string') && prompt) ? [{ role: 'user', content: prompt }] : prompt as any,
            ...options?.options,
        }, _.omit(options, 'options'));

        await profile.acceptModelOutput(r, r);

        return r as any;
    }

}

const instance = container.resolve(LLMManager);

export default instance;
