<template>
  <q-dialog>
    <q-card style="width: 700px; max-width: 80vw;">
      <q-card-section>
        <div class="text-h6">
          <q-icon name="api" class="q-mr-sm"/>
          {{ $t("API_usage") }}
        </div>
      </q-card-section>
      <q-separator/>
      <q-card-section style="max-height: 70vh" class="scroll">
        <CodeTabs :codes="sourceCode" />
      </q-card-section>
      <q-card-section v-if="openToPublic" class="row items-center no-wrap">
        <q-icon name="public" class="q-mr-sm"></q-icon>
        {{ $t('this_service_needs_no_secret')}}
      </q-card-section>
      <q-card-section v-else class="row items-center no-wrap">
        <q-icon name="lock" class="q-mr-sm"></q-icon>
        <div>{{ $t('this_service_needs_secret')}}<q-btn flat dense no-caps icon="launch" :label="$t('check_secrets_table')" to="/api" target="_blank"></q-btn></div>
      </q-card-section>
      <q-card-section v-if="!openToPublic" class="q-py-none">
        <q-btn :loading="apiKeysStore.saving" :label="$t('generate_new_secret')" flat color="primary"
               @click="generateNewToken" icon="key"/>
        <q-input standout :hint="$t('service_access_hint')" readonly :model-value="userToken" v-if="userToken">
          <template v-slot:append>
            <q-icon name="content_copy" class="cursor-pointer" v-ripple @click="copySingleItemToClipboard(userToken)">
              <q-tooltip>
                {{ $t("copy_to_clipboard") }}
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
          :loading="isUpdating"
        />
        <q-btn
          v-else
          flat
          :label="$t('change_to_public_access')"
          icon="public"
          @click="updateOpenToPublic(true)"
          :loading="isUpdating"
        />
        <q-btn flat :label="$t('close')" color="primary" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, toRefs, computed } from 'vue';
import { copyToClipboard, useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { PromptServiceResponse } from 'src/types/prompt-service';
import { usePromptServiceStore } from 'src/stores/prompt-service';
import { getAnalytics, logEvent } from 'firebase/analytics';
import CodeTabs from '../CodeTabs.vue';
import { useApiKeysStore } from 'src/stores/api-keys';

const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const analytics = getAnalytics();
const promptServiceStore = usePromptServiceStore();
const apiKeysStore = useApiKeysStore();

const props = defineProps<{
  prompt: PromptServiceResponse,
  previewSettings: any,
  updatePromptServiceAccess?: (value: boolean) => void
}>();

const emit = defineEmits<{
  (e: 'update:thread', thread: any, event: string, done?: any): void;
}>();

const { prompt } = toRefs(props);
const openToPublic = ref(prompt.value.openToPublic);
const isStreaming = ref(props.prompt.modelParameters?.stream || false);

const prefixUrl = 'https://api.promptperfect.jina.ai/';
const parameters = JSON.stringify(props.prompt.variableNames?.reduce((prev, curr) => ({...prev, [curr]: props.previewSettings[curr] || 'YOUR_VALUE'}), {})|| {});
const dataPart = parameters === '{}' ? '' : `\\\n  --data '{"parameters": ${parameters}}'`;
const bodyPart = parameters === '{}' ? '' : `\n  body: JSON.stringify({"parameters": ${parameters}}),`;
const jsonPart = parameters === '{}' ? '': `, json={"parameters": ${parameters}}`;

const javascriptSuffix = computed(() => isStreaming.value ? `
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

const pythonSuffix = computed(() => isStreaming.value ? `
response = requests.post(url, headers=headers${jsonPart}, stream=True)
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
response = requests.post(url, headers=headers${jsonPart})
if response.status_code == 200:
  print(response.json())
else:
  print(response.text)`)

const sourceCode = computed(() => {
  return openToPublic.value ? {
    'curl': {
    code: `
\`\`\`bash
curl "${prefixUrl}${props.prompt._id}" \\
  -H "content-type: application/json" ${dataPart}
\`\`\`
  `, lang: 'bash'
  },
  'javascript': {
    code: `
\`\`\`javascript
const resp = await fetch('${prefixUrl}${props.prompt._id}', {
  headers: {
    'content-type': 'application/json'
  }, ${bodyPart}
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

url = "${prefixUrl}${props.prompt._id}"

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
curl "${prefixUrl}${props.prompt._id}" \\
  -H "x-api-key: token $YOUR_GENERATED_SECRET" \\
  -H "content-type: application/json" ${dataPart}
\`\`\`
  `, lang: 'bash'
  },
  'javascript': {
    code: `
\`\`\`javascript
resp = await fetch('${prefixUrl}${props.prompt._id}', {
  headers: {
    'x-api-key': \`token $\{YOUR_GENERATED_SECRET\}\`,
    'content-type': 'application/json'
  }, ${bodyPart}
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

url = "${prefixUrl}${props.prompt._id}"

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
      message: t('copied_to_clipboard'), textColor: 'white'
    })
  })
  logEvent(analytics, 'PP_service_copy_secret_to_clipboard');
}

const userToken = ref('');

function generateNewToken() {
  const name = props.prompt.name ? `${props.prompt.name} secret key`  : '';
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
        from: 'prompt-as-a-service tab'
      });
    }
  );
}

const isUpdating = ref(false);
async function updateOpenToPublic (val: boolean) {
  try {
    isUpdating.value = true;
    const res = await promptServiceStore.updatePromptServiceOpenToPublic({
      id: props.prompt._id,
      openToPublic: val
    });
    // update local state
    openToPublic.value = res.data.openToPublic!;

    // update data to the parent
    props.updatePromptServiceAccess && props.updatePromptServiceAccess(res.data.openToPublic!);

    logEvent(analytics, 'PP_prompt_service_update_public_accessible');
  } catch (err) {
    console.log(err);
  } finally {
    isUpdating.value = false;
  }
}
</script>
