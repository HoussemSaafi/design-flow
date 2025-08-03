<template>
  <q-page :class="`q-pa-none q-pa-sm-xs q-pa-md-sm q-pa-lg-md`">
    <q-card-section class="q-mb-md">
      <div class="text-h6 q-mb-md">
        {{ $t("preferences") }}
      </div>
      <!--      <div class="text-caption text-bold q-mt-lg"> -->
      <!--        {{ $t("allow_multiline_prompt") }} -->
      <!--      </div> -->
      <!--      {{ $t("allow_multiline_prompt_explain") }} -->
      <!--      <br> -->
      <!--      <q-toggle -->
      <!--        :label="userSettings.multilinePrompt? $t('multiline'): $t('singleline')" -->
      <!--        v-model="userSettings.multilinePrompt" -->
      <!--      /> -->
      <!--      <q-separator class="q-my-lg"/> -->

      <q-select
        v-model="locale"
        :options="localeOptions"
        :label="$t('ui_language')"
        emit-value
        map-options
        :hint="$t('ui_language_hint')"
        class="q-mt-lg"
      />
      <br>
      <q-input v-model="version" :label="`${productName} ${$t('version')}`" readonly/>
      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("side_drawer_functions") }}
      </div>
      {{ $t("customize_sidebar_explain") }}

      <q-list bordered separator class="q-my-md">
        <q-item class="q-pa-none">
          <q-btn :label="t('reset_side_drawer')" icon="restart_alt" flat @click="resetDrawerSettings" class="full-width"
                 square
                 color="negative"/>
        </q-item>
        <transition-group enter-to-class="list-enter-from"
                          enter-active-class="animated bounceIn"
                          leave-active-class="animated backOutRight"
                          leave-from-class="list-leave-to"
                          move-class="list-move"
                          enter-from-class="list-enter-from"
                          leave-to-class="list-leave-to">
          <q-item
            v-for="(item, idx) in sidebarDisplayedRoutes"
            :key="item.meta.title"
          >
            <q-item-section avatar>
              <q-icon :name="item.meta.icon"/>
            </q-item-section>
            <q-item-section>
              {{ $t(item.meta.title) }}
            </q-item-section>
            <q-item-section side>
              <q-btn-group flat>
                <q-btn flat icon="arrow_upward" :disable="idx===0" @click="moveItemUp(idx)"/>
                <q-btn flat icon="arrow_downward" :disable="idx===sidebarDisplayedRoutes.length-1"
                       @click="moveItemDown(idx)"/>
                <q-btn flat :icon="userSettings.sideDrawerFeatures[idx].meta.visible?'visibility':'visibility_off'" @click="toggleItemVisibility(idx)"/>
              </q-btn-group>
            </q-item-section>

          </q-item>
        </transition-group>
      </q-list>
      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("text_preview_styling") }}
      </div>
      {{ $t("text_preview_styling_explain") }}
      <div class="q-pa-md row items-start q-gutter-md">
        <q-card flat bordered style="max-width: 300px" class="q-pa-md cursor-pointer q-hoverable non-selectable"
                tag="label" v-for="previewStyle in allPreviewStyles" :key="previewStyle.label" v-ripple>
          <span class="q-focus-helper"></span>
          <q-card-section style="height: 300px">
            <text-preview-component :model-name="'gpt-4'" :model-output="$t('gpt4_sample_text1')"
                                    :show-model-avatar="true" :forced-text-preview-style="previewStyle.value"
                                    :user-input="$t('original_prompt')"
                                    :time-elapsed="7" :show-as-dialog="true" @click.stop.prevent/>
          </q-card-section>
          <q-card-actions align="center">
            <q-radio v-model="userSettings.textPreviewStyle" :val="previewStyle.value" :label="$t(previewStyle.label)"/>
          </q-card-actions>
        </q-card>
      </div>
      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("image_preview_styling") }}
      </div>
      {{ $t("image_preview_styling_explain") }}
      <div class="q-pa-md row items-start q-gutter-md">
        <q-card flat bordered class="q-pa-md cursor-pointer q-hoverable non-selectable"
                tag="label" v-for="previewStyle in allPreviewStyles" :key="previewStyle.label" v-ripple
                style="width: 300px;">
          <span class="q-focus-helper"></span>
          <q-card-section style="height: 300px">
            <image-preview-component :model-name="'dalle'" model-output="example-image-output.png"
                                     :show-model-avatar="true" :forced-text-preview-style="previewStyle.value"
                                     :user-input="$t('original_prompt')"
                                     :time-elapsed="7"
                                     :disable-image-preview="true"
            />
          </q-card-section>
          <q-card-actions align="center">
            <q-radio v-model="userSettings.imagePreviewStyle" :val="previewStyle.value"
                     :label="$t(previewStyle.label)"/>
          </q-card-actions>
        </q-card>
      </div>
      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("arena_timeout_setting") }}
      </div>
      {{ $t("arena_timeout_setting_apply_where") }}
      <q-input
        v-model.number="userSettings.arenaTimeout"
        type="number"
        :label="$t('timeout_in_seconds')"
        :hint="$t('arena_timeout_setting_description')"
      />
      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("advanced_settings_in_preview") }}
      </div>
      {{ $t("preview_model_par_explain") }}
      <q-list class="q-my-md" bordered separator>
        <q-item class="q-pa-none">
          <q-btn flat :label="$t('reset_to_default_2')" icon="restart_alt" text-color="negative" class="full-width" square
                 @click="Object.assign(userSettings.previewSettings, defaultUserSettings.previewSettings)">
            <q-tooltip>
              {{ $t("reset_to_default_explain_2") }}
            </q-tooltip>
          </q-btn>
        </q-item>
        <q-expansion-item
          group="somegroup"
          :icon="item.icon"
          :label="$t(item.name)"
          v-for="(item, idx) in supportedModels" :key="item.name"
        >
          <q-card>
            <q-card-section>
              <q-list>
                <q-item>
                  <q-item-section>
                    <q-btn flat :label="$t('reset_to_default')" icon="restart_alt" text-color="negative"
                           @click="Object.assign(userSettings.previewSettings[item.name], defaultUserSettings.previewSettings[item.name])">
                      <q-tooltip>
                        {{ $t("reset_to_default_explain") }}
                      </q-tooltip>
                    </q-btn>
                  </q-item-section>
                </q-item>
                <q-item v-for="(iitem, ikey) in defaultUserSettings.previewSettings[item.name]" :key="iitem">
                  <q-item-section v-if="ikey!=='stream'">
                    <q-item-label>
                      <q-badge color="primary"><code>{{ ikey }}</code></q-badge>
                    </q-item-label>

                    <q-item-label caption>{{ $t(`${ikey}_description`) }}</q-item-label>
                  </q-item-section>

                  <q-item-section side v-if="ikey!=='stream'">
                    <q-input
                      v-if="ikey==='size' || ikey==='image_quality'"
                      v-model="userSettings.previewSettings[item.name][ikey]"
                      type="text"
                    />
                    <!-- <q-toggle
                      v-else-if="ikey==='stream'"
                      v-model="userSettings.previewSettings[item.name][ikey]"
                      /> -->
                    <q-input
                      v-else
                      v-model.number="userSettings.previewSettings[item.name][ikey]"
                      type="number"
                    />
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>
          </q-card>
        </q-expansion-item>

      </q-list>


      <div class="text-h6 q-my-md q-mt-xl">
        {{ $t("data_management") }}
      </div>
      <q-btn
        flat
        icon="archive"
        :label="$t('archive_long_v2')"
        @click="exportXlsx"
      />
      <br>
      <q-btn flat color="negative" icon="delete_forever"
             :label="$t('delete_all_data_on_server_v2')"
             @click="deleteAllDecisions()">
        <q-tooltip>
          {{ $t("delete_all_data_on_server_hint") }}
        </q-tooltip>
      </q-btn>
      <br>
      <q-btn flat color="negative" icon="folder_delete"
             :label="$t('delete_all_localstorage')"
             @click="deleteLocalStorage()">
        <q-tooltip>
          {{ $t("delete_all_localstorage_hint") }}
        </q-tooltip>
      </q-btn>

      <div class="text-h6 q-my-md q-mt-xl text-negative">
        {{ $t("delete_account") }}
      </div>
      <q-btn flat color="negative" icon="person_remove"
             :label="$t('delete_account_button')"
             @click="deleteAccount()">
        <q-tooltip>
          {{ $t("delete_account_hint") }}
        </q-tooltip>
      </q-btn>
    </q-card-section>

  </q-page>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue';
