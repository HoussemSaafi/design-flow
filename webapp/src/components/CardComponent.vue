<template>
  <transition
    appear
    enter-active-class="animated zoomIn"
    leave-active-class="animated zoomOut"
  >
    <q-card
      :id="`thread-${thread.id || thread.prompt}`" flat bordered
      class="decision-card">
      <q-linear-progress :value="thread.progress" size="xs" v-if="thread.progress > 0"
                         :color="thread.error? 'negative': 'primary'"/>
      <q-card-section class="decision-card-header">
        <q-input
          :model-value="thread.prompt"
          readonly
          :label="$t('original_prompt')"
          class="cursor-pointer q-pa-none items-end"
          bottom-slots
        >
          <template v-slot:prepend v-if="thread.imagePrompt && thread.imagePrompt.startsWith('http')">
            <q-avatar @click="openImagePreview(thread.imagePrompt)" class="cursor-pointer">
              <img :src="thread.imagePrompt">
            </q-avatar>
          </template>
          <template v-slot:after>
            <q-btn round dense flat icon="webhook"
                   @click="addPromptService(thread)"
                   v-if="withToolbar"
                   :disable="(thread.isBusy && !thread.error) || !!thread.error"
                   :color="isServicePromptAlready?'primary': ''"
            >
              <q-tooltip v-if="isServicePromptAlready">
                {{ $t("manage_this_service_prompt") }}
              </q-tooltip>
              <q-tooltip v-else>
                {{ $t("deploy_this_prompt_as_service") }}
              </q-tooltip>
            </q-btn>
          </template>
          <template v-slot:append>
            <div class="row" v-if="thread.previewVariables" style="max-width: 200px;">
              <q-chip class="cursor-pointer col-auto"
                      :icon="item? 'check': 'data_object'"
                      v-for="(item, key) in thread.previewVariables" :key="key" size="xs">
                {{ key }}
                <q-tooltip v-if="item">{{ item }}</q-tooltip>
              </q-chip>
            </div>
          </template>
        </q-input>
        <q-badge v-if="thread.error && !thread.error.includes('gibberish') && !thread.features.includes('gibberish')"
                 color="negative" text-color="black" rounded floating>
          {{ $t("retry") }}
          <q-icon name="error" color="white" class="q-ml-xs"/>
          <q-tooltip>
            {{ thread.error }}
          </q-tooltip>
        </q-badge>
        <q-badge v-else-if="thread.error && thread.error.includes('gibberish')" color="warning" text-color="black" rounded floating>
          {{ $t("retry") }}
          <q-icon name="report" class="q-ml-xs"/>
          <q-tooltip>
            {{ $t("retry_retry_gibberish_hint") }}
          </q-tooltip>
        </q-badge>
      </q-card-section>
      <q-separator/>
      <q-expansion-item
        v-if="!thread.error"
        :model-value="thread.expanded"
        default-opened
        :label="expandLine1(thread)"
        :caption="expandLine2(thread)"
        :icon="targetModelObject?.icon"
      >
        <q-card-section class="q-pa-none">
          <div v-if="thread.promptOptimized">
            <PromptsTab :thread="thread" @tab-switch="onTabSwitch"/>
          </div>
          <div v-else-if="!thread.error" class="q-pa-lg">
            <q-skeleton type="text" square :width="i<3?i===1?'30%':'70%':'100%'" v-for="i in [1,2,3,4,5]" :key="i"/>
          </div>
        </q-card-section>

        <q-separator/>

        <q-card-actions v-if="thread.promptOptimized && !thread.error && withToolbar" align="right">
          <q-btn flat round color="negative" icon="delete_forever"
                 @click="deleteThread(thread)">
            <q-tooltip>
              {{ $t("delete_decision") }}
            </q-tooltip>
            <q-inner-loading :showing="thread.isBusy"/>
          </q-btn>
          <q-space/>
          <q-btn round dense flat icon="refresh" @click="retry(thread)">
            <q-tooltip>
              {{ $t("redo_this_prompt") }}
            </q-tooltip>
          </q-btn>
          <q-btn flat round
                 :icon="thread.isHorizontal?'horizontal_split':'vertical_split'"
                 v-if="thread.previewResults"
                 @click="switchView(thread)">
            <q-tooltip>
              {{ $t("change_view_hint") }}
            </q-tooltip>
          </q-btn>
