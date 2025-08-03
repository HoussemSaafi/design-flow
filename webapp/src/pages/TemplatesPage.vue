<template>
  <q-page class="templates-page">
    <!-- Minimalistic Header -->
    <div class="minimal-header">
      <div class="header-content">
        <h1 class="page-title">
          Create your perfect<br>
          <span class="title-accent">template experience</span><br>
          <span class="title-secondary">with the features you want</span>
        </h1>
        <p class="page-description">
          {{ $t("templates.description") }}
        </p>

        <!-- Navigation Pills -->
        <div class="nav-pills">
          <q-btn
            :class="['nav-pill', { active: platformFilter === 'web' }]"
            @click="platformFilter = 'web'"
            unelevated
            no-caps
            rounded
          >
            <q-icon name="desktop_mac" size="18px" class="q-mr-xs" />
            Templates
          </q-btn>
          <q-btn
            :class="['nav-pill', { active: platformFilter === 'mobile' }]"
            @click="platformFilter = 'mobile'"
            unelevated
            no-caps
            rounded
          >
            <q-icon name="phone_iphone" size="18px" class="q-mr-xs" />
            Mobile
          </q-btn>
        </div>

        <!-- Search Bar -->
        <div class="search-section">
          <q-input
            v-model="searchQuery"
            placeholder="What type of template are you interested in?"
            borderless
            class="main-search"
          >
            <template v-slot:append>
              <q-btn round dense color="pink" unelevated class="search-btn">
                <q-icon name="search" color="white" size="16px" />
              </q-btn>
            </template>
          </q-input>
        </div>

      </div>
    </div>

    <!-- Dribbble-style Filter Categories -->
    <div class="filter-categories">
      <div class="categories-scroll">
        <q-btn
          v-for="category in filterCategories"
          :key="category.value"
          :label="category.label"
          :class="['category-btn', { active: activeCategory === category.value }]"
          @click="activeCategory = category.value"
          flat
          no-caps
          rounded
        />
        <q-btn
          icon="tune"
          :label="$t('Filters')"
          :class="['category-btn', 'filters-btn', { active: showAdvancedFilters }]"
          @click="showAdvancedFilters = !showAdvancedFilters"
          flat
          no-caps
          rounded
        >
          <q-badge v-if="activeFiltersCount > 0" color="pink" floating>
            {{ activeFiltersCount }}
          </q-badge>
        </q-btn>
      </div>
    </div>

    <!-- Advanced Filters Panel -->
    <q-slide-transition>
      <div v-show="showAdvancedFilters" class="advanced-filters-panel">
        <div class="filters-content">
          <div class="filter-row">
            <div class="filter-group">
              <label class="filter-label">Category</label>
              <q-select
                v-model="categoryFilter"
                :options="categoryOptions"
                dense
                outlined
                clearable
                emit-value
                map-options
                class="filter-select"
              />
            </div>

            <div class="filter-group">
              <label class="filter-label">Industry</label>
              <q-select
                v-model="industryFilter"
                :options="industryOptions"
                dense
                outlined
                clearable
                emit-value
                map-options
                class="filter-select"
              />
            </div>

            <div class="filter-group">
              <label class="filter-label">Tags</label>
              <q-select
                v-model="tagsFilter"
                :options="tagOptions"
                dense
                outlined
                clearable
                multiple
                use-chips
                emit-value
                map-options
                class="filter-select"
              />
            </div>

            <div class="filter-group">
              <q-btn
                unelevated
                no-caps
                label="Clear all"
                @click="clearAllFilters"
                :disable="!hasActiveFilters"
                color="grey-4"
                text-color="grey-7"
                class="clear-filters-btn"
              />
            </div>
          </div>
        </div>
      </div>
    </q-slide-transition>

    <!-- Templates Masonry Grid -->
    <div class="templates-container">
      <!-- Grid View -->
      <div v-if="!showAsTable">
        <div class="templates-grid">
          <div
            v-for="template in paginatedTemplates"
            :key="template.id"
            class="template-card-wrapper"
          >
            <q-intersection
              transition="scale"
              :threshold="[0.1]"
              :root-margin="'-20px 0px -20px 0px'"
              once
              class="template-card-intersection"
            >
              <div class="elegant-template-card" @click="openTemplateDetail(template)">
                <div class="card-image-container">
                  <img :src="template.image" :alt="template.name" />

                  <!-- Minimalistic Hover Overlay -->
                  <div class="card-hover-overlay">
                    <div class="overlay-gradient">
                      <!-- Popular Badge -->
                      <q-badge
                        v-if="template.isPopular"
                        color="orange"
                        text-color="white"
                        floating
                        class="popular-badge"
                      >
                        <q-icon name="trending_up" size="12px" class="q-mr-xs" />
                        Popular
                      </q-badge>

                      <!-- Bottom Content -->
                      <div class="overlay-content">
                        <div class="overlay-info">
                          <h3 class="overlay-title">{{ template.name }}</h3>
                        </div>

                        <!-- Action Buttons -->
                        <div class="overlay-actions">
                          <q-btn
                            fab
                            color="white"
                            text-color="dark"
                            icon="bookmark_border"
                            size="sm"
                            class="action-btn"
                            @click.stop=""
                          />
                          <q-btn
                            fab
                            color="white"
                            text-color="dark"
                            icon="favorite_border"
                            size="sm"
                            class="action-btn"
                            @click.stop=""
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </q-intersection>
          </div>
        </div>

        <!-- Pagination -->
        <div class="pagination-section" v-if="pagesNumber > 1">
          <q-pagination
            v-model="pagination.page"
            :max="pagesNumber"
            direction-links
            flat
            color="grey-8"
            active-color="pink"
            class="justify-center"
          />
        </div>
      </div>

      <!-- Table View -->
      <div v-else>
        <q-table
          ref="templatesTable"
          :rows="filteredTemplates"
          flat
          row-key="id"
          :columns="columns"
          :filter="searchQuery"
          v-model:pagination="pagination"
          :rows-per-page-options="rowsPerPageOptions"
          :loading="loading"
        >
          <!-- Table Row Template -->
          <template v-slot:body="props">
            <q-tr :props="props" class="cursor-pointer" @click="openTemplateDetail(props.row)">
              <q-td key="name" :props="props">
                <div class="row items-center">
                  <q-avatar size="md" class="q-mr-md">
                    <img :src="props.row.image" :alt="props.row.name" />
                  </q-avatar>
                  <div>
                    <div class="text-weight-medium">{{ props.row.name }}</div>
                    <div class="text-caption text-grey-6">{{ props.row.company }}</div>
                  </div>
                </div>
              </q-td>
              <q-td key="category" :props="props">
                <q-badge
                  :color="props.row.category === 'web' ? 'primary' : 'accent'"
                  :label="$t(`templates.category_${props.row.category}`)"
                />
              </q-td>
              <q-td key="tags" :props="props">
                <q-chip
                  v-for="tag in props.row.tags.slice(0, 3)"
                  :key="tag"
                  size="sm"
                  outline
                  class="q-mr-xs"
                >
                  {{ tag }}
                </q-chip>
              </q-td>
              <q-td key="actions" :props="props">
                <q-btn
                  flat
                  round
                  size="sm"
                  icon="visibility"
                  @click.stop="openTemplateDetail(props.row)"
                >
                  <q-tooltip>{{ $t('templates.view_details') }}</q-tooltip>
                </q-btn>
                <q-btn
                  flat
                  round
                  size="sm"
                  icon="launch"
                  @click.stop="openPreview(props.row)"
                  v-if="props.row.previewUrl"
                >
                  <q-tooltip>{{ $t('templates.open_preview') }}</q-tooltip>
                </q-btn>
              </q-td>
            </q-tr>
          </template>
        </q-table>
      </div>

      <!-- View Toggle -->
      <div class="view-controls">
        <q-btn-group flat>
          <q-btn
            :color="!showAsTable ? 'grey-8' : 'grey-6'"
            :icon="!showAsTable ? 'dashboard' : 'border_all'"
            :label="$q.screen.gt.xs ? (!showAsTable ? 'Grid' : 'Table') : ''"
            @click="showAsTable = !showAsTable"
            flat
            no-caps
          />
        </q-btn-group>
      </div>
    </div>

    <!-- Template Detail Dialog -->
    <q-dialog
      v-model="showDetailDialog"
      maximized
      transition-show="slide-up"
      transition-hide="slide-down"
    >
      <TemplateDetailDialog
        :template="selectedTemplate"
        @close="closeTemplateDetail"
      />
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import BadgeComponent from '../components/BadgeComponent.vue';
import TemplateCard from '../components/templates/TemplateCard.vue';
import TemplateDetailDialog from '../components/templates/TemplateDetailDialog.vue';

