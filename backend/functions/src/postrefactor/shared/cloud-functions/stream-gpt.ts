import { RPCHost } from 'civkit';
import { singleton } from 'tsyringe';
import { CloudHTTPv2, Param } from '../services/registry';

import { OutputServerEventStream } from '../lib/transform-server-event-stream';
import logger from '../services/logger';
import { TextCompletionService } from '../services/text-completion';
import { getChatGptMetaPrompt } from '../utils/openai';
import { ChatGPTOptions } from '../dto/openai';


@singleton()
export class StreamGPTHost extends RPCHost {
    logger = logger.child({ service: this.constructor.name });

    constructor(
        protected textCompletionService: TextCompletionService,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }


    @CloudHTTPv2()
    async openAIChatComplete(
        chagptOpts: ChatGPTOptions,
        @Param('prompt', { required: true }) prompt: string,
    ) {
        const r = await this.textCompletionService.withGPTProvider(chagptOpts.model, (worker) => {
            return worker(prompt, {
                system: getChatGptMetaPrompt('en'),
                ...chagptOpts,
                stream: true,
            });
        });

        const serverEventStream = new OutputServerEventStream();

        r.pipe(serverEventStream);

        return serverEventStream;
    }

}
