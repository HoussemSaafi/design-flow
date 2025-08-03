<template>
  <q-dialog ref="dialogRef" persistent>
    <q-card style="width: 90%; max-width: 500px">
      <q-card-section>
        <div class="text-h6">
          <q-icon name="o_card_giftcard" class="q-mr-sm"/>
          {{ $t('20off_lifetime') }}
        </div>
      </q-card-section>
      <q-card-section>
        <div class="q-mb-sm">{{ $t('20off_lifetime_description') }}</div>
      </q-card-section>
      <q-card-section>
        <q-input outlined
                :model-value="userSettings.couponCode"
                :label="$t('coupon_code')"
                class="q-mx-lg"
                readonly
                input-class="text-center text-h6"
        />
      </q-card-section>
      <q-card-section>
        <q-list>
          <q-item v-for="item in ['firstCouponHint1', 'firstCouponHint2', 'firstCouponHint3']" :key="item">
            <q-item-section avatar>
              <q-icon name="task_alt" color="primary"/>
            </q-item-section>
            <q-item-section>
              <q-item-label>
                {{ $t(item) }}
              </q-item-label>
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section avatar>
              <q-icon name="o_timer" color="primary"/>
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-bold">
                {{ $t('expiresAt') }}
                <CountdownComponent :coupon-end-time="userSettings.couponExpiresAt"/>
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <q-card-actions align="right" class="text-primary">
        <q-btn flat :label="$t('later')" @click="clickLater" v-close-popup/>
        <q-btn flat :label="$t('redeemCode')" class="text-bold" @click="onClickRedeem" v-close-popup/>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { useQuasar, useDialogPluginComponent } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { userSettings, saveUserSettings } from 'src/stores/user-store';
import { getAnalytics, logEvent } from 'firebase/analytics';
import CountdownComponent from './CountdownComponent.vue';

const { dialogRef } = useDialogPluginComponent();

const $q = useQuasar();
const {t} = useI18n({useScope: 'global'})
const router = useRouter();
const analytics = getAnalytics();

function onClickRedeem() {
  userSettings.value.clickRedeem = true;
  logEvent(analytics, 'PP_coupon_dialog', {
    user_event: 'redeem',
  });
  saveUserSettings($q);
  router.push('/billing');
}

function clickLater() {
  logEvent(analytics, 'PP_coupon_dialog', {
    user_action: 'later',
  });
  $q.notify({
    message: t('coupon_dialog_later'),
    color: 'positive',
    icon: 'o_redeem',
  });
}
</script>