interface Template {
  id: string;
  name: string;
  description: string;
  category: 'web' | 'mobile';
  tags: string[];
  image: string;
  previewUrl?: string;
  previewScreens?: string[];
  isPopular: boolean;
  company: string;
  industry: string;
  colors: string[];
  features: string[];
}

const { t } = useI18n({ useScope: 'global' });
const $q = useQuasar();

// Reactive data
const platformFilter = ref('web');
const sortFilter = ref('latest');
const searchQuery = ref('');
const showDetailDialog = ref(false);
const selectedTemplate = ref<Template | null>(null);
const loading = ref(false);
const showAsTable = ref(false);
const showAdvancedFilters = ref(false);
const activeCategory = ref('all');

// Platform switcher computed property
const isWebPlatform = computed({
  get: () => platformFilter.value === 'web',
  set: (value) => {
    platformFilter.value = value ? 'web' : 'mobile';
  }
});

// Advanced filter options
const categoryFilter = ref<string | null>(null);
const industryFilter = ref<string | null>(null);
const tagsFilter = ref<string[]>([]);

// Filter options
const categoryOptions = computed(() => [
  { label: t('templates.category_web'), value: 'web' },
  { label: t('templates.category_mobile'), value: 'mobile' }
]);

const sortOptions = computed(() => [
  { label: t('templates.latest'), value: 'latest' },
  { label: t('templates.most_popular'), value: 'popular' },
  { label: t('templates.top_rated'), value: 'rated' }
]);

const industryOptions = computed(() => {
  const industries = [...new Set(templates.value.map(t => t.industry))];
  return industries.map(industry => ({ label: industry, value: industry }));
});

const tagOptions = computed(() => {
  const allTags = templates.value.flatMap(t => t.tags);
  const uniqueTags = [...new Set(allTags)];
  return uniqueTags.map(tag => ({ label: tag, value: tag }));
});

// Filter categories for Dribbble-style navigation
const filterCategories = computed(() => [
  { label: 'Discover', value: 'all' },
  { label: 'Animation', value: 'animation' },
  { label: 'Branding', value: 'branding' },
  { label: 'Illustration', value: 'illustration' },
  { label: 'Mobile', value: 'mobile' },
  { label: 'Print', value: 'print' },
  { label: 'Product Design', value: 'product' },
  { label: 'Typography', value: 'typography' },
  { label: 'Web Design', value: 'web' }
]);

// Computed properties for filters
const hasActiveFilters = computed(() => {
  return categoryFilter.value !== null ||
         industryFilter.value !== null ||
         tagsFilter.value.length > 0;
});

const activeFiltersCount = computed(() => {
  let count = 0;
  if (categoryFilter.value) count++;
  if (industryFilter.value) count++;
  if (tagsFilter.value.length > 0) count++;
  return count;
});

// Table configuration
const pagination = ref({
  page: 1,
  rowsPerPage: 24
});

// Pagination computed properties (matching Functions page)
const rowsPerPageOptions = computed(() => {
  return $q.screen.gt.xs
    ? $q.screen.gt.sm ? [12, 24, 48] : [12, 24]
    : [12]
});

const pagesNumber = computed(() => {
  return Math.ceil(filteredTemplates.value.length / pagination.value.rowsPerPage);
});

// Add paginated templates for masonry grid
const paginatedTemplates = computed(() => {
  const start = (pagination.value.page - 1) * pagination.value.rowsPerPage;
  const end = start + pagination.value.rowsPerPage;
  return filteredTemplates.value.slice(start, end);
});

const columns = [
  {
    name: 'name',
    required: true,
    label: 'Name',
    align: 'left' as const,
    field: 'name',
    sortable: true
  },
  {
    name: 'category',
    label: 'Category',
    align: 'left' as const,
    field: 'category',
    sortable: true
  },
  {
    name: 'tags',
    label: 'Tags',
    align: 'left' as const,
    field: 'tags'
  },
  {
    name: 'actions',
    label: 'Actions',
    align: 'right' as const,
    field: 'actions'
  }
];

