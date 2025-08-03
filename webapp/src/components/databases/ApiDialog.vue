<template>
  <q-dialog>
    <q-card style="width: 700px; max-width: 80vw">
      <q-card-section>
        <div class="text-h6">
          <q-icon name="api" class="q-mr-sm"/>
          {{ $t('API_usage') }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section style="max-height: 70vh" class="scroll">
        <q-list>
          <q-item tag="label">
            <q-item-section>
              <q-item-label>
                {{ t('streaming_output') }}
              </q-item-label>
              <q-item-label caption>
                {{ $t('database_stream_mode_tips') }}
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-toggle
                :model-value="streamMode"
                @update:model-value="changeStreamModel"
                color="primary"
                checked-icon="water"
              >
              </q-toggle>
            </q-item-section>
          </q-item>
        </q-list>
        <CodeTabs :codes="sourceCode"/>
      </q-card-section>
      <q-card-section v-if="openToPublic" class="row items-center no-wrap">
        <q-icon name="public" class="q-mr-sm"></q-icon>
        {{ $t('this_service_needs_no_secret') }}
      </q-card-section>
      <q-card-section v-else class="row items-center no-wrap">
        <q-icon name="lock" class="q-mr-sm"></q-icon>
        <div>{{ $t('this_service_needs_secret')}}<q-btn flat dense no-caps icon="launch" :label="$t('check_secrets_table')" to="/api" target="_blank"></q-btn></div>
      </q-card-section>
      <q-card-section v-if="!openToPublic" class="q-py-none">
        <q-btn
          :loading="apiKeysStore.saving"
          :label="$t('generate_new_secret')"
          flat
          color="primary"
          @click="generateNewToken"
          icon="key"
        />
        <q-input
          standout
          :hint="$t('service_access_hint')"
          readonly
          :model-value="userToken"
          v-if="userToken"
        >
          <template v-slot:append>
            <q-icon
              name="content_copy"
              class="cursor-pointer"
              v-ripple
              @click="copySingleItemToClipboard(userToken)"
            >
              <q-tooltip>
                {{ $t('copy_to_clipboard') }}
              </q-tooltip>
            </q-icon>
          </template>
        </q-input>
      </q-card-section>
      <q-separator/>
      <q-card-actions align="right">
        <q-btn
          flat
          :label="$t('change_to_private_access')"
          icon="lock"
          v-if="openToPublic"
          @click="updateOpenToPublic(false)"
          :disable="!isServiceRunning"
          :loading="isUpdating"
        />
        <q-btn
          flat
          :label="$t('change_to_public_access')"
          icon="public"
          v-else
          @click="updateOpenToPublic(true)"
          :disable="!isServiceRunning"
          :loading="isUpdating"
        />
        <q-btn flat :label="$t('close')" color="primary" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import {ref, computed} from 'vue';
import {copyToClipboard, useQuasar} from 'quasar';
import {useI18n} from 'vue-i18n';
import {getAnalytics, logEvent} from 'firebase/analytics';
import CodeTabs from '../CodeTabs.vue';
import { useApiKeysStore } from 'src/stores/api-keys';
import {useDatabaseStore} from 'src/stores/database';

const databaseStore = useDatabaseStore();

const $q = useQuasar();
const {t} = useI18n({useScope: 'global'});
const analytics = getAnalytics();
const apiKeysStore = useApiKeysStore();

const props = defineProps<{
  id: string;
  openToPublic: boolean;
  isServiceRunning: boolean;
  path?: string;
  query?: string;
  name?: string;
  updateDatabaseAccess?: (value: boolean) => void
}>();

const userToken = ref('');
const streamMode = ref(true);
const openToPublic = ref(props.openToPublic);
const query = (props.query || 'YOUR_VALUE').replace(/"/g, '\\"');

const prefixUrl = props.path ? `https://api.promptperfect.jina.ai/${props.path}/` : 'https://api.promptperfect.jina.ai/';

const dataPart = computed(() => `\\\n  --data '{"query": "${query}", "stream": ${streamMode.value}}'`);

const bodyPart = computed(() => `\n  body: JSON.stringify({"query": "${query}", "stream": ${streamMode.value}}),`);

const jsonPart = computed(() => `, json={"query": "${query}", "stream": ${streamMode.value}}`);

const javascriptSuffix = computed(() => streamMode.value ? `
if (!resp.ok) {
  throw new Error('Http error: ' + resp.status);
}

const reader = resp.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const {done, value} = await reader.read();

  if (done) {
    break;
  }

  if (value) {
    const streamData = decoder.decode(value);
    const events = streamData.split('\\n\\n');

    events.forEach(event => {
      const data = event.replace(/data: /g, '');

      if (data) {
        // YOUR CUSTOM LOGIC GOES HERE
        console.log(data);
      }
    })
  }
}` : `
if (!resp.ok) {
  throw new Error('Http error: ' + resp.status);
}

const data = await resp.json();
console.log(data);`)

const pythonSuffix = computed(() => streamMode.value ? `
response = requests.post(url, headers=headers${jsonPart.value}, stream=True)
if response.status_code == 200:
  for line in response.iter_lines(decode_unicode=True):
    if line:
      chunk = line.replace('data: ', '')
      if len(chunk) > 0:
        // YOUR CUSTOM LOGIC GOES HERE
        print(chunk, end='', flush=True)
      else:
        print('')
    else:
      pass
else:
  print(response.text)` : `
response = requests.post(url, headers=headers${jsonPart.value})
if response.status_code == 200:
  print(response.json())
else:
  print(response.text)`)

const sourceCode = computed(() => {
  return openToPublic.value ? {
    'curl': {
      code: `
\`\`\`bash
curl "${prefixUrl}${props.id}/query" \\
  -H "content-type: application/json" ${dataPart.value}
\`\`\`
  `, lang: 'bash'
    },
    'javascript': {
      code: `
\`\`\`javascript
const resp = await fetch(
  '${prefixUrl}${props.id}/query',
  {
    headers: {
      'content-type': 'application/json'
    }, ${bodyPart.value}
    method: 'POST'
  });
${javascriptSuffix.value}
\`\`\`
  `, lang: 'javascript'
    },
    'python': {
      code: `
\`\`\`python
#!pip install requests
import requests

url = "${prefixUrl}${props.id}/query"

headers = {
    "Content-Type": "application/json"
}
${pythonSuffix.value}
\`\`\`
    `, lang: 'python'
    }
  } : {
    'curl': {
      code: `
\`\`\`bash
curl "${prefixUrl}${props.id}/query" \\
  -H "x-api-key: token $YOUR_GENERATED_SECRET" \\
  -H "content-type: application/json" ${dataPart.value}
\`\`\`
  `, lang: 'bash'
    },
    'javascript': {
      code: `
\`\`\`javascript
resp = await fetch('${prefixUrl}${props.id}/query', {
  headers: {
    'x-api-key': \`token $\{YOUR_GENERATED_SECRET\}\`,
    'content-type': 'application/json'
  }, ${bodyPart.value}
  method: 'POST'
});
${javascriptSuffix.value}
\`\`\`
  `, lang: 'javascript'
    },
    'python': {
      code: `
\`\`\`python
#!pip install requests
import requests

YOUR_GENERATED_SECRET = "your_secret_here"

url = "${prefixUrl}${props.id}/query"

headers = {
    "x-api-key": f"token {YOUR_GENERATED_SECRET}",
    "Content-Type": "application/json"
}

${pythonSuffix.value}
\`\`\`
    `, lang: 'python'
    }
  }
});

function copySingleItemToClipboard(value: string) {
  copyToClipboard(value).then(() => {
    $q.notify({
      message: t('copied_to_clipboard'),
      textColor: 'white',
    });
  });
  logEvent(analytics, 'PP_database_copy_secret_to_clipboard');
}

function generateNewToken() {
  const name = props.name ? `${props.name} secret key`  : '';
  $q.dialog({
    title: t('generate_new_secret'),
    message: `${t('name')} (${t('optional')})`,
    cancel: true,
    persistent: true,
    prompt: {
      model: name,
      type: 'text'
    },
    ok: {
      label: t('generate'),
    }
  }).onOk(
    async (data) => {
      const result = await apiKeysStore.generateKey(data);
      userToken.value = result.apiKey;
      logEvent(analytics, 'PP_generate_new_token', {
        from: 'LLM-as-a-database tab'
      });
    }
  );
}


const isUpdating = ref(false);
async function updateOpenToPublic(value: boolean) {
  // call API directly to update database access
  try {
    isUpdating.value = true;
    const res = await databaseStore.updateDatabaseOpenToPublic({
      id: props.id,
      openToPublic: value,
    });
    // update local state
    openToPublic.value = res.data.openToPublic!;
    // update data to the parent
    props.updateDatabaseAccess && props.updateDatabaseAccess(res.data.openToPublic!);

    logEvent(analytics, 'PP_database_update_public_accessible');
  } catch (err) {
    console.log(err);
  } finally {
    isUpdating.value = false;
  }
}


function changeStreamModel() {
  streamMode.value = !streamMode.value;
}

</script>