<!--          <q-btn flat round icon="video_settings" :href="supportedModels.find(m=>m.name===thread.targetModel).website" -->
<!--                 target="_blank"> -->
<!--            <q-tooltip> -->
<!--              {{ $t("test_online") }} {{ supportedModels.find(m => m.name === thread.targetModel).website }} -->
<!--            </q-tooltip> -->
<!--          </q-btn> -->
          <q-btn flat round icon="share" @click="showShareSheet(thread)">
            <q-inner-loading :showing="thread.isBusy"/>
            <q-tooltip>
              {{ $t("share_hint") }}
            </q-tooltip>
          </q-btn>

          <q-btn v-if="targetModelObject?.modality === 'text'" flat round :icon="$q.dark.isActive ? 'img:JinaChatWhite.svg' : 'img:JinaChatBlack.svg'">
            <q-menu>
              <q-list style="min-width: 100px;">
                <q-item clickable v-close-popup @click="sendToJCTab(thread.prompt)">
                  <q-item-section> {{ $t('chat.test_original_prompt') }} </q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="sendToJCTab(
                  tabIndex.toString() ? thread.results[tabIndex].promptOptimized : thread.promptOptimized)">
                  <q-item-section> {{ $t('chat.test_optimized_prompt') }} </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
            <q-tooltip>{{$t('chat.test_prompt1')}}</q-tooltip>
          </q-btn>

          <q-btn flat round icon="content_copy">
            <q-menu>
              <q-list style="min-width: 100px">
                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'opt-prompt')">
                  <q-item-section>{{ $t("copy_optimized_prompt") }}</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'ori-prompt')">
                  <q-item-section>{{ $t("copy_original_prompt") }}</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'opt-output')"
                        v-if="thread.previewResults?.before">
                  <q-item-section>{{ $t("copy_optimized_output") }}</q-item-section>
                </q-item>

                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'ori-output')"
                        v-if="thread.previewResults?.after">
                  <q-item-section>{{ $t("copy_original_output") }}</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'json')">
                  <q-item-section>{{ $t("copy_full_result_as_json") }}</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="copyThreadToClipboard(thread, 'url')">
                  <q-item-section>{{ $t("copy_full_result_as_url") }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
            <q-tooltip>
              {{ $t("copy_json_to_clipboard_v2") }}
            </q-tooltip>
            <q-inner-loading :showing="thread.isBusy"/>
          </q-btn>
          <q-btn flat round icon="screenshot" @click="saveDivScreenshot(`#thread-${thread.id}`)">
            <q-tooltip>
              {{ $t("save_screenshot") }}
            </q-tooltip>
          </q-btn>
          <!--                <q-btn flat round icon="picture_as_pdf" @click="printPDF(thread)"> -->
          <!--                  <q-tooltip> -->
          <!--                    {{ $t("save_pdf") }} -->
          <!--                  </q-tooltip> -->
          <!--                </q-btn> -->
        </q-card-actions>
        <q-card-actions v-else-if="!thread.promptOptimized && withToolbar" align="right">
          <q-btn flat round color="negative" icon="delete_forever"
                 @click="deleteThread(thread)">
            <q-tooltip>
              {{ $t("delete_decision") }}
            </q-tooltip>
          </q-btn>
        </q-card-actions>

      </q-expansion-item>
    </q-card>
  </transition>

</template>
<script lang="ts" setup>
import {
  columnsThreadExport,
  deleteThreadLocal,
  getOptimizedPrompt,
  PromptUIType, supportedModels,
  generatePreview
} from 'stores/prompts';

import {useI18n} from 'vue-i18n';
import {computed, PropType, ref} from 'vue';
import {auth, functions} from 'src/fb';
import {httpsCallable} from 'firebase/functions';
import { saveUserSettings, userSettings} from 'stores/user-store';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {copyToClipboard, exportFile, useQuasar} from 'quasar';
import {useRouter} from 'vue-router';
import html2canvas from 'html2canvas';
import ImageDialog from 'components/ImageDialog.vue';
import NewParametricPromptComponent from 'components/NewParametricPromptComponent.vue';
import useJinaChatUtils from '../composables/useJinaChatUtils';
import PromptsTab from './prompts/PromptsTab.vue';

const analytics = getAnalytics();
const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const props = defineProps({
  thread: {
    type: Object as PropType<PromptUIType>,
    required: true,
    mutable: true,
  },
  withToolbar: {
    type: Boolean,
    default: true,
  }
});
const tabIndex = ref(0)

const { sendToJCTab } = useJinaChatUtils()
defineEmits<{
  (e: 'update:thread', thread: any): void
}>();

const targetModelObject = computed(() => {
  return supportedModels.find(item => item.name === props.thread.targetModel);
});

const onTabSwitch = (id: string) => {
  if(!id.includes('opt-prompt-')) return
  tabIndex.value = Number(id.split('-').pop())
  if (props.thread.features.includes('preview') && !props.thread.results[tabIndex.value].previewResults?.after) {
    const isStreaming = targetModelObject.value?.modality === 'text' && targetModelObject.value.stream !== false;
    generatePreview(props.thread.results[tabIndex.value] as PromptUIType, 'after', $q, undefined, isStreaming, props.thread.id)
  }
}

function expandLine1(thread: PromptUIType) {
  return t('optimized_for') + ' ' + t(thread.targetModel);
}

function expandLine2(thread: PromptUIType) {
  return thread.features.length > 0 ? (t('enabled_features') + ': ' + thread.features.map(f => `${t(f + '_feature')}`).join(', ')) : t('expand_to_see_result');
}


async function deleteThread(thread: PromptUIType) {

  if (!auth.currentUser) {
    $q.notify({
      message: t('login_required'),
      color: 'negative',
      icon: 'warning',
    })
    return;
  }

  logEvent(analytics, 'PP_delete_prompt',);
  $q.dialog({
    title: t('confirm'),
    message: t('delete_decision_confirm'),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    thread.isBusy = true;
    const fn = httpsCallable(functions, 'deletePromptById');
    fn({id: thread.id}).then(() => {
      $q.notify({
        message: t('delete_decision_success'),
        color: 'positive',
        icon: 'check',
      })
      saveUserSettings($q);
    }).catch((error) => {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('delete_decision_error'),
        color: 'negative',
        icon: 'error',
      })
    }).finally(() => {
      thread.isBusy = false;
      deleteThreadLocal(thread);
    })
  })
}