import {auth, functions} from 'src/fb';
import {
  defaultUserSettings,
  loadUserSettings,
  resetUserSettings,
  saveUserSettings,
  userSettings,
  deleteUserAccount,
  useUserStore,
} from 'stores/user-store';
import {useQuasar} from 'quasar';
import {exportXlsx, supportedModels} from 'stores/prompts';
import {httpsCallable} from 'firebase/functions';
import {getAnalytics, logEvent} from 'firebase/analytics';
import {useI18n} from 'vue-i18n';
import {version, productName} from '../../package.json';
import TextPreviewComponent from 'components/TextPreviewComponent.vue';
import ImagePreviewComponent from 'components/ImagePreviewComponent.vue';
import {featuresRoutes} from 'src/router/routes';
import { merge } from 'lodash';


const $q = useQuasar();
const analytics = getAnalytics();
const userStore = useUserStore();

const {locale} = useI18n({useScope: 'global'})
const localeOptions = ref([
  {value: 'en-US', label: 'English'},
  {value: 'de', label: 'Deutsch'},
  {value: 'es', label: 'Español'},
  {value: 'fr', label: 'Français'},
  {value: 'it', label: 'Italiano'},
  {value: 'ja', label: '日本語'},
  {value: 'ko', label: '한국어'},
  {value: 'zh-CN', label: '简体中文'},
  {value: 'zh-TW', label: '繁體中文'},
  {value: 'ru', label: 'Русский'},
  {value: 'mn', label: 'Монгол'},
])

