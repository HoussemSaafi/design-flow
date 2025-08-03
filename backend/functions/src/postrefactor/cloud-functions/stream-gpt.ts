import { RPCHost } from 'civkit';
import { singleton } from 'tsyringe';

import {
    OutputServerEventStream, TextCompletionService,
    Logger, OpenAIHTTP, Param
} from '../shared';
import { getChatGptMetaPrompt } from '../../lib/openaiApi';

@singleton()
export class StreamGPTHost extends RPCHost {
    openai!: OpenAIHTTP;
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected textCompletionService: TextCompletionService,
        protected globalLogger: Logger,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }


    // @CloudHTTPv2()
    async openAIChatComplete(@Param('text', { required: true }) text: string) {
        this.logger.debug('In controller');

        const r = await this.textCompletionService.withGPTProvider('gpt-3.5-turbo', (worker) => {
            return worker(text, {
                stream: true,
                max_tokens: 500,
                temperature: 0,
                system: getChatGptMetaPrompt('en')
            });
        });

        this.logger.debug('Start streaming');

        const serverEventStream = new OutputServerEventStream();

        r.pipe(serverEventStream);

        return serverEventStream;
    }

}