function getImagePreview(isBefore: boolean, thread: PromptUIType) {
  if (isBefore) {
    return thread.previewResults.before || 'error'
  } else {
    return thread.previewResults.after || 'error'
  }
}

function openImagePreview(imgSrc) {
  if (imgSrc && imgSrc !== 'error') {
    $q.dialog({
      component: ImageDialog,
      componentProps: {
        imageSrc: imgSrc,
      }
    })
    logEvent(analytics, 'PP_open_image_preview');
  }
}

function retry(thread: PromptUIType) {
  if (thread.error && thread.error.includes('gibberish')) {
    if (!thread.features.includes('no_spam')) {
      thread.features.push('no_spam');
    }
  }
  getOptimizedPrompt(thread, t, $q, router);
}

async function copyThreadToClipboard(thread: PromptUIType, format: string) {
  const hasOptimizedPrompts = thread.results !== undefined && thread.results.length > 1
  if (format === 'opt-prompt') {
    const optimizedPrompt = hasOptimizedPrompts ? thread.results[tabIndex.value].promptOptimized : thread.promptOptimized
    copyToClipboard(optimizedPrompt).then(() => {
      $q.notify({
        message: t('copied_to_clipboard'), textColor: 'white'
      })
    });

    const fn = httpsCallable(functions, 'copiedOptimizedPrompt');
    fn({id: thread.id}).catch(console.error);
  } else if (format === 'ori-prompt') {
    copyToClipboard(thread.prompt).then(() => {
      $q.notify({
        message: t('copied_to_clipboard'), textColor: 'white'
      })
    });
  } else if (format === 'opt-output') {
    if (thread.previewResults?.after) {
      if (thread.previewResults?.type === 'text') {
        const afterPreviewText = hasOptimizedPrompts ? thread.results[tabIndex.value].previewResults?.after : thread.previewResults?.after
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        copyToClipboard(afterPreviewText!).then(() => {
          $q.notify({
            message: t('copied_to_clipboard'), textColor: 'white'
          })
        });
      } else if (thread.previewResults?.type === 'imageUrl') {
        const afterPreviewImg = hasOptimizedPrompts ? thread.results[tabIndex.value].previewResults?.after : thread.previewResults?.after
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const blob = await fetch(afterPreviewImg!).then(r => r.blob());
        const status = exportFile('after.png', blob, {
          mimeType: 'image/png',
        });

        if (status === true) {
          $q.notify({
            message: t('image_downloaded'),
          })
        } else {
          // browser denied it
          $q.notify({
            message: t('image_download_failed'),
            color: 'negative',
            icon: 'error',
          })
        }
      }
    }
  } else if (format === 'ori-output') {
    if (thread.previewResults?.before) {
      if (thread.previewResults?.type === 'text') {
        copyToClipboard(thread.previewResults?.before).then(() => {
          $q.notify({
            message: t('copied_to_clipboard'), textColor: 'white'
          })
        });
      } else if (thread.previewResults?.type === 'imageUrl') {
        const blob = await fetch(thread.previewResults?.before).then(r => r.blob());
        const status = exportFile('before.png', blob, {
          mimeType: 'image/png',
        });

        if (status === true) {
          $q.notify({
            message: t('image_downloaded'),
          })
        } else {
          // browser denied it
          $q.notify({
            message: t('image_download_failed'),
            color: 'negative',
            icon: 'error',
          })
        }
      }
    }
  } else if (format === 'json') {
    const exportCols = columnsThreadExport.map(c => c.name);
    exportCols.push('results')
    const exportThread = {}
    for (const col of exportCols) {
      exportThread[col] = thread[col];
    }
    copyToClipboard(JSON.stringify(exportThread)).then(() => {
      $q.notify({
        message: t('copied_to_clipboard'), textColor: 'white'
      })
    });
  } else if (format === 'url') {
    makeThreadPublic(thread, () => {
      copyToClipboard(t(`${window.location.origin}/share?thread=` + encodeURIComponent(thread.id))).then(() => {
        $q.notify({
          message: t('copied_to_clipboard'), textColor: 'white'
        })
      });
    })
  }

  logEvent(analytics, 'PP_copy_prompt_to_clipboard', {
    format: format,
    'original_prompt': thread.previewResults?.before,
    'optimized_prompt': thread.previewResults?.after,
    'target_model': thread.targetModel,
  });
}

