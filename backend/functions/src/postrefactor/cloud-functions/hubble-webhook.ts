
import { RPCHost } from 'civkit';
import { singleton } from 'tsyringe';
import _ from 'lodash';
import {

    CloudHTTP,
    CreditsControl,
    Logger,
    Param,
} from '../shared';
import { InvoiceLiteControl } from '../services/invoice-lite';
import { getAuth } from 'firebase-admin/auth';


@singleton()
export class HubbleWebhookHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected invoiceLite: InvoiceLiteControl,
        protected creditsControl: CreditsControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudHTTP({
        runtime: {
            // enforceAppCheck: true
        }
    })
    async hubbleWebHook(
        @Param('event', { required: true }) eventName: string,
        @Param('data') event?: { [k: string]: any; },
    ) {
        this.logger.info(`Received ${eventName}`);
        switch (eventName) {

            case 'invoiceLite.statusChange': {
                if (event?.invoice && event.status === 'paid') {
                    this.logger.info(`Executing invoiceLite deliver for ${event.invoice}`);
                    await this.invoiceLite.deliver(event.invoice);
                }
                break;
            }

            case 'coinCounter.accountTransfer': {
                if (event?.from && event.idToken) {

                    this.logger.info(`Checking to transfer ${event.from}`);
                    const r = await getAuth().verifyIdToken(event.idToken).catch((err) => {
                        this.logger.error('Failed to verify idToken', err);

                        return Promise.reject(err);
                    });
                    if (r.sub === event.from) {
                        this.logger.info(`Executing transfer ${event.from}`);
                        await this.creditsControl.transferAccountToCoinCounter(r.uid);
                        this.logger.info(`Transfer done for ${event.from}`);
                    }
                }
                break;
            }

        }

        return;
    }
}
