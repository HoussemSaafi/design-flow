import { boot } from 'quasar/wrappers';
import { createI18n } from 'vue-i18n';
import type { QNotifyCreateOptions } from 'quasar';
import { Notify } from 'quasar';

import messages, { defaultLanguage } from 'src/i18n';

export type MessageLanguages = keyof typeof messages;
// Type-define 'en' as the master schema for the resource
export type MessageSchema = typeof messages[typeof defaultLanguage];

// See https://vue-i18n.intlify.dev/guide/advanced/typescript.html#global-resource-schema-type-definition
/* eslint-disable @typescript-eslint/no-empty-interface */
declare module 'vue-i18n' {
  // define the locale messages schema
  export interface DefineLocaleMessage extends MessageSchema { }

  // define the datetime format schema
  export interface DefineDateTimeFormat { }

  // define the number format schema
  export interface DefineNumberFormat { }
}
/* eslint-enable @typescript-eslint/no-empty-interface */

export default boot(({ app, store }) => {
  const i18n = createI18n({
    locale: defaultLanguage,
    legacy: false, // you must set `false`, to use Composition API
    globalInjection: true,
    messages,
  });

  store.use(({ store }) => {
    store.t = i18n.global.t;

    store.notifyError = (message: string) => {
      const handler: QNotifyCreateOptions = {
        message: message,
        caption: undefined,
        color: 'negative',
        icon: 'error',
      };

      if (message.toLocaleLowerCase().startsWith('failed to run')) {
        if (message.includes('Code 400')) {
          handler.message = i18n.global.t('server_error_400');
        } else if (message.includes('gibberish')) {
          handler.message = i18n.global.t('gibberish_error_long');
          handler.caption = i18n.global.t('gibberish_error');
          handler.color = 'warning';
        } else if (message.includes('aborted a request')) {
          handler.message = i18n.global.t('arena_timeout_description');
        } else {
          handler.message = i18n.global.t('server_error');
        }
      } else {
        handler.caption = i18n.global.t('server_error');
      }

      Notify.create(handler);
    };
  });

  // Set i18n instance on app
  app.use(i18n);
});