const regex = /(?:\$|\{|\[)[\w\p{L}]+(?=\s|\}|\])/gu;
const shareActions = ref([
  {
    'color': 'twitter',
    'icon': 'fab fa-twitter',
    'label': 'Twitter',
    'id': 'twitter',
  },
  {
    'color': 'facebook',
    'icon': 'fab fa-facebook',
    'label': 'Facebook',
    'id': 'facebook',
  },
  {
    'color': 'linkedin',
    'icon': 'fab fa-linkedin',
    'label': 'LinkedIn',
    'id': 'linkedin',
  },
  {
    'color': 'reddit',
    'icon': 'fab fa-reddit',
    'label': 'Reddit',
    'id': 'reddit',
  },
  {
    'color': 'telegram',
    'icon': 'fab fa-telegram',
    'label': 'Telegram',
    'id': 'telegram',
  },
  {
    'color': 'whatsapp',
    'icon': 'fab fa-whatsapp',
    'label': 'WhatsApp',
    'id': 'whatsapp',
  },
  {
    'color': 'primary',
    'icon': 'fas fa-envelope',
    'label': t('email'),
    'id': 'email',
  },
  {
    'icon': 'link',
    'label': t('copy_as_link'),
    'id': 'copy_as_link',
  },
  {
    'icon': 'edit_note',
    'label': t('copy_as_txt'),
    'id': 'copy_as_txt',
  }
])

if ($q.platform.is.mobile) {
  shareActions.value.push({
    'icon': $q.platform.is.ios ? 'ios_share' : 'share',
    'label': t('native_share'),
    'id': 'native_share',
  },)
}

