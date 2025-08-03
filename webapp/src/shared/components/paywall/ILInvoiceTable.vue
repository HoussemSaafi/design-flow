<template>
  <q-table ref="tableRef" flat row-key="_id" :rows="rows" :columns="columns" v-model:pagination="pagination"
    @request="onRequest" :loading="loading">

    <template v-slot:body-cell-actions="props">
      <q-td :props="props">
        <q-btn flat round dense icon="more_vert" :disabled="!mayHaveActions(props.row)" v-touch-hold.mouse="mayBeRefund">
          <q-menu>
            <q-list>
              <q-item clickable v-close-popup @click="emit('urgeToDeliver', props.row)"
                v-if="props.row.status === 'paid' || props.row.status === 'pending_delivery'">
                <q-item-section>{{ t('urge_to_deliver') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="emit('payInvoice', props.row)"
                v-if="props.row.status === 'created' || props.row.status === 'pending_payment'">
                <q-item-section>{{ t('pay_invoice') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup v-if="refundAvailable && props.row.refundAvailableBefore"
                @click="emit('requestRefund', props.row)">
                <q-item-section>{{ t('request_refund') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="closeInvoice(props.row)"
                v-if="props.row.status === 'created' || props.row.status === 'pending_payment'">
                <q-item-section>{{ t('close_invoice') }}</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="refresh">
                <q-item-section>{{ t('refresh') }}</q-item-section>
              </q-item>

            </q-list>
          </q-menu>
        </q-btn>
      </q-td>
    </template>


  </q-table>
  <q-inner-loading :label="t('wait_process_request')" :showing="loading" class="non-selectable lock-blur">
  </q-inner-loading>
  <slot></slot>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { auth } from 'src/fb';
import { useI18n } from 'vue-i18n';
import { APIHubble, InvoiceLite } from '../../api/hubble';

const { t } = useI18n({ useScope: 'global' })

const loading = ref(false);

const emit = defineEmits(['requestRefund', 'urgeToDeliver', 'payInvoice']);

const ilTProps = defineProps({
  refundAvailable: {
    type: Boolean,
    default: false
  }
});

const columns = [
  {
    name: 'createdAt',
    label: t('datetime'),
    field: 'createdAt',
    sortable: false,
    align: 'left',
    format: (val: string) => new Date(val).toLocaleString(),
  },
  {
    name: 'product.name',
    label: t('invoice_product_name'),
    field: 'product', sortable: false, align: 'left',
    format: (val: any) => val.displayName || val.name || val.id,
  },
  {
    name: 'product.type',
    label: t('invoice_product_type'),
    field: 'product', sortable: false, align: 'left',
    format: (val: any) => t(`invoice_product_type_${val.type}`)
  },
  {
    name: 'price',
    label: t('invoice_price'),
    field: 'price',
    sortable: false,
    align: 'left',
    format: (val: any) => `¥${val / 100}`
  },
  {
    name: 'status',
    label: t('invoice_status'),
    field: 'status',
    sortable: false,
    align: 'left',
    format: (val: any) => t(`invoice_${val}`)
  },
  {
    name: '_id',
    label: t('invoice_number'),
    field: '_id',
    sortable: false,
    align: 'left',
  },
  {
    name: 'actions',
    label: t('invoice_actions'),
    field: '',
    sortable: false,
    align: 'right',
  }
]

const rows = ref<any[]>([]);

const overrideRefundAvailable = ref(false);
const refundAvailable = computed(() => overrideRefundAvailable.value || ilTProps.refundAvailable);

function mayHaveActions(invoice: InvoiceLite) {
  if (invoice.status === 'closed' || invoice.status === 'refunded') {
    return false;
  }

  if (invoice.status === 'created' || invoice.status === 'paid' || invoice.status === 'pending_delivery' || invoice.status === 'pending_payment') {
    return true;
  }

  if (invoice.refundAvailableBefore) {
    const t1 = new Date(invoice.refundAvailableBefore);
    const t0 = new Date();

    if (t0 < t1) {
      return true;
    }
  }

  return false;
}

const pagination = ref({
  sortBy: 'createdAt',
  descending: true,
  page: 1,
  rowsPerPage: 5,
  rowsNumber: 10
})
const tableRef = ref();

async function onRequest(input: any) {
  loading.value = true;
  const { sortBy, descending, page, rowsPerPage } = input.pagination;
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('no idToken');
  }

  const client = new APIHubble();
  try {
    const r = await client.listInvoices(idToken, { pageSize: rowsPerPage, pageIndex: page || 1, sort: `${descending ? '-' : ''}${sortBy}` });

    const records = r.parsed.data;
    pagination.value.rowsNumber = r.parsed.meta?.total || 0;
    pagination.value.page = r.parsed.meta?.pageIndex;
    pagination.value.rowsPerPage = r.parsed.meta?.pageSize;

    rows.value.splice(0, rows.value.length, ...records);

    return r.parsed;
  } catch (err) {
    throw err;
  } finally {
    loading.value = false;
  }
}

async function closeInvoice(invoice: InvoiceLite) {
  loading.value = true;
  const idToken = await auth.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('no idToken');
  }

  const client = new APIHubble();
  try {
    const r = await client.closeSingleInvoice(idToken, invoice._id);

    refresh();
    return r.parsed;
  } catch (err) {
    throw err;
  } finally {
    loading.value = false;
  }
}

function refresh() {
  tableRef.value.requestServerInteraction();
}
function mayBeRefund() {
  overrideRefundAvailable.value = true;
}

defineExpose({ refresh });
onMounted(() => {
  tableRef.value.requestServerInteraction();
})


</script>