// Mock template data
const templates = ref<Template[]>([
  {
    id: '1',
    name: 'Airbnb',
    description: 'Vacation rentals & experiences platform',
    category: 'web',
    tags: ['travel', 'booking', 'marketplace'],
    image: 'https://picsum.photos/400/300?random=1',
    previewScreens: [
      'https://picsum.photos/400/300?random=1',
      'https://picsum.photos/400/300?random=2',
      'https://picsum.photos/400/300?random=3',
      'https://picsum.photos/400/300?random=4'
    ],
    previewUrl: 'https://airbnb.com',
    isPopular: true,
    company: 'Airbnb',
    industry: 'Travel & Hospitality',
    colors: ['#FF5A5F', '#00A699', '#FC642D'],
    features: ['Search & Filter', 'Booking System', 'User Reviews', 'Interactive Maps']
  },
  {
    id: '2',
    name: 'Adidas',
    description: 'Sports & lifestyle e-commerce',
    category: 'web',
    tags: ['sports', 'ecommerce', 'fashion'],
    image: 'https://picsum.photos/400/300?random=5',
    previewScreens: [
      'https://picsum.photos/400/300?random=5',
      'https://picsum.photos/400/300?random=6',
      'https://picsum.photos/400/300?random=7',
      'https://picsum.photos/400/300?random=8'
    ],
    previewUrl: 'https://adidas.com',
    isPopular: true,
    company: 'Adidas',
    industry: 'Sports & Fashion',
    colors: ['#000000', '#FFFFFF', '#767677'],
    features: ['Product Catalog', 'Shopping Cart', 'Size Guide', 'Athletic Performance']
  },
  {
    id: '3',
    name: 'Coursera',
    description: 'Online learning platform',
    category: 'web',
    tags: ['education', 'learning', 'courses'],
    image: 'https://picsum.photos/400/300?random=9',
    previewScreens: [
      'https://picsum.photos/400/300?random=9',
      'https://picsum.photos/400/300?random=10',
      'https://picsum.photos/400/300?random=11',
      'https://picsum.photos/400/300?random=12'
    ],
    previewUrl: 'https://coursera.org',
    isPopular: true,
    company: 'Coursera',
    industry: 'Education',
    colors: ['#0056D3', '#FFFFFF', '#F7F9FA'],
    features: ['Course Catalog', 'Video Player', 'Progress Tracking', 'Certificates']
  },
  {
    id: '4',
    name: 'Blackbird',
    description: 'Restaurant rewards app',
    category: 'mobile',
    tags: ['food', 'rewards', 'dining'],
    image: '/screenshots/arena-dark.png',
    previewScreens: [
      '/screenshots/arena-dark.png',
      '/screenshots/arena-light.png',
      '/screenshots/fewshot_prompt-dark.png',
      '/screenshots/fewshot_prompt-light.png'
    ],
    isPopular: false,
    company: 'Blackbird',
    industry: 'Food & Dining',
    colors: ['#000000', '#FF6B35', '#FFFFFF'],
    features: ['Loyalty Program', 'Location Services', 'Reservation System', 'Menu Integration']
  },
  {
    id: '5',
    name: 'Coinbase Wallet',
    description: 'Cryptocurrency wallet app',
    category: 'mobile',
    tags: ['crypto', 'finance', 'wallet'],
    image: 'https://picsum.photos/400/300?random=17',
    previewScreens: [
      'https://picsum.photos/400/300?random=17',
      'https://picsum.photos/400/300?random=18',
      'https://picsum.photos/400/300?random=19',
      'https://picsum.photos/400/300?random=20'
    ],
    isPopular: true,
    company: 'Coinbase',
    industry: 'Cryptocurrency',
    colors: ['#0052FF', '#000000', '#FFFFFF'],
    features: ['Crypto Trading', 'Portfolio Tracking', 'Security Features', 'DeFi Integration']
  },
  {
    id: '6',
    name: 'Check',
    description: 'E-scooter sharing app',
    category: 'mobile',
    tags: ['transport', 'sharing', 'mobility'],
    image: 'https://picsum.photos/400/300?random=21',
    previewScreens: [
      'https://picsum.photos/400/300?random=21',
      'https://picsum.photos/400/300?random=22',
      'https://picsum.photos/400/300?random=23',
      'https://picsum.photos/400/300?random=24'
    ],
    isPopular: false,
    company: 'Check',
    industry: 'Transportation',
    colors: ['#00D4AA', '#000000', '#FFFFFF'],
    features: ['Scooter Locator', 'QR Code Scanner', 'Trip Tracking', 'Payment Integration']
  },
  {
    id: '7',
    name: 'Netflix',
    description: 'Streaming entertainment platform',
    category: 'web',
    tags: ['entertainment', 'streaming', 'video'],
    image: 'https://picsum.photos/400/300?random=25',
    previewScreens: [
      'https://picsum.photos/400/300?random=25',
      'https://picsum.photos/400/300?random=26',
      'https://picsum.photos/400/300?random=27',
      'https://picsum.photos/400/300?random=28'
    ],
    previewUrl: 'https://netflix.com',
    isPopular: true,
    company: 'Netflix',
    industry: 'Entertainment',
    colors: ['#E50914', '#000000', '#FFFFFF'],
    features: ['Video Streaming', 'Personalized Recommendations', 'Multi-device Support', 'Content Discovery']
  },
  {
    id: '8',
    name: 'Spotify',
    description: 'Music streaming platform',
    category: 'web',
    tags: ['music', 'streaming', 'audio'],
    image: 'https://picsum.photos/400/300?random=29',
    previewScreens: [
      'https://picsum.photos/400/300?random=29',
      'https://picsum.photos/400/300?random=30',
      'https://picsum.photos/400/300?random=31',
      'https://picsum.photos/400/300?random=32'
    ],
    previewUrl: 'https://spotify.com',
    isPopular: true,
    company: 'Spotify',
    industry: 'Music & Audio',
    colors: ['#1DB954', '#000000', '#FFFFFF'],
    features: ['Music Library', 'Playlists', 'Social Features', 'Offline Mode']
  },
  {
    id: '9',
    name: 'GitHub',
    description: 'Code repository and collaboration platform',
    category: 'web',
    tags: ['development', 'code', 'collaboration'],
    image: 'https://picsum.photos/400/300?random=33',
    previewScreens: [
      'https://picsum.photos/400/300?random=33',
      'https://picsum.photos/400/300?random=34',
      'https://picsum.photos/400/300?random=35',
      'https://picsum.photos/400/300?random=36'
    ],
    previewUrl: 'https://github.com',
    isPopular: true,
    company: 'GitHub',
    industry: 'Development',
    colors: ['#24292e', '#FFFFFF', '#0366d6'],
    features: ['Code Repository', 'Issue Tracking', 'Pull Requests', 'CI/CD']
  },
  {
    id: '10',
    name: 'Figma',
    description: 'Collaborative design platform',
    category: 'web',
    tags: ['design', 'collaboration', 'prototyping'],
    image: 'https://picsum.photos/400/300?random=37',
    previewScreens: [
      'https://picsum.photos/400/300?random=37',
      'https://picsum.photos/400/300?random=38',
      'https://picsum.photos/400/300?random=39',
      'https://picsum.photos/400/300?random=40'
    ],
    previewUrl: 'https://figma.com',
    isPopular: true,
    company: 'Figma',
    industry: 'Design',
    colors: ['#F24E1E', '#FF7262', '#A259FF'],
    features: ['Vector Design', 'Prototyping', 'Real-time Collaboration', 'Design Systems']
  },
  {
    id: '11',
    name: 'Notion',
    description: 'All-in-one workspace for notes and collaboration',
    category: 'web',
    tags: ['productivity', 'notes', 'collaboration'],
    image: 'https://picsum.photos/400/300?random=41',
    previewScreens: [
      'https://picsum.photos/400/300?random=41',
      'https://picsum.photos/400/300?random=42',
      'https://picsum.photos/400/300?random=43',
      'https://picsum.photos/400/300?random=44'
    ],
    previewUrl: 'https://notion.so',
    isPopular: true,
    company: 'Notion',
    industry: 'Productivity',
    colors: ['#000000', '#FFFFFF', '#37352F'],
    features: ['Note Taking', 'Database', 'Project Management', 'Templates']
  },
  {
    id: '12',
    name: 'Slack',
    description: 'Team communication platform',
    category: 'web',
    tags: ['communication', 'team', 'messaging'],
    image: 'https://picsum.photos/400/300?random=45',
    previewScreens: [
      'https://picsum.photos/400/300?random=45',
      'https://picsum.photos/400/300?random=46',
      'https://picsum.photos/400/300?random=47',
      'https://picsum.photos/400/300?random=48'
    ],
    previewUrl: 'https://slack.com',
    isPopular: true,
    company: 'Slack',
    industry: 'Communication',
    colors: ['#4A154B', '#FFFFFF', '#36C5F0'],
    features: ['Channels', 'Direct Messages', 'File Sharing', 'Integrations']
  },
  {
    id: '13',
    name: 'Discord',
    description: 'Voice, video and text communication service',
    category: 'web',
    tags: ['communication', 'gaming', 'voice'],
    image: 'https://picsum.photos/400/300?random=49',
    previewScreens: [
      'https://picsum.photos/400/300?random=49',
      'https://picsum.photos/400/300?random=50',
      'https://picsum.photos/400/300?random=51',
      'https://picsum.photos/400/300?random=52'
    ],
    previewUrl: 'https://discord.com',
    isPopular: true,
    company: 'Discord',
    industry: 'Gaming',
    colors: ['#5865F2', '#FFFFFF', '#23272A'],
    features: ['Voice Channels', 'Text Chat', 'Screen Sharing', 'Server Management']
  },
  {
    id: '14',
    name: 'Trello',
    description: 'Project management and collaboration tool',
    category: 'web',
    tags: ['productivity', 'project-management', 'kanban'],
    image: 'https://picsum.photos/400/300?random=53',
    previewScreens: [
      'https://picsum.photos/400/300?random=53',
      'https://picsum.photos/400/300?random=54',
      'https://picsum.photos/400/300?random=55',
      'https://picsum.photos/400/300?random=56'
    ],
    previewUrl: 'https://trello.com',
    isPopular: false,
    company: 'Trello',
    industry: 'Productivity',
    colors: ['#0079BF', '#FFFFFF', '#026AA7'],
    features: ['Kanban Boards', 'Card Management', 'Team Collaboration', 'Power-Ups']
  },
  {
    id: '15',
    name: 'Canva',
    description: 'Graphic design platform',
    category: 'web',
    tags: ['design', 'graphics', 'templates'],
    image: 'https://picsum.photos/400/300?random=57',
    previewScreens: [
      'https://picsum.photos/400/300?random=57',
      'https://picsum.photos/400/300?random=58',
      'https://picsum.photos/400/300?random=59',
      'https://picsum.photos/400/300?random=60'
    ],
    previewUrl: 'https://canva.com',
    isPopular: true,
    company: 'Canva',
    industry: 'Design',
    colors: ['#00C4CC', '#FFFFFF', '#7D2AE8'],
    features: ['Design Templates', 'Drag & Drop Editor', 'Stock Photos', 'Brand Kit']
  },
  {
    id: '16',
    name: 'Zoom',
    description: 'Video conferencing platform',
    category: 'web',
    tags: ['video', 'conferencing', 'meetings'],
    image: 'https://picsum.photos/400/300?random=61',
    previewScreens: [
      'https://picsum.photos/400/300?random=61',
      'https://picsum.photos/400/300?random=62',
      'https://picsum.photos/400/300?random=63',
      'https://picsum.photos/400/300?random=64'
    ],
    previewUrl: 'https://zoom.us',
    isPopular: true,
    company: 'Zoom',
    industry: 'Communication',
    colors: ['#2D8CFF', '#FFFFFF', '#0E71EB'],
    features: ['Video Meetings', 'Screen Sharing', 'Recording', 'Breakout Rooms']
  },
  {
    id: '17',
    name: 'Dropbox',
    description: 'Cloud storage and file sharing service',
    category: 'web',
    tags: ['storage', 'cloud', 'file-sharing'],
    image: 'https://picsum.photos/400/300?random=65',
    previewScreens: [
      'https://picsum.photos/400/300?random=65',
      'https://picsum.photos/400/300?random=66',
      'https://picsum.photos/400/300?random=67',
      'https://picsum.photos/400/300?random=68'
    ],
    previewUrl: 'https://dropbox.com',
    isPopular: false,
    company: 'Dropbox',
    industry: 'Cloud Storage',
    colors: ['#0061FF', '#FFFFFF', '#0D2481'],
    features: ['File Storage', 'File Sharing', 'Sync', 'Collaboration']
  },
  {
    id: '18',
    name: 'LinkedIn',
    description: 'Professional networking platform',
    category: 'web',
    tags: ['networking', 'professional', 'jobs'],
    image: 'https://picsum.photos/400/300?random=69',
    previewScreens: [
      'https://picsum.photos/400/300?random=69',
      'https://picsum.photos/400/300?random=70',
      'https://picsum.photos/400/300?random=71',
      'https://picsum.photos/400/300?random=72'
    ],
    previewUrl: 'https://linkedin.com',
    isPopular: true,
    company: 'LinkedIn',
    industry: 'Professional',
    colors: ['#0077B5', '#FFFFFF', '#00A0DC'],
    features: ['Professional Profile', 'Job Search', 'Networking', 'Content Sharing']
  },
  {
    id: '19',
    name: 'Twitter',
    description: 'Social media and microblogging platform',
    category: 'web',
    tags: ['social', 'microblogging', 'news'],
    image: 'https://picsum.photos/400/300?random=73',
    previewScreens: [
      'https://picsum.photos/400/300?random=73',
      'https://picsum.photos/400/300?random=74',
      'https://picsum.photos/400/300?random=75',
      'https://picsum.photos/400/300?random=76'
    ],
    previewUrl: 'https://twitter.com',
    isPopular: true,
    company: 'Twitter',
    industry: 'Social Media',
    colors: ['#1DA1F2', '#FFFFFF', '#14171A'],
    features: ['Tweets', 'Timeline', 'Trending Topics', 'Direct Messages']
  },
  {
    id: '20',
    name: 'YouTube',
    description: 'Video sharing and streaming platform',
    category: 'web',
    tags: ['video', 'streaming', 'content'],
    image: 'https://picsum.photos/400/300?random=77',
    previewScreens: [
      'https://picsum.photos/400/300?random=77',
      'https://picsum.photos/400/300?random=78',
      'https://picsum.photos/400/300?random=79',
      'https://picsum.photos/400/300?random=80'
    ],
    previewUrl: 'https://youtube.com',
    isPopular: true,
    company: 'YouTube',
    industry: 'Entertainment',
    colors: ['#FF0000', '#FFFFFF', '#282828'],
    features: ['Video Upload', 'Live Streaming', 'Subscriptions', 'Monetization']
  },
  {
    id: '21',
    name: 'Medium',
    description: 'Online publishing platform',
    category: 'web',
    tags: ['writing', 'publishing', 'content'],
    image: 'https://picsum.photos/400/300?random=81',
    previewScreens: [
      'https://picsum.photos/400/300?random=81',
      'https://picsum.photos/400/300?random=82',
      'https://picsum.photos/400/300?random=83',
      'https://picsum.photos/400/300?random=84'
    ],
    previewUrl: 'https://medium.com',
    isPopular: false,
    company: 'Medium',
    industry: 'Publishing',
    colors: ['#000000', '#FFFFFF', '#757575'],
    features: ['Article Writing', 'Reading Lists', 'Publications', 'Claps']
  },
  {
    id: '22',
    name: 'Shopify',
    description: 'E-commerce platform for online stores',
    category: 'web',
    tags: ['e-commerce', 'shopping', 'business'],
    image: 'https://picsum.photos/400/300?random=85',
    previewScreens: [
      'https://picsum.photos/400/300?random=85',
      'https://picsum.photos/400/300?random=86',
      'https://picsum.photos/400/300?random=87',
      'https://picsum.photos/400/300?random=88'
    ],
    previewUrl: 'https://shopify.com',
    isPopular: true,
    company: 'Shopify',
    industry: 'E-commerce',
    colors: ['#96BF48', '#FFFFFF', '#004C3F'],
    features: ['Online Store', 'Payment Processing', 'Inventory Management', 'Analytics']
  },
  {
    id: '23',
    name: 'Stripe',
    description: 'Online payment processing platform',
    category: 'web',
    tags: ['payments', 'fintech', 'business'],
    image: 'https://picsum.photos/400/300?random=89',
    previewScreens: [
      'https://picsum.photos/400/300?random=89',
      'https://picsum.photos/400/300?random=90',
      'https://picsum.photos/400/300?random=91',
      'https://picsum.photos/400/300?random=92'
    ],
    previewUrl: 'https://stripe.com',
    isPopular: true,
    company: 'Stripe',
    industry: 'Fintech',
    colors: ['#635BFF', '#FFFFFF', '#0A2540'],
    features: ['Payment Processing', 'Billing', 'Connect', 'Radar']
  },
  {
    id: '24',
    name: 'Mailchimp',
    description: 'Email marketing and automation platform',
    category: 'web',
    tags: ['email', 'marketing', 'automation'],
    image: 'https://picsum.photos/400/300?random=93',
    previewScreens: [
      'https://picsum.photos/400/300?random=93',
      'https://picsum.photos/400/300?random=94',
      'https://picsum.photos/400/300?random=95',
      'https://picsum.photos/400/300?random=96'
    ],
    previewUrl: 'https://mailchimp.com',
    isPopular: false,
    company: 'Mailchimp',
    industry: 'Marketing',
    colors: ['#FFE01B', '#000000', '#241C15'],
    features: ['Email Campaigns', 'Automation', 'Analytics', 'Landing Pages']
  }
]);

