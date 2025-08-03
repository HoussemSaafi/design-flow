<template>
  <div class="row q-gutter-xl q-my-lg">

    <p v-for="(item, idx) of items" :key="idx" class="text-justified text-caption">
      <q-icon :name="item.icon" class="q-mr-sm" size="sm"></q-icon>
      <span v-if="!item.link">{{ item.text }}</span>
      <a v-else :href="item.link" style="text-decoration: none; color: inherit;">{{ item.text }}</a>
    </p>

  </div>
</template>

<script setup lang="ts">

const items = [
  {
    icon: 'business',
    text: '极纳人工智能（北京）有限公司',
    link: 'https://jinaai.cn'
  },
  {
    icon: 'phone',
    text: '010-53320029',
  },
  {
    icon: 'email',
    text: 'hello@jina.ai',
    link: 'mailto:hello@jina.ai',
  },
  {
    icon: 'place',
    text: '北京市 海淀区 海淀西街48号6号楼5层',
  },
]
</script>
