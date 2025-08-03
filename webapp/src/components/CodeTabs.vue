<template>
  <q-tabs v-model="tab" dense :class="{'bg-secondary': true, 'text-black': true}"
        align="justify">
    <q-tab :name="key" :label="$t(key)" v-for="(item, key) in codes" :key="key"/>
  </q-tabs>
  <q-tab-panels v-model="tab" animated :class="$q.dark.isActive ? {
    'bg-dark': true
  }: {
    'bg-blue-grey-1': true
  }">
    <q-tab-panel :name="k" v-for="(item, k) in codes" :key="k">
      <q-markdown :src="item.code"
                  show-copy
                  no-line-numbers
                  no-html
                  :copy-tooltip-text="$t('copy_to_clipboard')"
                  :copy-response-text="t('copied_to_clipboard')"></q-markdown>
    </q-tab-panel>
  </q-tab-panels>
</template>
<script lang="ts" setup>
import {PropType, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import { QMarkdown } from '@quasar/quasar-ui-qmarkdown'
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-bash';

const {t} = useI18n({useScope: 'global'});

const props = defineProps({
  codes: {
    type: Object as PropType<{ [key: string]: string }>,
    required: true,
  },
});

const tab = ref(Object.keys(props.codes)[0]);
</script>
