<template>
  <div :class="rowClass">
    <div v-for="product in visibleProducts" :key="product.name" class="column self-stretch col-12 col-sm-6 col-md-3">
      <q-card bordered flat class="column q-ma-sm full-height">
        <q-card-section>
          <q-item class="q-mb-sm" :href="`${product.url}/?ref=cross-sell-jina-ai`">
            <q-item-section avatar>
              <q-avatar>
                <img :src="`${product.url}/${product.iconLight}`">
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ product.name }}</q-item-label>
              <q-item-label caption>
                {{ t(`${product.name}_slogan`) }}
              </q-item-label>
            </q-item-section>
          </q-item>

          <div class="q-ml-md" v-show="showBadges">
            <q-chip size="xs" :icon="badge.icon" :label="t(badge.name)" v-for="badge in product.features"
                    :key="badge.name"/>
          </div>

          <q-item class="q-mt-sm col-grow" v-show="showLongDescription">
            <q-item-section>{{ t(`${product.name}_long`) }}</q-item-section>
          </q-item>

        </q-card-section>
        <q-separator class="q-mt-auto"/>
        <q-card-actions align="right">
          <slot name="action" :product=product>
            <q-btn color="primary" flat :label="t('learn_more')" :href="`${product.url}/?ref=cross-sell-jina-ai`"
                 icon="launch" target="_blank"/>
          </slot>
        </q-card-actions>
      </q-card>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { computed, toRefs } from 'vue';
import { useI18n } from 'vue-i18n';
import messages from './i18n';
import { ProductName, allProducts } from './products';



const { t } = useI18n({ messages });

interface Props {
  rowClass?: string;
  showBadges?: boolean;
  showLongDescription?: boolean;
  exclude?: ProductName[];
}

const props = withDefaults(defineProps<Props>(), {
  rowClass: 'row items-start',
  showBadges: true,
  showLongDescription: true,
  exclude: () => [],
})

const { exclude, rowClass, showBadges, showLongDescription } = toRefs(props);

const visibleProducts = computed(() => {
  return allProducts.filter(product => !exclude.value.includes(product.name as any))
})
</script>
