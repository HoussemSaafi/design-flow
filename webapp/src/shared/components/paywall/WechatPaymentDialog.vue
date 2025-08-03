<template>
  <q-dialog>
    <q-card class="wechat_pay_card q-pa-md">
      <q-card-section>
        <div class="text-h6 text-center">
          {{ t("scan_with_wechat") }}
        </div>
      </q-card-section>
      <q-card-section>
        <div class="qr-code-container column items-center">
          <div class="qr-code">
            <QrcodeVue :value="wechatQrCode" :size="180"></QrcodeVue>
          </div>
          <div class="row justify-center items-center">
            <svg class="wechat_pay_logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <g>
                <path fill="none" d="M0 0h24v24H0z" />
                <path fill="white"
                  d="M9.27 14.669a.662.662 0 0 1-.88-.269l-.043-.095-1.818-3.998a.473.473 0 0 1 0-.145.327.327 0 0 1 .335-.328.305.305 0 0 1 .196.066l2.18 1.527a.989.989 0 0 0 .546.167.894.894 0 0 0 .342-.066l10.047-4.5a10.73 10.73 0 0 0-8.171-3.526C6.478 3.502 2 7.232 2 11.87a7.83 7.83 0 0 0 3.46 6.296.662.662 0 0 1 .24.727l-.45 1.701a.945.945 0 0 0-.051.24.327.327 0 0 0 .334.334.414.414 0 0 0 .19-.058l2.18-1.265c.16-.098.343-.151.531-.152.099 0 .197.014.29.043 1.063.3 2.161.452 3.265.45 5.525 0 10.01-3.729 10.01-8.33a7.226 7.226 0 0 0-1.097-3.883L9.35 14.625l-.08.044z" />
              </g>
            </svg>
            <div class="text-subtitle1">
              {{ t("wechat_pay") }}
            </div>
          </div>
        </div>
      </q-card-section>

      <q-inner-loading :label="t('wait_process_order')"
        :showing="delivering"
        class="non-selectable lock-blur">
      </q-inner-loading>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import QrcodeVue from 'qrcode.vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });

defineProps<{
  wechatQrCode: string;
  delivering: boolean;
}>();
</script>

<style lang="scss">
.wechat_pay_card {
  .qr-code-container {
    width: 15rem;
    height: 17.5rem;
    background-color: #00C250;
    border-radius: 0.75rem;
    padding: 1rem 0.75rem;
    color: #fff;
    margin-bottom: 1rem;
  }

  .qr-code {
    height: 12.5rem;
    width: 12.5rem;
    background-color: #fff;
    margin-bottom: 1rem;
    padding: 0.625rem;
    border-radius: 0.75rem;
  }

  .wechat_pay_logo {
    height: 2rem;
    width: 2rem;
    margin-right: 0.5rem;
    align-self: flex-end;
  }
}</style>
