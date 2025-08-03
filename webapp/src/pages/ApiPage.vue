<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-card-section>
      <div class="text-h6 q-mb-md">
        {{ $t("api_access") }}
      </div>
      {{ $t("api_access_line1") }}
      <br><br>
      {{ $t("api_access_line2") }}
      <q-card-section>
        <q-btn :loading="apiKeysStore.saving" :label="$t('generate_new_secret')" flat color="primary"
               @click="generateNewToken" icon="key"/>
        <q-input standout :hint="$t('api_access_hint_v2')" readonly :model-value="userToken" v-if="userToken">
          <template v-slot:append>
            <q-icon name="content_copy" class="cursor-pointer" v-ripple @click="copySingleItemToClipboard(userToken)">
              <q-tooltip>
                {{ $t("copy_to_clipboard") }}
              </q-tooltip>
            </q-icon>
          </template>
        </q-input>

        <q-table
          v-if="user"
          flat
          :rows="apiKeysStore.apiKeys"
          :columns="columns"
          row-key="id"
          :loading="apiKeysStore.loading"
          >
          <template v-slot:body-cell-actions="props">
            <q-td :props="props">
              <q-btn
                flat dense
                icon="edit"
                :loading="apiKeysStore.updatingKeys[props.row.id]"
                @click="updateKey(props.row)">
                <q-tooltip>{{ $t('edit_secret_name') }}</q-tooltip>
              </q-btn>
              <q-btn
                flat dense
                icon="delete_forever"
                color="negative"
                :loading="apiKeysStore.deletingKeys[props.row.id]"
                @click="deleteKey(props.row.id)"
              >
                <q-tooltip>{{ $t('delete_secret') }}</q-tooltip>
              </q-btn>
            </q-td>
          </template>
        </q-table>

      </q-card-section>

      {{ $t("api_access_line4") }}
      <br /><br />
      {{ $t("api_access_line5.part_1") }}<a target="_blank" href="/services">{{ $t("api_access_line5.part_2") }}<q-icon class="q-ml-xs" name="launch" /></a>{{ $t("api_access_line5.part_3") }}<a target="_blank" href="/databases">{{ $t("api_access_line5.part_4") }}<q-icon class="q-ml-xs" name="launch" /></a>{{ $t("api_access_line5.part_5") }}
      <q-separator class="q-my-xl" />
      <jina-a-i-package-cards-component />
      <code-tabs :codes="sourceCode" />

      <q-list bordered>
        <q-item>
          <q-item-section>
            <q-item-label>
              <q-badge color="primary"><code>data</code></q-badge>
            </q-item-label>
            <q-item-label caption>object | array, <b>{{ $t('required') }}</b></q-item-label>
            <q-item-label>{{ $t('data_argument_explanation') }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item>
          <q-list bordered separator>
            <q-item v-for="(item, key) in PromptRequestExplain" :key="key">
              <q-item-section>
                <q-item-label>
                  <q-badge color="primary"><code>{{ key }}</code></q-badge>
                </q-item-label>
                <q-item-label caption>{{ item.type }}
                  <span v-if="item.required">, <b>{{ $t('required') }}</b></span>
                  <span v-else>, {{ $t('default') }}: {{ item.default }}</span>
                </q-item-label>
                <q-item-label>{{ $t(key + '_argument_description') }}</q-item-label>
                <q-item-label v-if="item.allowed">
                  {{ $t('allowed_values') }}:
                  <q-badge color="info" v-for="iit in item.allowed" :key="iit" class="q-mr-sm cursor-pointer">
                    <code>{{ iit }}</code>
                    <q-tooltip>
                      {{ $t(iit + '_description') }}
                    </q-tooltip>
                  </q-badge>
                </q-item-label>
                <q-item-label caption>{{ $t('example') }}: <code>{{ item.example }}</code></q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-item>
      </q-list>
    </q-card-section>

  </q-page>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { copyToClipboard, useQuasar, date } from 'quasar';
import { PromptRequestExplain } from 'stores/prompts';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { useI18n } from 'vue-i18n';
import { useUserStore } from 'src/stores/user-store';
import { useApiKeysStore } from 'src/stores/api-keys';
import { storeToRefs } from 'pinia';

import 'vue-highlight-code/dist/style.css';
import CodeTabs from 'components/CodeTabs.vue';
import JinaAIPackageCardsComponent from 'components/JinaAIPackageCardsComponent.vue';
import { APIKey } from '../types/api-key';

const $q = useQuasar();
const analytics = getAnalytics();
const userStore = useUserStore();
const { user } = storeToRefs(userStore);
const apiKeysStore = useApiKeysStore();

const { t } = useI18n({useScope: 'global'})

const prefixUrl = 'https://api.promptperfect.jina.ai/';
const sourceCode = ref({
  'curl': {
    code: `
\`\`\`bash
curl "${prefixUrl}optimize" \\
  -H "x-api-key: token $YOUR_GENERATED_SECRET" \\
  -H "content-type: application/json" \\
  --data '{"data":{
    "prompt": "my prompt",
    "targetModel": "chatgpt"}}'
\`\`\`
  `, lang: 'bash'
  },
  'curl_batch': {
    code: `
\`\`\`bash
curl "${prefixUrl}optimizeBatch" \\
  -H "x-api-key: token $YOUR_GENERATED_SECRET" \\
  -H "content-type: application/json" \\
  --data '{"data":[
    {"prompt": "my first prompt",
     "targetModel": "gpt-4"},
    {"prompt": "my second prompt",
     "targetModel": "chatgpt"},
    {"prompt": "my third prompt",
     "targetModel": "chatgpt"}]}'
\`\`\`
  `, lang: 'bash'
  },
  'javascript': {
    code: `
\`\`\`javascript
resp = fetch('${prefixUrl}optimize', {
  headers: {
    'x-api-key': \`token $\{YOUR_GENERATED_SECRET\}\`,
    'content-type': 'application/json'
  },
  body: JSON.stringify({
    data: {
      prompt: "my prompt",
      targetModel: 'chatgpt',
    }
  }),
  method: 'POST'
});
\`\`\`
  `, lang: 'javascript'
  },
  'javascript_batch': {
    code: `
\`\`\`javascript
resp = fetch('${prefixUrl}optimizeBatch', {
  headers: {
    'x-api-key': \`token $\{YOUR_GENERATED_SECRET\}\`,
    'content-type': 'application/json'
  },
  body: JSON.stringify({
    data: [{prompt: "my first prompt",
            targetModel: 'gpt-4'},
           {prompt: "my second prompt",
            targetModel: 'chatgpt'}]}),
  method: 'POST'
});
\`\`\`
  `, lang: 'javascript'
  },
  'python': {
    code: `
\`\`\`python
#!pip install requests
import requests

YOUR_GENERATED_SECRET = "your_secret_here"

url = "${prefixUrl}optimize"

headers = {
    "x-api-key": f"token {YOUR_GENERATED_SECRET}",
    "Content-Type": "application/json"
}

payload = {
    "data": {
        "prompt": "my prompt",
        "targetModel": "chatgpt"
    }
}

response = requests.post(url, headers=headers, json=payload)
print(response.json())
\`\`\`
    `, lang: 'python'
  },
  'python_batch': {
    code: `
\`\`\`python
#!pip install requests
import requests

YOUR_GENERATED_SECRET = "your_secret_here"

payload = {
    "data": [
        {"prompt": "my first prompt", "targetModel": "gpt-4"},
        {"prompt": "my second prompt", "targetModel": "chatgpt"},
        {"prompt": "my third prompt", "targetModel": "chatgpt"},
    ]
}

headers = {
    "x-api-key": f"token {YOUR_GENERATED_SECRET}",
    "content-type": "application/json",
}

url = f"${prefixUrl}optimizeBatch"

response = requests.post(url, headers=headers, json=payload)
print(response.json())
\`\`\`
    `, lang: 'python'
  }
});

const userToken = ref('');

function copySingleItemToClipboard(value: string) {
  copyToClipboard(value).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'), textColor: 'white'
    });
  });
  logEvent(analytics, 'PP_copy_token_to_clipboard');
}

