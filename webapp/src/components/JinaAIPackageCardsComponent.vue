<template>
  <div class="q-my-lg">
  {{ $t('install_jinaai') }}
  <div class="row q-gutter-md q-my-md">
    <q-card flat bordered class="col-11 col-sm-5 col-md-4 non-selectable" v-for="p in packages"
            :key="p.language">
      <q-card-section>
        <q-item>
          <q-item-section avatar>
            <q-icon :name="p.icon" size="lg"/>
          </q-item-section>
          <q-item-section>
            {{ $t('are_you_developer', {language: p.language}) }}
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label>
                <span
                  v-for="(c,idx) in p.command"
                  :key="c"
                  @click="copyPromptToClipboard(c)"
                >
                  <q-chip class="cursor-pointer">
                    <code>{{ c }}</code>
                    <q-tooltip>{{ $t('click_to_copy') }}</q-tooltip>
                  </q-chip>
                  <span v-if="idx<p.command.length-1 && p.command.length>1">
                    {{ $t('or') }}
                  </span>
                </span>
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-card-section>
      <q-separator class="q-mt-auto"/>
      <q-card-actions align="right">
        <q-btn icon="launch" :label="$t('read_the_docs')" flat :href="p.url" target="_blank"/>
      </q-card-actions>
    </q-card>
  </div>
  {{ $t('install_jinaai_2') }}
  </div>
</template>

<script setup lang="ts">

import {copyToClipboard, useQuasar} from 'quasar';
import {useI18n} from "vue-i18n";
import {getAnalytics, logEvent} from 'firebase/analytics';

const {t} = useI18n({useScope: 'global'})
const analytics = getAnalytics();
const $q = useQuasar();

const packages = [
  {
    language: 'Python',
    icon: 'fab fa-python',
    command: ['pip install jinaai'],
    url: 'https://github.com/jina-ai/jinaai-py/'
  },
  {
    language: 'Javascript',
    icon: 'fab fa-js',
    command: ['npm install jinaai', 'yarn add jinaai'],
    url: 'https://github.com/jina-ai/jinaai-js/'
  },
]


function copyPromptToClipboard(command: string) {
  return copyToClipboard(command).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
    logEvent(analytics, 'PP_copy_command_line_on_API_page');
  });
}

</script>