// Computed properties
const filteredTemplates = computed(() => {
  let filtered = templates.value;

  // Filter by active category from horizontal nav
  if (activeCategory.value !== 'all') {
    if (activeCategory.value === 'web' || activeCategory.value === 'mobile') {
      filtered = filtered.filter(template => template.category === activeCategory.value);
    } else {
      // For other categories, filter by tags or industry
      filtered = filtered.filter(template =>
        template.tags.some(tag => tag.toLowerCase().includes(activeCategory.value)) ||
        template.industry.toLowerCase().includes(activeCategory.value)
      );
    }
  } else {
    // Filter by platform (iOS/Web) if no specific category
    filtered = filtered.filter(template => template.category === platformFilter.value);
  }

  // Filter by category (advanced filter)
  if (categoryFilter.value) {
    filtered = filtered.filter(template => template.category === categoryFilter.value);
  }

  // Filter by industry
  if (industryFilter.value) {
    filtered = filtered.filter(template => template.industry === industryFilter.value);
  }

  // Filter by tags
  if (tagsFilter.value.length > 0) {
    filtered = filtered.filter(template =>
      tagsFilter.value.some(tag => template.tags.includes(tag))
    );
  }

  // Sort templates
  switch (sortFilter.value) {
    case 'popular':
      filtered = filtered.filter(template => template.isPopular);
      break;
    case 'rated':
      // For now, just sort by popular as we don't have ratings yet
      filtered = filtered.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
      break;
    case 'latest':
    default:
      // Keep original order for latest
      break;
  }

  return filtered;
});

