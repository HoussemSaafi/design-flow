<template>
  <q-card-section class="q-mb-md">
    <div class="text-h6">{{ t("credits_history.credit_history") }}
    </div>
    {{ t("credits_history.credit_history_hint") }}

    <q-table ref="tableRef" flat row-key="createdAt" :rows="rows" :columns="postColumns" v-model:pagination="pagination"
      :loading="isBusyBilling" @request="getCreditHistory">
      <template v-slot:body-cell-icon="props">
        <q-td key="icon" :props="props">
          <q-icon name="o_add_circle_outline" v-if="props.row.amount > 0" color="primary"></q-icon>
          <q-icon name="o_remove_circle_outline" v-else color="negative"></q-icon>
        </q-td>
      </template>
    </q-table>
  </q-card-section>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { collection, getCountFromServer, getDocs, limit, orderBy, query, startAfter } from 'firebase/firestore';
import { useI18n } from 'vue-i18n';
import { QTable, QTableColumn, QTableProps } from 'quasar';
import { storeToRefs } from 'pinia';

import { db } from 'src/fb';
import { isBusyBilling } from 'src/stores/user-store';
import { APIHubble } from 'src/shared/api/hubble';
import { useUserStore } from 'src/stores/user-store';
import messages from './i18n/index';
import { allProducts } from '../cross-selling/products';

const { t, te } = useI18n({ messages });
const client = new APIHubble();
const userStore = useUserStore();

const { credit, user } = storeToRefs(userStore);

const rows = ref<any[]>([]);
const postColumns = ref<QTableColumn[]>([
  {
    name: 'icon',
    label: '',
    field: 'amount',
    sortable: false,
    align: 'right',
  },
  {
    name: 'createdAt',
    label: t('credits_history.datetime'),
    field: 'createdAt',
    sortable: false,
    align: 'left',
    format: (val) => {
      if (typeof val === 'string') {
        return new Date(val).toLocaleString();
      } else if (val instanceof Date) {
        return val.toLocaleString();
      } else if (val) {
        return val.toDate().toLocaleString();
      }
    },
  },
  {
    name: 'amount',
    label: t('credits_history.amount'),
    field: 'amount',
    sortable: false,
    align: 'left',
    format: (val) => val > 0 ? `+${val}` : `${val}`
  },
  {
    name: 'reason',
    label: t('credits_history.reason'),
    field: 'reason',
    sortable: false,
    align: 'left',
  }
]);

const pagination = ref({
  sortBy: 'desc',
  descending: false,
  page: 1,
  rowsPerPage: 5,
  rowsNumber: undefined as number | undefined,
});
const tableRef = ref<QTable | null>(null);
const historyRef = collection(
  db,
  'users',
  user.value!.uid,
  'creditHistory'
);

getCountFromServer(historyRef);

const getCreditHistory = async (props: QTableProps) => {
  if (!user.value) return;
  if (!props.pagination) return;

  isBusyBilling.value = true;

  const { page, rowsPerPage } = props.pagination;

  if (credit.value.creditSource === 'coinCounter') {
    try {
      if (!postColumns.value.find((column) => column.name === 'product')) {
        postColumns.value.push({
          name: 'product',
          label: t('credits_history.product'),
          field: 'product',
          sortable: false,
          align: 'left',
        });
      }

      return getCreditHistoryFromCoinCenter(page || 1, rowsPerPage);
    } finally {
      isBusyBilling.value = false;
    }
  }

  let q;
  if (page > 1 && rows.value.length > 0) {
    q = query(historyRef, orderBy('createdAt', 'desc'), limit(rowsPerPage), startAfter(rows.value[rows.value.length - 1].createdAt));
  } else {
    q = query(historyRef, orderBy('createdAt', 'desc'), limit(rowsPerPage));
  }

  try {
    const credits = await getDocs(q);
    rows.value.splice(0, rows.value.length, ...credits.docs.map((doc) => {
      const data = doc.data();
      return {
        ...data,
        reason: t(`credits_history.reasons.${data.reason}`),
      };
    }));
    pagination.value.page = page;
    pagination.value.rowsPerPage = rowsPerPage;
  } finally {
    isBusyBilling.value = false;
  }
};

const getCreditHistoryFromCoinCenter = async (page: number, rowsPerPage?: number) => {
  const token = await user.value!.getIdToken();
  const list = await client.listTransactions(token, page, rowsPerPage || pagination.value.rowsNumber);

  const result = list.data.data.map((item) => {
    let reason = '';
    let product = '';

    if (item.metadata?.app) {
      const app = item.metadata.app;
      const p = allProducts.find((p) => p.hubbleIda === app);
      if (p) {
        product = p.name;
      }
      const r = te(`credits_history.reasons.${item.category}`);
      console.log(r);
      reason = r ? t(`credits_history.reasons.${item.category}`) : item.category || 'Unknown';
    }

    return {
      createdAt: new Date(item.createdAt),
      amount: item.amount,
      reason,
      product,
    };
  });

  rows.value = result;
  pagination.value.page = list.data.meta.pageIndex;
  pagination.value.rowsNumber = list.data.meta.total;
  pagination.value.rowsPerPage = list.data.meta.pageSize;
};

onMounted(() => {
  tableRef.value?.requestServerInteraction();
});

watch(() => credit.value.creditSource, () => {
  tableRef.value?.requestServerInteraction();
}, { immediate: true });
</script>