function generateNewToken() {
  if (!user.value) {
    userStore.showAuthDialog();
    return;
  }

  $q.dialog({
    title: t('generate_new_secret'),
    message: `${t('name')} (${t('optional')})`,
    cancel: true,
    persistent: true,
    prompt: {
      model: '',
      type: 'text',
      isValid: val => !apiKeysStore.apiKeys.some(item => item.name === val),
      rules: [val => !apiKeysStore.apiKeys.some(item => item.name === val) || t('name_exists')],
    },
    ok: {
      label: t('generate'),
    }
  }).onOk(
    async (data) => {
      const result = await apiKeysStore.generateKey(data);
      userToken.value = result.apiKey;
      logEvent(analytics, 'PP_generate_new_token', {
        from: 'api tab'
      });
      apiKeysStore.listKeys();
    }
  );
}

const columns = [
  {
    name: 'name',
    label: t('name'),
    field: 'name',
    format: (val: string) => val || '-',
    align: 'left',
    sortable: true
  },
  {
    name: 'apiKeySegment',
    label: t('secret_key'),
    field: 'apiKeySegment',
    format: (val: string) => val || '-',
    align: 'left',
    sortable: true
  },
  {
    name: 'createdAt',
    label: t('timestamp'),
    field: 'createdAt',
    format: (value: any) => value ? date.formatDate(value._seconds * 1000, 'YYYY-MM-DD HH:mm:ss ZZ') : '-',
    align: 'left'
  },
  // {
  //   name: 'lastUsedAt',
  //   label: t('lastUsedAt'),
  //   field: 'protein',
  //   align: 'left'
  // },
  {
    name: 'actions',
    label: ''
  },
];

onMounted(async() => {
  if (user.value) {
    apiKeysStore.listKeys();
  }
});

watch(user, () => {
  if (user.value) {
    apiKeysStore.listKeys();
  }
});

const updateKey = (key: APIKey) => {
  $q.dialog({
    title: t('edit_secret_name'),
    message: `${t('name')} (${t('optional')})`,
    cancel: true,
    persistent: true,
    prompt: {
      model: key.name,
      type: 'text',
      isValid: val => !!val?.trim() && !apiKeysStore.apiKeys.some(item => item.name === val),
      rules: [val => !apiKeysStore.apiKeys.some(item => item.name === val && item.id !== key.id) || t('name_exists')],
    },
    ok: {
      label: t('save'),
    }
  }).onOk(
    async (data) => {
      await apiKeysStore.updateKey(key.id, data);
      logEvent(analytics, 'PP_update_token_name');
      apiKeysStore.listKeys();
    }
  );
}

const deleteKey = (id: string) => {
  $q.dialog({
      title: t('confirm'),
      message: t('delete_secret_confirm'),
      cancel: true,
      persistent: true,
    }).onOk(async () => {
      apiKeysStore.deleteKey(id);
    });
}
</script>