// Methods
const openTemplateDetail = (template: Template) => {
  selectedTemplate.value = template;
  showDetailDialog.value = true;
};

const closeTemplateDetail = () => {
  showDetailDialog.value = false;
  selectedTemplate.value = null;
};

const openPreview = (template: Template) => {
  if (template.previewUrl) {
    window.open(template.previewUrl, '_blank');
  }
};

const clearAllFilters = () => {
  categoryFilter.value = null;
  industryFilter.value = null;
  tagsFilter.value = [];
  showAdvancedFilters.value = false;
};

// Scroll detection for header search visibility
const heroSectionRef = ref<HTMLElement | null>(null);

const handleScroll = () => {
  if (!heroSectionRef.value) return;

  const heroSection = heroSectionRef.value;
  const heroBottom = heroSection.offsetTop + heroSection.offsetHeight;
  const scrollPosition = window.scrollY;

  // Show search bar once we've scrolled past the hero section
  const shouldShow = scrollPosition > heroBottom - 100;

  // Debug logging (remove in production)
  console.log('Scroll Debug:', {
    heroBottom,
    scrollPosition,
    shouldShow,
    threshold: heroBottom - 100
  });

  // Update global state
  if (typeof window !== 'undefined' && (window as any).setHeaderSearchVisibility) {
    (window as any).setHeaderSearchVisibility(shouldShow);
  }
};

onMounted(() => {
  // Get reference to hero section
  heroSectionRef.value = document.querySelector('.minimal-header') as HTMLElement;

  // Add scroll listener
  window.addEventListener('scroll', handleScroll, { passive: true });

  // Initial check
  nextTick(() => {
    handleScroll();
  });

  // Initial state - hide search when page loads
  if (typeof window !== 'undefined' && (window as any).setHeaderSearchVisibility) {
    (window as any).setHeaderSearchVisibility(false);
  }
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);

  // Reset search visibility when leaving page
  if (typeof window !== 'undefined' && (window as any).setHeaderSearchVisibility) {
    (window as any).setHeaderSearchVisibility(false);
  }
});
</script>

<style lang="scss" scoped>
// Minimalistic Templates Page Styles

.templates-page {
  min-height: 100vh;
  background: #fafafa;
  margin: 0;
  padding: 0;

  .body--dark & {
    background: #1a1a1a;
  }
}

// Minimal Header
.minimal-header {
  background: linear-gradient(135deg, #fafbfc 0%, #ffffff 100%);
  padding: 24px 40px 40px;
  text-align: center;
  position: relative;
  overflow: hidden;
  margin: 0;

  .body--dark & {
    background: linear-gradient(135deg, #1a1a1a 0%, #1e1e1e 100%);
  }

  // Subtle background pattern
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: radial-gradient(circle at 25% 25%, rgba(99, 102, 241, 0.03) 0%, transparent 40%),
                      radial-gradient(circle at 75% 75%, rgba(236, 72, 153, 0.03) 0%, transparent 40%);
    pointer-events: none;
  }

  @media (max-width: 768px) {
    padding: 20px 20px 32px;
  }
}

.header-content {
  max-width: 800px;
  margin: 0 auto;
}

.page-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif;
  font-size: clamp(3.25rem, 6vw, 4.5rem);
  font-weight: 650;
  line-height: 1.1;
  color: #1d1d1f;
  margin: 0 0 1.75rem 0;
  letter-spacing: -0.035em;
  position: relative;
  z-index: 1;
  text-rendering: optimizeLegibility;
  -webkit-font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
  font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  .body--dark & {
    color: #f5f5f7;
  }

  .title-accent {
    font-style: italic;
    color: #424245;
    font-weight: 500;

    .body--dark & {
      color: #a1a1a6;
    }
  }

  .title-secondary {
    font-size: 0.75em;
    font-weight: 400;
    color: #6e6e73;
    font-style: normal;

    .body--dark & {
      color: #8e8e93;
    }
  }

  @media (max-width: 768px) {
    font-size: clamp(2.5rem, 8vw, 3.25rem);
    letter-spacing: -0.025em;
    line-height: 1.15;
    margin: 0 0 1.5rem 0;
  }
}

.page-description {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  font-size: 1.25rem;
  color: #6e6e73;
  margin-bottom: 2.5rem;
  line-height: 1.45;
  font-weight: 420;
  max-width: 680px;
  margin-left: auto;
  margin-right: auto;
  position: relative;
  z-index: 1;
  letter-spacing: -0.008em;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  .body--dark & {
    color: #a1a1a6;
  }

  @media (max-width: 768px) {
    font-size: 1.125rem;
    line-height: 1.4;
    max-width: 520px;
    margin-bottom: 2rem;
  }
}

.nav-pills {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;

  .nav-pill {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: blur(30px) saturate(180%);
    -webkit-backdrop-filter: blur(30px) saturate(180%);
    color: #1d1d1f;
    padding: 14px 24px;
    border-radius: 50px;
    font-weight: 600;
    font-size: 16px;
    border: 0.5px solid rgba(0, 0, 0, 0.05);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 8px 24px rgba(0, 0, 0, 0.06);
    transition: all 0.3s cubic-bezier(0.28, 0, 0.63, 1);
    letter-spacing: -0.015em;
    text-rendering: optimizeLegibility;

    .body--dark & {
      background: rgba(42, 42, 42, 0.8);
      color: #94a3b8;
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    }

    &:hover {
      background: rgba(248, 248, 248, 0.85);
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12), 0 12px 32px rgba(0, 0, 0, 0.08);
      border-color: rgba(0, 0, 0, 0.08);

      .body--dark & {
        background: rgba(60, 60, 67, 0.85);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4), 0 12px 32px rgba(0, 0, 0, 0.25);
        border-color: rgba(255, 255, 255, 0.15);
      }
    }

    &.active {
      background: #1d1d1f;
      color: #ffffff;
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25), 0 12px 32px rgba(0, 0, 0, 0.15);
      border-color: transparent;
      font-weight: 650;

      .body--dark & {
        background: #ffffff;
        color: #1d1d1f;
        box-shadow: 0 2px 8px rgba(255, 255, 255, 0.4), 0 12px 32px rgba(255, 255, 255, 0.2);
      }
    }
  }
}

.search-section {
  margin-bottom: 2.5rem;
  position: relative;
  z-index: 1;
}