const allPreviewStyles = [
  {
    label: 'full_chat',
    value: 'chat'
  },
  {
    label: 'only_model_chat1',
    value: 'simple'
  },
  {
    label: 'plain_text1',
    value: 'plain'
  }
]

const {t} = useI18n({useScope: 'global'})

async function deleteLocalStorage() {
  $q.dialog({
    title: t('confirm'),
    message: t('delete_all_localstorage_hint'),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      const uid = auth.currentUser?.uid;
      $q.notify({
        message: t('delete_all_localstorage_success'),
        color: 'positive',
        icon: 'delete_forever',
      })

      await userStore.logout();
      if (uid) {
        $q.localStorage.remove(uid);
      }
      resetUserSettings();
    } catch (error: any) {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('delete_all_localstorage_failed'),
        color: 'negative',
        icon: 'error',
      })
    }
  })
}

const sidebarDisplayedRoutes = computed(() => {
  return userSettings.value.sideDrawerFeatures;
})

function resetDrawerSettings() {
  merge(userSettings.value.sideDrawerFeatures, featuresRoutes);
}

function moveItemUp(idx: number) {
  if (idx > 0) {
    const tmp = userSettings.value.sideDrawerFeatures[idx - 1];
    userSettings.value.sideDrawerFeatures[idx - 1] = userSettings.value.sideDrawerFeatures[idx];
    userSettings.value.sideDrawerFeatures[idx] = tmp;
  }
}

function moveItemDown(idx: number) {
  if (idx < userSettings.value.sideDrawerFeatures.length - 1) {
    const tmp = userSettings.value.sideDrawerFeatures[idx + 1];
    userSettings.value.sideDrawerFeatures[idx + 1] = userSettings.value.sideDrawerFeatures[idx];
    userSettings.value.sideDrawerFeatures[idx] = tmp;
  }
}

function toggleItemVisibility(idx) {
  userSettings.value.sideDrawerFeatures[idx].meta.visible = !userSettings.value.sideDrawerFeatures[idx].meta.visible;
}

async function deleteAllDecisions() {

  const fn = httpsCallable(functions, 'deleteAllPrompts');

  $q.dialog({
    title: t('confirm'),
    message: t('delete_all_data_on_server_hint'),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await fn();
      resetUserSettings();
      $q.notify({
        message: t('deleted_all_threads'),
        color: 'positive',
        icon: 'delete_forever',
      })
    } catch (error: any) {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('error_delete_all_threads'),
        color: 'negative',
        icon: 'error',
      })
    }
  })
}

async function deleteAccount() {
  $q.dialog({
    title: t('confirm'),
    message: t('delete_account_hint'),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      $q.loading.show();
      await deleteUserAccount();
      $q.notify({
        message: t('delete_account_success'),
        color: 'positive',
        icon: 'delete_forever',
      });
      await userStore.logout();


    } catch (error: any) {
      console.error(error);
      $q.notify({
        message: error.message,
        caption: t('delete_account_failed'),
        color: 'negative',
        icon: 'error',
      });
    } finally {
      $q.loading.hide();
    }
  })
}


watch(locale, (newLocale) => {
  console.log('new locale', newLocale)
  userSettings.value.language = newLocale;
  try {
    const langList = import.meta.glob('../../node_modules/quasar/lang/*.mjs')
    langList[`../../node_modules/quasar/lang/${userSettings.value.language}.mjs`]().then(lang => {
      $q.lang.set(lang.default)
    })
    logEvent(analytics, 'PP_change_language', {language: newLocale});
  } catch (err) {
    // Requested Quasar Language Pack does not exist,
    // let's not break the app, so catching error
  }
})

watch(userSettings, (val) => {
  saveUserSettings($q);
}, {deep: true});

onMounted(() => {
  loadUserSettings($q);
})
</script>
<style lang="scss">
.list-move, /* apply transition to moving elements */
.list-enter-active,
.list-leave-active {
  transition: all 0.2s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

</style>
