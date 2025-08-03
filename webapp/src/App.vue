<template>
  <router-view />
</template>

<script lang="ts" setup>
import { watch } from 'vue';
import dayjs from 'dayjs';

import { userSettings } from './stores/user-store';

watch(() => userSettings.value.language, (language) => {
  // update locale for dayjs
  try {
    const dayjsLangList = import.meta.glob('../node_modules/dayjs/esm/locale/*.js');
    const parsedLocale = language === 'en-US' ? 'en' : language;

    dayjsLangList[`../node_modules/dayjs/esm/locale/${parsedLocale.toLowerCase()}.js`]()
      .then(lang => {
        dayjs.locale(lang.default);
      });
  } catch (err) {
    console.log(err)
  }
}, { immediate: true });
</script>