.elegant-search-container {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(40px) saturate(220%) brightness(1.05);
  -webkit-backdrop-filter: blur(40px) saturate(220%) brightness(1.05);
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 36px;
  padding: 24px 32px;
  max-width: 620px;
  margin: 0 auto;
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  position: relative;
  overflow: hidden;
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.04),
    0 24px 96px rgba(0, 0, 0, 0.02),
    0 4px 16px rgba(0, 0, 0, 0.08),
    inset 0 3px 0 rgba(255, 255, 255, 0.95),
    inset 0 -3px 0 rgba(0, 0, 0, 0.02),
    inset 0 0 0 1px rgba(255, 255, 255, 0.3);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg,
      rgba(255, 255, 255, 0.3) 0%,
      rgba(255, 255, 255, 0.1) 50%,
      rgba(255, 255, 255, 0.2) 100%);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.4s ease;
  }

  &::after {
    content: '';
    position: absolute;
    top: -2px;
    left: -2px;
    right: -2px;
    bottom: -2px;
    background: linear-gradient(135deg,
      rgba(0, 122, 255, 0.1) 0%,
      rgba(88, 86, 214, 0.08) 50%,
      rgba(255, 45, 85, 0.06) 100%);
    border-radius: 30px;
    opacity: 0;
    z-index: -1;
    transition: opacity 0.4s ease;
  }

  &:hover {
    border-color: rgba(0, 0, 0, 0.08);
    box-shadow:
      0 4px 16px rgba(0, 0, 0, 0.06),
      0 20px 64px rgba(0, 0, 0, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
    transform: translateY(-2px) scale(1.02);

    &::before {
      opacity: 1;
    }
  }

  &:focus-within {
    border-color: rgba(0, 122, 255, 0.2);
    box-shadow:
      0 0 0 4px rgba(0, 122, 255, 0.06),
      0 8px 32px rgba(0, 0, 0, 0.08),
      0 32px 80px rgba(0, 122, 255, 0.04),
      inset 0 1px 0 rgba(255, 255, 255, 1);
    transform: translateY(-2px) scale(1.02);

    &::before {
      opacity: 1;
    }

    &::after {
      opacity: 1;
    }
  }

  .body--dark & {
    background: rgba(24, 24, 26, 0.95);
    border: 1px solid rgba(255, 255, 255, 0.06);
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.2),
      0 12px 48px rgba(0, 0, 0, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);

    &::before {
      background: linear-gradient(135deg,
        rgba(255, 255, 255, 0.08) 0%,
        rgba(255, 255, 255, 0.02) 50%,
        rgba(255, 255, 255, 0.06) 100%);
    }

    &::after {
      background: linear-gradient(135deg,
        rgba(9, 132, 255, 0.12) 0%,
        rgba(120, 119, 232, 0.1) 50%,
        rgba(255, 69, 58, 0.08) 100%);
    }

    &:hover {
      border-color: rgba(255, 255, 255, 0.12);
      box-shadow:
        0 4px 16px rgba(0, 0, 0, 0.3),
        0 20px 64px rgba(0, 0, 0, 0.15),
        inset 0 1px 0 rgba(255, 255, 255, 0.12);
    }

    &:focus-within {
      border-color: rgba(9, 132, 255, 0.3);
      box-shadow:
        0 0 0 4px rgba(9, 132, 255, 0.08),
        0 8px 32px rgba(0, 0, 0, 0.3),
        0 32px 80px rgba(9, 132, 255, 0.06),
        inset 0 1px 0 rgba(255, 255, 255, 0.15);
    }
  }

  .search-icon {
    color: #a1a1a6;
    margin-right: 16px;
    font-size: 20px;
    transition: all 0.3s ease;

    .body--dark & {
      color: #8e8e93;
    }
  }

  &:focus-within .search-icon {
    color: #007aff;
    transform: scale(1.1);

    .body--dark & {
      color: #0984ff;
    }
  }

  .elegant-search-input {
    flex: 1;

    .q-field__control {
      min-height: auto;
      padding: 0;
    }

    .q-field__native {
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
      font-size: 18px;
      color: #1d1d1f;
      font-weight: 450;
      letter-spacing: -0.011em;
      padding: 0;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      line-height: 1.4;

      .body--dark & {
        color: #f5f5f7;
      }

      &::placeholder {
        color: #a1a1a6;
        font-weight: 400;
        transition: color 0.3s ease;

        .body--dark & {
          color: #8e8e93;
        }
      }
    }
  }

  &:focus-within .elegant-search-input .q-field__native::placeholder {
    color: #c7c7cc;

    .body--dark & {
      color: #a1a1a6;
    }
  }
}


// Filter Categories (Non-sticky)
.filter-categories {
  background: #fafafa;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  padding: 0 40px;
  overflow-x: auto;

  .body--dark & {
    background: #1a1a1a;
    border-color: rgba(255, 255, 255, 0.05);
  }

  @media (max-width: 768px) {
    padding: 0 20px;
  }
}

.categories-scroll {
  display: flex;
  gap: 8px;
  padding: 20px 0;
  min-width: max-content;

  .category-btn {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Text', system-ui, sans-serif;
    color: #424245; /* More sophisticated iOS-style gray */
    font-weight: 500; /* Refined font weight */
    font-size: 15px;
    padding: 12px 20px;
    border-radius: 50px;
    transition: all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    white-space: nowrap;
    position: relative;
    letter-spacing: -0.011em; /* Tighter letter spacing for elegance */
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;

    .body--dark & {
      color: #8e8e93; /* iOS-style secondary label color */
    }

    &:hover {
      color: #1d1d1f; /* Stronger contrast on hover */
      background: rgba(0, 0, 0, 0.05); /* Slightly more prominent hover */
      transform: translateY(-0.5px); /* Subtle lift effect */

      .body--dark & {
        color: #f5f5f7;
        background: rgba(255, 255, 255, 0.10);
      }
    }

    &.active {
      color: #1d1d1f; /* iOS-style label color */
      font-weight: 590; /* Sophisticated active weight */
      background: rgba(0, 0, 0, 0.04); /* Subtle active background */

      .body--dark & {
        color: #f5f5f7;
        background: rgba(255, 255, 255, 0.08);
      }

      &:after {
        content: '';
        position: absolute;
        bottom: -20px;
        left: 50%;
        transform: translateX(-50%);
        width: 20px;
        height: 2px;
        background: #007aff; /* iOS-style blue */
        border-radius: 1px;
        opacity: 1;
        transition: all 0.25s ease;
      }
    }

    &.filters-btn {
      margin-left: auto;

      &.active {
        color: #007aff;
        font-weight: 600;

        .body--dark & {
          color: #0984ff;
        }
      }
    }
  }
}

// Advanced Filters Panel
.advanced-filters-panel {
  background: #f8f9fa;
  border-bottom: 1px solid #e5e5e5;

  .body--dark & {
    background: #141414;
    border-color: #333;
  }
}

.filters-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 40px;

  @media (max-width: 768px) {
    padding: 20px;
  }
}

.filter-row {
  display: flex;
  gap: 24px;
  align-items: end;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 200px;

  @media (max-width: 768px) {
    min-width: auto;
  }
}

.filter-label {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  font-size: 13px;
  font-weight: 600;
  color: #1d1d1f;
  letter-spacing: -0.008em;
  text-transform: uppercase;
  margin-bottom: 8px;

  .body--dark & {
    color: #f5f5f7;
  }
}

.filter-select {
  .q-field__control {
    border-radius: 8px;
    background: white;

    .body--dark & {
      background: #1e1e1e;
    }
  }
}

.clear-filters-btn {
  padding: 8px 20px;
  border-radius: 8px;
}

// Hero Section
.hero-section {
  position: relative;
  min-height: 80vh;
  display: flex;
  align-items: center;
  overflow: hidden;
  padding: 0 2rem;
}

