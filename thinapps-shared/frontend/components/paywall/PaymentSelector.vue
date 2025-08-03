<template>
  <q-select
    class="payment-selector"
    outlined
    standout="text-black"
    dense
    v-model="paymentProvider"
    emit-value
    :options="paymentProvidersOptions"
    style="display: inline-block;"
  >
    <template v-slot:selected>
      <span style="font-weight: 500;">{{ t("powered_by") }}</span> &nbsp;
      <img
        class="q-ml-sm"
        :src="getPaymentIcon(paymentProvider)"
        :alt="`Logo of ${paymentProvider} payment`"
        style="max-height: 1.8rem;"
      >
    </template>

    <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <img
            :src="getPaymentIcon(scope.opt.value)"
            :style="{width: scope.opt.value === PAYMENT.STRIPE ? '4rem' : '6rem'}"
          />
        </q-item>
      </template>
  </q-select>
</template>

<script setup lang="ts">
import { onMounted, ref, watch, type PropType } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import { PAYMENT } from './types';

import stripePay from 'src/shared/assets/stripe_pay.svg'
import stripePayWhite from 'src/shared/assets/stripe_pay_white.svg'
import weixinPay from 'src/shared/assets/weixin_pay.svg'
import weixinPayWhite from 'src/shared/assets/weixin_pay_white.svg'

const $q = useQuasar();
const { t } = useI18n({useScope: 'global'});

const emit = defineEmits(['update:modelValue']);

const props = defineProps({
  modelValue: {
    type: String as PropType<PAYMENT>,
    default: PAYMENT.STRIPE,
  },
});

const imageMap: Record<string, string> = {
  'stripe_pay': stripePay,
  'stripe_pay_white': stripePayWhite,
  'weixin_pay': weixinPay,
  'weixin_pay_white': weixinPayWhite,
}

const paymentProviders = [
  'stripe',
  'weixin',
] as const;

const paymentProvidersOptions = paymentProviders.map(p => ({
  // TODO: do we need the labels in the future?
  label: p[0].toUpperCase() + p.slice(1) + (p === PAYMENT.STRIPE ? '' : ' (CNY)'),
  value: p,
}));

const paymentProvider = ref<typeof paymentProviders[number]>(paymentProviders[0]);

const getPaymentIcon = (payment: string) => {
  let iconName = `${payment}_pay`;
  if ($q.dark.isActive) {
    iconName += '_white';
  }

  return imageMap[iconName]
}

watch(paymentProvider, (val) => {
  emit('update:modelValue', val);
});

onMounted(() => {
  paymentProvider.value = props.modelValue;
});
</script>

<style lang="scss" scoped>
.payment-selector.q-field--outlined.q-field--highlighted.q-field--focused :deep() .q-field__control {
  color: unset;
  box-shadow: none;

  &::after {
    border-width: 1px;
  }

  &.text-black {
    color: unset !important;
  }
}
</style>