function showShareSheet(thread: PromptUIType) {
  $q.bottomSheet({
    title: t('share_sheet_title'),
    message: t('share_sheet_message_v3'),
    grid: true,
    actions: shareActions.value
  }).onOk(action => {
    // console.log('Action chosen:', action.id)
    let shareURL = '';
    const threadURL = `${window.location.origin}/share?thread=` + encodeURIComponent(thread.id);
    switch (action.id) {
      case 'twitter':
        shareURL = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`) + '&url=' + encodeURIComponent(threadURL);
        break;
      case 'facebook':
        shareURL = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(threadURL);
        break;
      case 'linkedin':
        shareURL = 'https://www.linkedin.com/shareArticle?mini=true&url=' + encodeURIComponent(threadURL) + '&title=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`);
        break;
      case 'reddit':
        shareURL = 'https://www.reddit.com/submit?url=' + encodeURIComponent(threadURL) + '&title=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`);
        break;
      case 'telegram':
        shareURL = 'https://t.me/share/url?url=' + encodeURIComponent(threadURL) + '&text=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`);
        break;
      case 'whatsapp':
        shareURL = 'https://wa.me/?text=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`) + '%20' + encodeURIComponent(threadURL);
        break;
      case 'email':
        shareURL = 'mailto:?subject=' + encodeURIComponent(t('share_social_prefix_v2') + `"${thread.prompt}"`) + '&body=' + encodeURIComponent(threadURL);
        break;
      case 'copy_as_txt':
        copyThreadToClipboard(thread, 'opt-prompt')
        break;
      case 'copy_as_link':
        copyThreadToClipboard(thread, 'url')
        break;
      case 'native_share':
        navigator.share({
          title: t('share_social_prefix_v2') + `"${thread.prompt}"`,
          text: t('share_social_prefix_v2') + `"${thread.prompt}"`,
          url: threadURL,
        })
        break;
    }
    if (shareURL) {
      makeThreadPublic(thread, () => {
        logEvent(analytics, 'share', {
          'method': action.id,
          'item_id': thread.id,
        })
        window.open(shareURL, '_blank');
      });
    }

  }).onCancel(() => {
    // console.log('Dismissed')
  }).onDismiss(() => {
    // console.log('I am triggered on both OK and Cancel')
  })
}


function makeThreadPublic(thread: PromptUIType, callback?: any) {
  thread.isBusy = true;
  const fn = httpsCallable(functions, 'sharePromptById');
  fn({id: thread.id}).then(() => {
    $q.notify({
      message: t('make_public_success_v2'),
      caption: t('share_sheet_message_v3'),
      color: 'positive',
      icon: 'share',
    })
    if (callback) {
      callback();
    }
  }).catch((error) => {
    // console.log("Error saving share URL to database", error)
    $q.notify({
      message: error?.message,
      caption: t('make_public_failed'),
      color: 'negative',
      icon: 'error',
    })
  }).finally(() => {
    thread.isBusy = false;
  })
}

function saveDivScreenshot(selector: string) {
  console.log(selector)
  const div = document.querySelector(selector);
  if (div) {
    html2canvas(div).then(canvas => {
      const pngImage = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngImage;
      link.download = 'promptperfect.png';
      document.body.appendChild(link);
      link.click();

      logEvent(analytics, 'PP_take_screenshot',);
    });
  }
}

function switchView(thread: PromptUIType) {
  thread.isHorizontal = !thread.isHorizontal;
  logEvent(analytics, 'PP_switch_view',);
}

function addPromptService(thread: PromptUIType) {
  if (isServicePromptAlready.value) {
    router.push('/services');
    return;
  }
  const prompt = tabIndex.value ? thread.results[tabIndex.value].promptOptimized : thread.promptOptimized;
  $q.dialog({
    component: NewParametricPromptComponent,
    componentProps: {
      prompt: prompt,
      model: thread.targetModel
    }
  }).onOk(() => {
    $q.notify({
        message: t('add_as_service'),
        caption: t('please_check_services_tab'),
        color: 'secondary',
        icon: 'webhook',
      })
    logEvent(analytics, 'PP_service_new_prompt_service', {
      stage: 'success',
    });
  });
}
//
// function isServicePromptAlready(thread: PromptUIType) {
//   userSettings.value.promptServices.forEach((service) => {
//     if (service.prompt === thread.promptOptimized) {
//       console.log('true')
//       return true;
//     }
//   })
//   return false;
// }

const isServicePromptAlready = computed(() => {
  return userSettings.value.promptServices.some(service=> service.prompt === props.thread.promptOptimized)
})

</script>

<style lang="scss">
.decision-card-header .q-field__control {
  height: auto;
}
</style>