.hero-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;

  .gradient-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.6;
    animation: float 6s ease-in-out infinite;

    &.orb-1 {
      width: 300px;
      height: 300px;
      background: linear-gradient(45deg, #667eea, #764ba2);
      top: 10%;
      right: 10%;
      animation-delay: 0s;
    }

    &.orb-2 {
      width: 400px;
      height: 400px;
      background: linear-gradient(45deg, #f093fb, #f5576c);
      bottom: 20%;
      left: -10%;
      animation-delay: 2s;
    }

    &.orb-3 {
      width: 250px;
      height: 250px;
      background: linear-gradient(45deg, #4facfe, #00f2fe);
      top: 50%;
      left: 50%;
      animation-delay: 4s;
    }
  }

  .floating-grid {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image:
      linear-gradient(rgba(99, 102, 241, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(99, 102, 241, 0.1) 1px, transparent 1px);
    background-size: 60px 60px;
    animation: gridMove 20s linear infinite;

    .body--dark & {
      background-image:
        linear-gradient(rgba(139, 92, 246, 0.2) 1px, transparent 1px),
        linear-gradient(90deg, rgba(139, 92, 246, 0.2) 1px, transparent 1px);
    }
  }
}

.hero-content {
  position: relative;
  z-index: 2;
  max-width: 1200px;
  margin: 0 auto;
  text-align: center;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(99, 102, 241, 0.2);
  padding: 12px 24px;
  border-radius: 50px;
  font-size: 14px;
  font-weight: 600;
  color: #4f46e5;
  margin-bottom: 2rem;
  box-shadow: 0 8px 32px rgba(99, 102, 241, 0.1);

  .body--dark & {
    background: rgba(15, 23, 42, 0.9);
    color: #a78bfa;
    border-color: rgba(167, 139, 250, 0.2);
  }
}

.hero-title {
  font-size: clamp(2.5rem, 5vw, 4.5rem);
  font-weight: 800;
  line-height: 1.1;
  margin: 0 0 2rem 0;
  color: #1e293b;

  .body--dark & {
    color: #f1f5f9;
  }

  .gradient-text {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-size: 200% 200%;
    animation: gradientShift 3s ease-in-out infinite;
  }
}

.hero-description {
  font-size: 1.25rem;
  line-height: 1.6;
  color: #64748b;
  margin-bottom: 3rem;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;

  .body--dark & {
    color: #94a3b8;
  }
}

.hero-stats {
  display: flex;
  justify-content: center;
  gap: 2rem;
  margin-bottom: 3rem;
  flex-wrap: wrap;

  .stat-card {
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(99, 102, 241, 0.1);
    border-radius: 20px;
    padding: 1.5rem 2rem;
    text-align: center;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;

    .body--dark & {
      background: rgba(15, 23, 42, 0.9);
      border-color: rgba(167, 139, 250, 0.1);
    }

    &:hover {
      transform: translateY(-5px);
      box-shadow: 0 20px 40px rgba(99, 102, 241, 0.2);
    }

    .stat-number {
      font-size: 2rem;
      font-weight: 800;
      color: #4f46e5;
      line-height: 1;

      .body--dark & {
        color: #a78bfa;
      }
    }

    .stat-label {
      font-size: 0.875rem;
      color: #64748b;
      margin-top: 0.5rem;
      font-weight: 500;

      .body--dark & {
        color: #94a3b8;
      }
    }
  }
}

.featured-preview {
  margin-top: 4rem;

  .preview-cards {
    display: flex;
    gap: 1.5rem;
    justify-content: center;
    flex-wrap: wrap;

    .preview-card {
      position: relative;
      width: 280px;
      height: 200px;
      border-radius: 20px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(20px);
      border: 1px solid rgba(99, 102, 241, 0.1);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      transition: all 0.4s ease;
      cursor: pointer;

      .body--dark & {
        background: rgba(15, 23, 42, 0.9);
        border-color: rgba(167, 139, 250, 0.1);
      }

      &:hover {
        transform: translateY(-10px) scale(1.02);
        box-shadow: 0 25px 50px rgba(99, 102, 241, 0.3);

        .card-glow {
          opacity: 1;
        }
      }

      .card-glow {
        position: absolute;
        top: -2px;
        left: -2px;
        right: -2px;
        bottom: -2px;
        background: linear-gradient(45deg, #667eea, #764ba2, #f093fb);
        border-radius: 22px;
        z-index: -1;
        opacity: 0;
        transition: opacity 0.4s ease;
      }

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.4s ease;
      }

      .card-overlay {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: linear-gradient(transparent, rgba(0, 0, 0, 0.8));
        padding: 1.5rem;
        color: white;

        h4 {
          margin: 0 0 0.25rem 0;
          font-size: 1.1rem;
          font-weight: 700;
        }

        p {
          margin: 0;
          font-size: 0.875rem;
          opacity: 0.9;
        }
      }
    }
  }
}

// Filter Section
.filter-section {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(20px);
  border-top: 1px solid rgba(99, 102, 241, 0.1);
  border-bottom: 1px solid rgba(99, 102, 241, 0.1);
  padding: 2rem 0;
  margin: 2rem 0;

  .body--dark & {
    background: rgba(15, 23, 42, 0.8);
    border-color: rgba(167, 139, 250, 0.1);
  }
}

.filter-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}

.control-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  align-items: end;
  justify-content: center;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
    gap: 1.5rem;
  }
}

.control-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  &.search-group {
    flex: 1;
    max-width: 400px;
    min-width: 300px;

    @media (max-width: 768px) {
      max-width: none;
      min-width: auto;
    }
  }

  .control-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: #4f46e5;
    margin-bottom: 0.5rem;

    .body--dark & {
      color: #a78bfa;
    }
  }
}

.futuristic-toggle {
  :deep(.q-btn-toggle) {
    background: rgba(99, 102, 241, 0.1);
    border-radius: 12px;
    padding: 4px;
    border: 1px solid rgba(99, 102, 241, 0.2);

    .body--dark & {
      background: rgba(167, 139, 250, 0.1);
      border-color: rgba(167, 139, 250, 0.2);
    }
  }

  :deep(.q-btn) {
    border-radius: 8px;
    font-weight: 600;
    transition: all 0.3s ease;
    color: #64748b;

    .body--dark & {
      color: #94a3b8;
    }

    &.q-btn--active {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
      transform: translateY(-1px);
    }
  }
}

.sort-selector {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;

  .sort-pill {
    background: rgba(99, 102, 241, 0.1);
    color: #64748b;
    border: 1px solid rgba(99, 102, 241, 0.2);
    border-radius: 20px;
    padding: 8px 16px;
    font-weight: 600;
    font-size: 0.875rem;
    transition: all 0.3s ease;

    .body--dark & {
      background: rgba(167, 139, 250, 0.1);
      border-color: rgba(167, 139, 250, 0.2);
      color: #94a3b8;
    }

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2);
    }

    &.active {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      border-color: transparent;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
    }
  }
}

.futuristic-search {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(99, 102, 241, 0.2);
  border-radius: 50px;
  padding: 4px 4px 4px 20px;
  transition: all 0.3s ease;

  .body--dark & {
    background: rgba(15, 23, 42, 0.9);
    border-color: rgba(167, 139, 250, 0.2);
  }

  &:hover, &:focus-within {
    border-color: rgba(99, 102, 241, 0.4);
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
  }

  .search-input {
    .q-field__control {
      min-height: 44px;
    }

    .q-field__native {
      font-size: 1rem;
      color: #1e293b;

      .body--dark & {
        color: #f1f5f9;
      }

      &::placeholder {
        color: #94a3b8;
      }
    }
  }

  .search-icon {
    color: #6366f1;

    .body--dark & {
      color: #a78bfa;
    }
  }
}

.filter-toggle {
  background: rgba(99, 102, 241, 0.1);
  color: #64748b;
  border: 1px solid rgba(99, 102, 241, 0.2);
  border-radius: 12px;
  padding: 12px 20px;
  font-weight: 600;
  transition: all 0.3s ease;

  .body--dark & {
    background: rgba(167, 139, 250, 0.1);
    border-color: rgba(167, 139, 250, 0.2);
    color: #94a3b8;
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2);
  }

  &.active {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    border-color: transparent;
    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
  }
}

// Animations
@keyframes float {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  33% { transform: translateY(-20px) rotate(120deg); }
  66% { transform: translateY(10px) rotate(240deg); }
}

@keyframes gridMove {
  0% { transform: translate(0, 0); }
  100% { transform: translate(60px, 60px); }
}

@keyframes gradientShift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-up {
  animation: fadeUp 0.8s ease-out forwards;
  opacity: 0;
}

.sort-pills {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;

  .sort-pill {
    transition: all 0.2s ease;
    font-weight: 500;

    &:hover {
      transform: translateY(-1px);
    }
  }
}

.modern-search {
  .q-field__control {
    background: rgba(0, 0, 0, 0.04);
    border: 1px solid rgba(0, 0, 0, 0.08);
    border-radius: 24px;

    .body--dark & {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }

    &:hover {
      border-color: rgba(0, 0, 0, 0.12);

      .body--dark & {
        border-color: rgba(255, 255, 255, 0.16);
      }
    }

    &.q-field--focused {
      border-color: var(--q-primary);
      box-shadow: 0 0 0 2px rgba(98, 0, 238, 0.1);
    }
  }
}

.filter-btn-modern {
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-1px);
  }
}

.advanced-filters-modern {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 16px;

  .body--dark & {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .modern-select {
    .q-field__control {
      background: white;
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 12px;

      .body--dark & {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.12);
      }

      &:hover {
        border-color: rgba(0, 0, 0, 0.12);

        .body--dark & {
          border-color: rgba(255, 255, 255, 0.16);
        }
      }

      &.q-field--focused {
        border-color: var(--q-primary);
        box-shadow: 0 0 0 2px rgba(98, 0, 238, 0.1);
      }
    }
  }

  .clear-btn-modern {
    transition: all 0.2s ease;

    &:hover:not(.disabled) {
      transform: translateY(-1px);
      background: rgba(0, 0, 0, 0.08);

      .body--dark & {
        background: rgba(255, 255, 255, 0.12);
      }
    }
  }
}

.template-card {
  transition: all 0.3s ease;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(0, 0, 0, 0.08);

  .body--dark & {
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
    border-color: rgba(0, 0, 0, 0.12);

    .body--dark & {
      border-color: rgba(255, 255, 255, 0.12);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
    }
  }
}

.q-table--grid .q-table__grid-content {
  flex-direction: row;
  flex-wrap: wrap;
}

.platform-switcher {
  background: rgba(0, 0, 0, 0.04);
  padding: 8px 16px;
  border-radius: 20px;
  border: 1px solid rgba(0, 0, 0, 0.12);

  span {
    font-weight: 500;
    transition: color 0.2s ease;
    min-width: 28px;
    text-align: center;

    &:first-child {
      color: #666;
    }

    &:last-child {
      color: #666;
    }
  }

  .q-toggle {
    .q-toggle__track {
      opacity: 0.8;
    }
  }
}

.platform-toggle {
  border-radius: 8px;
  overflow: hidden;

  :deep(.q-btn) {
    border-radius: 0;
    min-width: 80px;

    &:first-child {
      border-radius: 8px 0 0 8px;
    }

    &:last-child {
      border-radius: 0 8px 8px 0;
    }
  }
}

.sort-tabs {
  :deep(.q-tab) {
    min-width: auto;
    padding: 8px 16px;
  }
}

.search-input {
  :deep(.q-field__control) {
    border-radius: 8px;
  }
}

.advanced-filters {
  border: 1px solid #e0e0e0;

  :deep(.q-field__control) {
    border-radius: 6px;
  }
}

// Templates Container
.templates-container {
  width: 100%;
  padding: 0;
}

// 3-Column Grid Layout
.templates-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 32px;
  padding: 40px;
  max-width: 1600px;
  margin: 0 auto;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px;
    padding: 32px 24px;
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 24px 20px;
  }
}

.template-card-wrapper {
  width: 100%;
}

// Elegant Template Cards (Image Only)
.elegant-template-card {
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  position: relative;

  &:hover {
    transform: translateY(-4px) scale(1.02);

    .card-hover-overlay {
      opacity: 1;
      visibility: visible;
    }

    .card-image-container img {
      transform: scale(1.1);
    }
  }
}

// Card Image Container
.card-image-container {
  position: relative;
  aspect-ratio: 4/3;
  overflow: hidden;
  background: #f8f9fa;
  border-radius: 12px;

  .body--dark & {
    background: #2a2a2a;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  }
}

// Minimalistic Hover Overlay
.card-hover-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s ease;
  border-radius: 12px;
  overflow: hidden;
}

.overlay-gradient {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0) 0%,
    rgba(0, 0, 0, 0.2) 60%,
    rgba(0, 0, 0, 0.8) 100%
  );
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 20px;
}

.popular-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 20px;
  z-index: 2;
}

// Bottom Content
.overlay-content {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  width: 100%;
}

.overlay-info {
  flex: 1;
}

.overlay-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
  line-height: 1.2;
  color: white;
  letter-spacing: -0.015em;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

// Action Buttons
.overlay-actions {
  display: flex;
  gap: 8px;
  align-items: center;

  .action-btn {
    width: 40px;
    height: 40px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
    transition: all 0.2s ease;

    &:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }
  }
}

// Pagination Section
.pagination-section {
  padding: 40px 0;
  display: flex;
  justify-content: center;
}

// View Controls
.view-controls {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 100;

  .q-btn-group {
    background: white;
    border-radius: 12px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    overflow: hidden;

    .body--dark & {
      background: #1e1e1e;
    }

    .q-btn {
      padding: 12px 16px;

      &:hover {
        background: rgba(0, 0, 0, 0.04);

        .body--dark & {
          background: rgba(255, 255, 255, 0.08);
        }
      }
    }
  }

  @media (max-width: 768px) {
    bottom: 16px;
    right: 16px;
  }
}

// Section Header - Tiptap Suite inspired
.section-header {
  background: #f8f9fa;
  padding: 60px 0 40px;

  .body--dark & {
    background: #0a0a0a;
  }

  @media (max-width: 768px) {
    padding: 40px 0 30px;
  }
}

.section-content {
  max-width: 1200px;
  margin: 0 auto;
  text-align: center;
  padding: 0 40px;

  @media (max-width: 768px) {
    padding: 0 20px;
  }
}

.section-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Display', system-ui, sans-serif;
  font-size: clamp(2rem, 4vw, 2.75rem); /* Like Tiptap's "Explore our features" */
  font-weight: 650; /* Sophisticated iOS-style weight */
  line-height: 1.1;
  color: #1d1d1f;
  margin: 0 0 1rem 0;
  letter-spacing: -0.035em;
  text-rendering: optimizeLegibility;
  -webkit-font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
  font-feature-settings: "kern" 1, "liga" 1, "calt" 1;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  .body--dark & {
    color: #f5f5f7;
  }

  @media (max-width: 768px) {
    font-size: clamp(1.75rem, 6vw, 2.25rem);
    letter-spacing: -0.025em;
  }
}

.section-subtitle {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Text', system-ui, sans-serif;
  font-size: 1.125rem;
  color: #6e6e73; /* iOS-style secondary text */
  margin: 0 0 2rem 0;
  line-height: 1.4;
  font-weight: 420;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
  letter-spacing: -0.008em;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  .body--dark & {
    color: #a1a1a6;
  }

  @media (max-width: 768px) {
    font-size: 1rem;
    max-width: 100%;
  }
}

// Enhanced Search Input Styling
.main-search {
  .q-field__control {
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid rgba(0, 0, 0, 0.08);
    border-radius: 24px;
    backdrop-filter: blur(20px);
    transition: all 0.25s ease;

    .body--dark & {
      background: rgba(28, 28, 30, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }

    &:hover {
      border-color: rgba(0, 0, 0, 0.12);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);

      .body--dark & {
        border-color: rgba(255, 255, 255, 0.16);
        box-shadow: 0 4px 16px rgba(255, 255, 255, 0.04);
      }
    }

    &.q-field--focused {
      border-color: #007aff;
      box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
    }
  }

  .q-field__native {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Text', system-ui, sans-serif;
    font-size: 16px;
    font-weight: 400;
    color: #1d1d1f;
    letter-spacing: -0.008em;

    .body--dark & {
      color: #f5f5f7;
    }

    &::placeholder {
      color: #8e8e93; /* iOS-style placeholder color */
      font-weight: 400;
    }
  }
}

// Intersection observer animations for template cards
.template-card-intersection {
  &.q-intersection--invisible {
    opacity: 0;
    transform: scale(0.95) translateY(20px);
  }

  &.q-intersection--visible {
    opacity: 1;
    transform: scale(1) translateY(0);
    transition: all 0.6s ease-out;
  }
}
</style>