<template>
  <q-card class="template-detail-dialog full-height" :class="$q.dark.isActive ? 'bg-dark text-white' : 'bg-white text-dark'">
    <!-- Header Section -->
    <q-card-section class="template-header q-pa-xl" :class="$q.dark.isActive ? 'bg-gradient-dark' : 'bg-gradient-light'">
      <div class="row items-start justify-between">
        <div class="col">
          <!-- App Icon and Title -->
          <div class="row items-center q-mb-md">
            <q-avatar size="80px" class="q-mr-lg template-icon">
              <img :src="template?.image" :alt="template?.name" />
            </q-avatar>
            <div>
              <h1 class="text-h3 q-mb-xs apple-title" :class="$q.dark.isActive ? 'text-white' : 'text-dark'">{{ template?.name }}</h1>
              <p class="text-h6 q-mb-xs apple-subtitle" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">{{ template?.description }}</p>
              <div class="row items-center q-gutter-sm">
                <q-badge
                  color="secondary"
                  text-color="black"
                  :label="template?.isPopular ? 'PRO' : 'FREE'"
                  class="text-weight-bold"
                />
                <span :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">{{ $t('templates.upgrade_access') }}</span>
              </div>
            </div>
          </div>

          <!-- Metadata Row -->
          <div class="row q-col-gutter-lg q-mt-md">
            <div class="col-auto">
              <div class="text-caption apple-label" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">{{ $t('templates.platform') }}</div>
              <div class="text-h6 apple-value" :class="$q.dark.isActive ? 'text-white' : 'text-dark'">{{ template?.category === 'mobile' ? 'iOS' : 'Web' }}</div>
            </div>
            <div class="col-auto">
              <div class="text-caption apple-label" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">{{ $t('templates.rating') }}</div>
              <div class="row items-center">
                <q-rating
                  v-model="rating"
                  max="5"
                  size="sm"
                  color="yellow"
                  readonly
                />
                <span class="text-h6 q-ml-xs" :class="$q.dark.isActive ? 'text-white' : 'text-dark'">{{ rating }} ({{ reviewCount }})</span>
              </div>
            </div>
            <div class="col-auto">
              <div class="text-caption apple-label" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">{{ $t('templates.category') }}</div>
              <div class="text-h6 apple-value" :class="$q.dark.isActive ? 'text-white' : 'text-dark'">{{ template?.industry }}</div>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="row q-col-gutter-md q-mt-lg">
            <div class="col-auto">
              <q-btn
                unelevated
                rounded
                :color="$q.dark.isActive ? 'white' : 'dark'"
                :text-color="$q.dark.isActive ? 'black' : 'white'"
                :label="$t('templates.save')"
                class="q-px-lg premium-btn apple-btn"
                @click="saveTemplate"
              />
            </div>
            <div class="col-auto">
              <q-btn
                outline
                rounded
                :color="$q.dark.isActive ? 'white' : 'dark'"
                :label="$t('templates.rate')"
                class="q-px-lg premium-btn apple-btn"
                @click="showRatingDialog"
              />
            </div>
            <div class="col-auto">
              <q-btn
                flat
                round
                :color="$q.dark.isActive ? 'white' : 'dark'"
                icon="more_horiz"
                @click="showMoreOptions"
              />
            </div>
          </div>
        </div>

        <!-- Close Button -->
        <div class="col-auto">
          <q-btn
            flat
            round
            icon="close"
            :color="$q.dark.isActive ? 'white' : 'dark'"
            size="lg"
            @click="$emit('close')"
          />
        </div>
      </div>
    </q-card-section>

    <!-- Navigation Tabs -->
    <q-card-section class="q-pa-none">
      <q-tabs
        v-model="activeTab"
        align="left"
        :class="$q.dark.isActive ? 'bg-dark text-white' : 'bg-grey-1 text-dark'"
        :indicator-color="$q.dark.isActive ? 'white' : 'dark'"
        :active-color="$q.dark.isActive ? 'white' : 'dark'"
        no-caps
      >
        <q-tab name="screens" :label="$t('templates.screens')" class="apple-tab" />
        <q-tab name="elements" :label="$t('templates.ui_elements')" class="apple-tab" />
        <q-tab name="flows" :label="$t('templates.flows')" class="apple-tab" />
      </q-tabs>
    </q-card-section>

    <!-- Content Tabs -->
    <q-card-section class="template-content full-height" :class="$q.dark.isActive ? 'bg-dark text-white' : 'bg-white text-dark'">
      <q-tab-panels v-model="activeTab" animated class="bg-transparent">
        <!-- Screens Tab -->
        <q-tab-panel name="screens" class="q-pa-none">
          <div class="screens-section">
            <!-- Filter Bar -->
            <div class="row items-center q-mb-lg q-pa-md">
              <div class="col-auto">
                <q-btn-dropdown
                  flat
                  :label="screenFilter"
                  icon="expand_more"
                  :color="$q.dark.isActive ? 'white' : 'dark'"
                  class="filter-dropdown"
                >
                  <q-list>
                    <q-item clickable v-close-popup @click="screenFilter = $t('templates.latest')">
                      <q-item-section>{{ $t('templates.latest') }}</q-item-section>
                    </q-item>
                    <q-item clickable v-close-popup @click="screenFilter = $t('templates.popular')">
                      <q-item-section>{{ $t('templates.popular') }}</q-item-section>
                    </q-item>
                  </q-list>
                </q-btn-dropdown>
              </div>
              <div class="col-auto">
                <q-btn-dropdown
                  flat
                  :label="$t('templates.screens')"
                  icon="expand_more"
                  :color="$q.dark.isActive ? 'white' : 'dark'"
                  class="filter-dropdown"
                >
                  <q-list>
                    <q-item clickable v-close-popup>
                      <q-item-section>All Screens</q-item-section>
                    </q-item>
                    <q-item clickable v-close-popup>
                      <q-item-section>Onboarding</q-item-section>
                    </q-item>
                    <q-item clickable v-close-popup>
                      <q-item-section>Home</q-item-section>
                    </q-item>
                  </q-list>
                </q-btn-dropdown>
              </div>
              <q-space />
              <div class="col-auto" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-7'">
                {{ $t('templates.showing') }} {{ mockScreens.length }} {{ $t('templates.screens_count') }}
              </div>
            </div>

            <!-- Screens Grid - 4 per row with hover actions -->
            <div class="preview-screens-grid q-pa-md" :class="template?.category === 'mobile' ? 'mobile-platform' : 'web-platform'">
              <q-intersection
                v-for="screen in mockScreens"
                :key="screen.id"
                transition="scale"
                :threshold="[0.2]"
                :root-margin="'-50px 0px -50px 0px'"
                once
                class="preview-screen-item"
                @mouseenter="hoveredScreen = screen.id"
                @mouseleave="hoveredScreen = null"
                @click="selectScreen(screen)"
              >
                <div class="screen-container">
                  <div class="screen-mockup" :class="template?.category === 'mobile' ? 'mobile-screen' : 'web-screen'">
                    <q-img
                      :src="screen.image"
                      :alt="screen.name"
                      class="screen-image cursor-pointer"
                      :style="template?.category === 'mobile' ? 'height: 500px; aspect-ratio: 9/16;' : 'height: 450px; aspect-ratio: 16/10;'"
                      fit="cover"
                      @click="openFullScreenImage(screen)"
                    >
                      <template v-slot:error>
                        <div class="absolute-full flex flex-center" :class="$q.dark.isActive ? 'bg-grey-8 text-grey-4' : 'bg-grey-3 text-grey-7'">
                          <div class="text-center">
                            <q-icon name="phone_iphone" size="4rem" class="q-mb-sm" />
                            <div>{{ screen.name }}</div>
                          </div>
                        </div>
                      </template>
                    </q-img>
                  </div>

                  <!-- Bottom Actions Bar -->
                  <div
                    v-show="hoveredScreen === screen.id"
                    class="screen-actions-bar absolute-bottom full-width"
                  >
                    <div class="actions-container row q-gutter-sm q-pa-md">
                      <q-btn
                        unelevated
                        rounded
                        color="white"
                        text-color="dark"
                        :label="$t('templates.save')"
                        class="col action-btn-text"
                        @click.stop="saveScreen(screen)"
                      />
                      <q-btn
                        unelevated
                        rounded
                        color="grey-7"
                        text-color="white"
                        :label="$t('templates.get_prompt')"
                        class="col action-btn-text"
                        @click.stop="getPrompt(screen)"
                      />
                    </div>
                  </div>
                </div>
                <div class="q-pa-sm text-center text-white text-body2">
                  {{ screen.name }}
                </div>
              </q-intersection>
            </div>
          </div>
        </q-tab-panel>

        <!-- UI Elements Tab -->
        <q-tab-panel name="elements" class="q-pa-none">
          <div class="elements-section row no-wrap">
            <!-- Left Sidebar for Categories -->
            <div class="elements-sidebar col-auto">
              <div class="q-pa-md">
                <!-- Search Bar -->
                <q-input
                  v-model="elementSearchQuery"
                  filled
                  placeholder="Search UI elements..."
                  dark
                  class="q-mb-md"
                >
                  <template v-slot:prepend>
                    <q-icon name="search" />
                  </template>
                </q-input>

                <!-- Categories List -->
                <div class="text-white text-body2 text-weight-medium q-mb-sm">Categories</div>
                <q-list dark class="categories-list">
                  <q-item
                    v-for="category in elementCategories"
                    :key="category.id"
                    clickable
                    :active="selectedElementCategory === category.id"
                    @click="selectedElementCategory = category.id"
                    class="category-item"
                  >
                    <q-item-section avatar>
                      <q-icon :name="category.icon" color="grey-4" size="sm" />
                    </q-item-section>
                    <q-item-section>
                      <q-item-label class="text-white text-body2">{{ category.name }}</q-item-label>
                    </q-item-section>
                    <q-item-section side>
                      <q-badge color="grey-7" :label="category.count" />
                    </q-item-section>
                  </q-item>
                </q-list>
              </div>
            </div>

            <!-- Right Content Area -->
            <div class="elements-content col">
              <!-- Filter Bar -->
              <div class="row items-center q-mb-lg q-pa-md">
                <div class="col-auto">
                  <q-btn-dropdown
                    flat
                    :label="elementFilter"
                    icon="expand_more"
                    color="white"
                    class="filter-dropdown"
                  >
                    <q-list>
                      <q-item clickable v-close-popup @click="elementFilter = $t('templates.latest')">
                        <q-item-section>{{ $t('templates.latest') }}</q-item-section>
                      </q-item>
                      <q-item clickable v-close-popup @click="elementFilter = $t('templates.popular')">
                        <q-item-section>{{ $t('templates.popular') }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-btn-dropdown>
                </div>
                <div class="col-auto">
                  <q-btn-dropdown
                    flat
                    :label="selectedCategoryName"
                    icon="expand_more"
                    color="white"
                    class="filter-dropdown"
                  >
                    <q-list>
                      <q-item
                        v-for="category in elementCategories"
                        :key="category.id"
                        clickable
                        v-close-popup
                        @click="selectedElementCategory = category.id"
                      >
                        <q-item-section>{{ category.name }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-btn-dropdown>
                </div>
                <q-space />
                <div class="col-auto text-grey-4">
                  {{ $t('templates.showing') }} {{ filteredElements.length }} {{ $t('templates.elements_count') }}
                </div>
              </div>

              <!-- Elements Grid - Responsive based on platform -->
              <div class="ui-elements-grid q-pa-md" :class="template?.category === 'mobile' ? 'mobile-platform' : 'web-platform'">
                <q-intersection
                  v-for="element in filteredElements"
                  :key="element.id"
                  transition="scale"
                  :threshold="[0.2]"
                  :root-margin="'-50px 0px -50px 0px'"
                  once
                  class="ui-element-item"
                  @mouseenter="hoveredScreen = element.id"
                  @mouseleave="hoveredScreen = null"
                  @click="selectElement(element)"
                >
                  <div class="element-container">
                    <q-img
                      :src="element.image"
                      :alt="element.name"
                      class="element-image cursor-pointer"
                      :style="template?.category === 'mobile' ? 'height: 500px; aspect-ratio: 9/16;' : 'height: 450px; aspect-ratio: 16/10;'"
                      fit="cover"
                      @click="openFullScreenImage(element)"
                    >
                      <template v-slot:error>
                        <div class="absolute-full flex flex-center bg-grey-8 text-grey-4">
                          <div class="text-center">
                            <q-icon :name="element.icon || 'widgets'" size="3rem" class="q-mb-sm" />
                            <div class="text-caption">{{ element.name }}</div>
                          </div>
                        </div>
                      </template>
                    </q-img>

                    <!-- Bottom Actions Bar -->
                    <div
                      v-show="hoveredScreen === element.id"
                      class="element-actions-bar absolute-bottom full-width"
                    >
                      <div class="actions-container row q-gutter-sm q-pa-md">
                        <q-btn
                          unelevated
                          rounded
                          color="white"
                          text-color="dark"
                          :label="$t('templates.save')"
                          class="col action-btn-text"
                          @click.stop="saveElement(element)"
                        />
                        <q-btn
                          unelevated
                          rounded
                          color="grey-7"
                          text-color="white"
                          :label="$t('templates.get_prompt')"
                          class="col action-btn-text"
                          @click.stop="getElementPrompt(element)"
                        />
                      </div>
                    </div>
                  </div>
                  <div class="q-pa-sm">
                    <div class="text-white text-body2 text-weight-medium">{{ element.name }}</div>
                    <div class="text-grey-4 text-caption">{{ element.category }}</div>
                  </div>
                </q-intersection>
              </div>
            </div>
          </div>
        </q-tab-panel>

        <!-- Flows Tab -->
        <q-tab-panel name="flows" class="q-pa-none">
          <div class="flows-section">
            <div class="row">
              <!-- Flow Tree Sidebar -->
              <div class="col-2 flow-sidebar bg-grey-9 q-pa-md">
                <div class="text-h6 text-white q-mb-md">{{ $t('templates.flow_tree') }}</div>

                <!-- Tree Controls -->
                <div class="q-mb-md">
                  <q-btn
                    v-if="selectedTreeNode"
                    size="sm"
                    color="red"
                    flat
                    @click="unselectNode"
                    :label="$t('templates.unselect_node')"
                    class="q-mb-sm full-width"
                  />
                </div>

                <!-- Interactive Tree -->
                <q-tree
                  :nodes="flowTreeNodes"
                  default-expand-all
                  :selected="selectedTreeNode"
                  node-key="key"
                  color="primary"
                  selected-color="primary"
                  class="flow-tree text-white"
                  @update:selected="onNodeSelected"
                >
                  <template v-slot:default-header="prop">
                    <div class="row items-center">
                      <q-icon
                        :name="prop.node.icon"
                        :color="prop.node.iconColor || 'white'"
                        size="sm"
                        class="q-mr-sm"
                      />
                      <div class="text-weight-medium">{{ prop.node.label }}</div>
                      <q-space />
                      <div v-if="prop.node.count" class="text-caption text-grey-4">
                        {{ prop.node.count }}
                      </div>
                    </div>
                  </template>
                </q-tree>
              </div>

              <!-- Flow Content with Scrollable Sections -->
              <div class="col-10 flow-content q-pa-md" ref="flowContentRef">
                <div class="row items-center q-mb-lg">
                  <div class="col">
                    <div class="text-h5 text-white">{{ selectedFlow?.name || 'Onboarding' }}</div>
                    <div class="text-grey-4">{{ selectedFlow?.screenCount || 22 }} {{ $t('templates.screens_count') }}</div>
                  </div>
                  <div class="col-auto">
                    <q-btn-dropdown
                      flat
                      :label="$t('templates.latest')"
                      icon="expand_more"
                      color="white"
                      class="filter-dropdown"
                    >
                      <q-list>
                        <q-item clickable v-close-popup>
                          <q-item-section>{{ $t('templates.latest') }}</q-item-section>
                        </q-item>
                        <q-item clickable v-close-popup>
                          <q-item-section>{{ $t('templates.flows') }}</q-item-section>
                        </q-item>
                      </q-list>
                    </q-btn-dropdown>
                  </div>
                  <div class="col-auto text-grey-4">
                    {{ $t('templates.showing') }} {{ selectedFlow?.screenCount || 25 }} {{ $t('templates.flows_count') }}
                  </div>
                </div>

                                                <!-- Onboarding Section -->
                <div
                  id="onboarding-section"
                  class="flow-section q-mb-xl"
                  ref="onboardingSectionRef"
                >
                  <div class="text-h6 text-white q-mb-md">{{ $t('templates.onboarding_flow') }}</div>
                  <div class="flow-screens-scroll-container">
                    <div class="flow-screens-horizontal">
                      <q-intersection
                        v-for="screen in mockFlows[0].screens"
                        :key="screen.id"
                        transition="scale"
                        :threshold="[0.2]"
                        :root-margin="'-50px 0px -50px 0px'"
                        once
                        class="flow-screen-item-large"
                        :class="template?.category === 'mobile' ? 'mobile-platform' : 'web-platform'"
                        @mouseenter="hoveredScreen = screen.id"
                        @mouseleave="hoveredScreen = null"
                      >
                        <div class="screen-container">
                          <q-img
                            :src="screen.image"
                            :alt="screen.name"
                            class="flow-screen-image cursor-pointer"
                            :style="template?.category === 'mobile' ? 'height: 390px; aspect-ratio: 9/16;' : 'height: 320px; aspect-ratio: 16/10;'"
                            fit="cover"
                            @click="openFullScreenImage(screen)"
                          >
                            <template v-slot:error>
                              <div class="absolute-full flex flex-center bg-grey-8 text-grey-4">
                                <div class="text-center">
                                  <q-icon name="phone_iphone" size="3rem" class="q-mb-sm" />
                                  <div class="text-caption">{{ screen.name }}</div>
                                </div>
                              </div>
                            </template>
                          </q-img>

                          <!-- Bottom Actions Bar -->
                          <div
                            v-show="hoveredScreen === screen.id"
                            class="screen-actions-bar absolute-bottom full-width"
                          >
                            <div class="actions-container row q-gutter-sm q-pa-md">
                              <q-btn
                                unelevated
                                rounded
                                color="white"
                                text-color="dark"
                                :label="$t('templates.save')"
                                class="col action-btn-text"
                                @click="saveScreen(screen)"
                              />
                              <q-btn
                                unelevated
                                rounded
                                color="grey-7"
                                text-color="white"
                                :label="$t('templates.get_prompt')"
                                class="col action-btn-text"
                                @click="getPrompt(screen)"
                              />
                            </div>
                          </div>
                        </div>
                        <div class="q-pa-sm text-center text-white text-body2">
                          {{ screen.name }}
                        </div>
                      </q-intersection>
                    </div>
                  </div>
                </div>

                                                <!-- Home Flow Section -->
                <div
                  id="home-section"
                  class="flow-section q-mb-xl"
                  ref="homeSectionRef"
                >
                  <div class="text-h6 text-white q-mb-md">{{ $t('templates.home_flow') }}</div>
                  <div class="flow-screens-scroll-container">
                    <div class="flow-screens-horizontal">
                      <q-intersection
                        v-for="screen in mockFlows[1].screens"
                        :key="screen.id"
                        transition="scale"
                        :threshold="[0.2]"
                        :root-margin="'-50px 0px -50px 0px'"
                        once
                        class="flow-screen-item-large"
                        :class="template?.category === 'mobile' ? 'mobile-platform' : 'web-platform'"
                        @mouseenter="hoveredScreen = screen.id"
                        @mouseleave="hoveredScreen = null"
                      >
                        <div class="screen-container">
                          <q-img
                            :src="screen.image"
                            :alt="screen.name"
                            class="flow-screen-image cursor-pointer"
                            :style="template?.category === 'mobile' ? 'height: 390px; aspect-ratio: 9/16;' : 'height: 320px; aspect-ratio: 16/10;'"
                            fit="cover"
                            @click="openFullScreenImage(screen)"
                          >
                            <template v-slot:error>
                              <div class="absolute-full flex flex-center bg-grey-8 text-grey-4">
                                <div class="text-center">
                                  <q-icon name="phone_iphone" size="3rem" class="q-mb-sm" />
                                  <div class="text-caption">{{ screen.name }}</div>
                                </div>
                              </div>
                            </template>
                          </q-img>

                          <!-- Bottom Actions Bar -->
                          <div
                            v-show="hoveredScreen === screen.id"
                            class="screen-actions-bar absolute-bottom full-width"
                          >
                            <div class="actions-container row q-gutter-sm q-pa-md">
                              <q-btn
                                unelevated
                                rounded
                                color="white"
                                text-color="dark"
                                :label="$t('templates.save')"
                                class="col action-btn-text"
                                @click="saveScreen(screen)"
                              />
                              <q-btn
                                unelevated
                                rounded
                                color="grey-7"
                                text-color="white"
                                :label="$t('templates.get_prompt')"
                                class="col action-btn-text"
                                @click="getPrompt(screen)"
                              />
                            </div>
                          </div>
                        </div>
                        <div class="q-pa-sm text-center text-white text-body2">
                          {{ screen.name }}
                        </div>
                      </q-intersection>
                    </div>
                  </div>
                </div>

                <!-- Account Flow Section -->
                <div
                  id="account-section"
                  class="flow-section q-mb-xl"
                  ref="accountSectionRef"
                >
                  <div class="text-h6 text-white q-mb-md">{{ $t('templates.account_flow') }}</div>
                  <div class="flow-screens-scroll-container">
                    <div class="flow-screens-horizontal">
                      <q-intersection
                        v-for="screen in mockFlows[2].screens"
                        :key="screen.id"
                        transition="scale"
                        :threshold="[0.2]"
                        :root-margin="'-50px 0px -50px 0px'"
                        once
                        class="flow-screen-item-large"
                        :class="template?.category === 'mobile' ? 'mobile-platform' : 'web-platform'"
                        @mouseenter="hoveredScreen = screen.id"
                        @mouseleave="hoveredScreen = null"
                      >
                        <div class="screen-container">
                          <q-img
                            :src="screen.image"
                            :alt="screen.name"
                            class="flow-screen-image cursor-pointer"
                            :style="template?.category === 'mobile' ? 'height: 390px; aspect-ratio: 9/16;' : 'height: 320px; aspect-ratio: 16/10;'"
                            fit="cover"
                            @click="openFullScreenImage(screen)"
                          >
                            <template v-slot:error>
                              <div class="absolute-full flex flex-center bg-grey-8 text-grey-4">
                                <div class="text-center">
                                  <q-icon name="phone_iphone" size="3rem" class="q-mb-sm" />
                                  <div class="text-caption">{{ screen.name }}</div>
                                </div>
                              </div>
                            </template>
                          </q-img>

                          <!-- Bottom Actions Bar -->
                          <div
                            v-show="hoveredScreen === screen.id"
                            class="screen-actions-bar absolute-bottom full-width"
                          >
                            <div class="actions-container row q-gutter-sm q-pa-md">
                              <q-btn
                                unelevated
                                rounded
                                color="white"
                                text-color="dark"
                                :label="$t('templates.save')"
                                class="col action-btn-text"
                                @click="saveScreen(screen)"
                              />
                              <q-btn
                                unelevated
                                rounded
                                color="grey-7"
                                text-color="white"
                                :label="$t('templates.get_prompt')"
                                class="col action-btn-text"
                                @click="getPrompt(screen)"
                              />
                            </div>
                          </div>
                        </div>
                        <div class="q-pa-sm text-center text-white text-body2">
                          {{ screen.name }}
                        </div>
                      </q-intersection>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </q-tab-panel>
      </q-tab-panels>
    </q-card-section>

    <!-- Full Screen Image Dialog -->
    <q-dialog
      v-model="showFullScreenImage"
      maximized
      transition-show="fade"
      transition-hide="fade"
      class="fullscreen-image-dialog"
    >
      <q-card class="bg-black text-white full-height full-width">
        <!-- Minimal Header with close button only -->
        <div class="absolute-top-right q-pa-md z-top">
          <q-btn
            flat
            round
            icon="close"
            color="white"
            size="lg"
            @click="closeFullScreenImage"
            class="close-btn-minimal"
          />
        </div>

        <!-- Full Screen Image with proper padding -->
        <q-card-section class="full-height flex flex-center q-pa-lg">
          <q-img
            v-if="fullScreenImageData"
            :src="fullScreenImageData.src"
            :alt="fullScreenImageData.alt"
            class="full-screen-image"
            fit="contain"
            style="max-height: calc(100vh - 160px); max-width: calc(100vw - 64px);"
          >
            <template v-slot:error>
              <div class="absolute-full flex flex-center text-white">
                <div class="text-center">
                  <q-icon name="image" size="4rem" class="q-mb-sm" />
                  <div>{{ fullScreenImageData.name }}</div>
                </div>
              </div>
            </template>
          </q-img>
        </q-card-section>

                 <!-- Compact Bottom Actions -->
         <div class="absolute-bottom-center q-pa-sm z-top">
           <div class="row q-gutter-sm">
             <q-btn
               unelevated
               rounded
               color="white"
               text-color="dark"
               :label="$t('templates.save')"
               size="sm"
               @click="saveFullScreenItem"
               class="compact-action-btn"
             />
             <q-btn
               unelevated
               rounded
               color="grey-7"
               text-color="white"
               :label="$t('templates.get_prompt')"
               size="sm"
               @click="getFullScreenPrompt"
               class="compact-action-btn"
             />
           </div>
         </div>
      </q-card>
    </q-dialog>

    <!-- Rating Dialog - Minimalist Modal (Outside main dialog) -->
    <q-dialog
      v-model="showRating"
      persistent
      transition-show="scale"
      transition-hide="scale"
    >
      <q-card class="rating-modal-minimal">
        <!-- Close Button -->
        <q-btn
          flat
          round
          icon="close"
          :color="$q.dark.isActive ? 'grey-4' : 'grey-6'"
          size="sm"
          class="absolute-top-right q-ma-md"
          @click="closeRatingDialog"
        />

        <!-- Content -->
        <q-card-section class="text-center q-pa-xl">
          <!-- Title -->
          <div class="text-h5 text-weight-medium q-mb-md" :class="$q.dark.isActive ? 'text-white' : 'text-grey-8'">
            Rate this template
          </div>

          <!-- Subtitle -->
          <div class="text-body2 q-mb-xl" :class="$q.dark.isActive ? 'text-grey-4' : 'text-grey-6'">
            Help others discover great templates
          </div>

          <!-- Rating Stars -->
          <div class="q-mb-xl">
            <q-rating
              v-model="userRating"
              size="3em"
              color="amber"
              icon="star_border"
              icon-selected="star"
              :max="5"
              class="rating-stars-minimal"
              @update:model-value="onRatingChange"
            />
          </div>

          <!-- Rating Text Feedback -->
          <div class="rating-feedback-minimal q-mb-xl">
            <transition name="fade" mode="out-in">
              <div v-if="userRating > 0" class="text-body1" :class="$q.dark.isActive ? 'text-grey-3' : 'text-grey-7'">
                {{ getRatingText(userRating) }}
              </div>
              <div v-else class="text-body2" :class="$q.dark.isActive ? 'text-grey-5' : 'text-grey-5'">
                Tap a star to rate
              </div>
            </transition>
          </div>

          <!-- Action Buttons -->
          <div class="row q-gutter-md justify-center">
            <q-btn
              flat
              label="Cancel"
              :color="$q.dark.isActive ? 'grey-4' : 'grey-6'"
              @click="closeRatingDialog"
              class="rating-btn-minimal"
            />
            <q-btn
              unelevated
              label="Submit"
              color="primary"
              @click="submitRating"
              :disable="userRating === 0"
              class="rating-btn-minimal"
              :loading="submittingRating"
            />
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-card>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';

interface Template {
  id: string;
  name: string;
  description: string;
  category: 'web' | 'mobile';
  tags: string[];
  image: string;
  previewUrl?: string;
  isPopular: boolean;
  company: string;
  industry: string;
  colors: string[];
  features: string[];
}

interface Screen {
  id: string;
  name: string;
  image: string;
}

interface Element {
  id: string;
  name: string;
  image: string;
  type: string;
  category: string;
  icon: string;
}

interface Flow {
  id: string;
  name: string;
  screenCount: number;
  screens: Screen[];
}

const { t } = useI18n({ useScope: 'global' });
const $q = useQuasar();

defineProps<{
  template: Template | null;
}>();

defineEmits<{
  (e: 'close'): void;
}>();

// Reactive data
const activeTab = ref('screens');
const screenFilter = ref(t('templates.latest'));
const elementFilter = ref(t('templates.latest'));
const elementSearchQuery = ref('');
const selectedElementCategory = ref('all');
const rating = ref(5);
const reviewCount = ref(1);
const selectedFlow = ref<Flow | null>(null);
const selectedTreeNode = ref<string | null>(null);
const hoveredScreen = ref<string | null>(null);
const showFullScreenImage = ref(false);
const fullScreenImageData = ref<{ src: string; alt: string; name: string } | null>(null);
const showRating = ref(false);
const userRating = ref(0);
const submittingRating = ref(false);

// Template refs for scrolling
const flowContentRef = ref<HTMLElement | null>(null);
const onboardingSectionRef = ref<HTMLElement | null>(null);
const homeSectionRef = ref<HTMLElement | null>(null);
const accountSectionRef = ref<HTMLElement | null>(null);

// Mock data for screens
const mockScreens = ref<Screen[]>([
  { id: '1', name: 'Welcome Screen', image: '/screenshots/arena-dark.png' },
  { id: '2', name: 'Login Screen', image: '/screenshots/arena-light.png' },
  { id: '3', name: 'Home Screen', image: '/screenshots/fewshot_prompt-dark.png' },
  { id: '4', name: 'Profile Screen', image: '/screenshots/fewshot_prompt-light.png' },
  { id: '5', name: 'Settings Screen', image: '/screenshots/arena-dark.png' },
  { id: '6', name: 'Notifications', image: '/screenshots/arena-light.png' },
]);

// Mock data for UI elements
const mockElements = ref<Element[]>([
  { id: '1', name: 'Primary Button', image: '/screenshots/arena-dark.png', type: 'button', category: 'Button', icon: 'smart_button' },
  { id: '2', name: 'Secondary Button', image: '/screenshots/arena-light.png', type: 'button', category: 'Button', icon: 'smart_button' },
  { id: '3', name: 'Input Field', image: '/screenshots/fewshot_prompt-dark.png', type: 'form', category: 'Form', icon: 'text_fields' },
  { id: '4', name: 'Text Area', image: '/screenshots/fewshot_prompt-light.png', type: 'form', category: 'Form', icon: 'text_fields' },
  { id: '5', name: 'Navigation Bar', image: '/screenshots/arena-dark.png', type: 'navigation', category: 'Navigation', icon: 'navigation' },
  { id: '6', name: 'Tab Bar', image: '/screenshots/arena-light.png', type: 'navigation', category: 'Navigation', icon: 'tab' },
  { id: '7', name: 'Card Component', image: '/screenshots/fewshot_prompt-dark.png', type: 'layout', category: 'Layout', icon: 'dashboard' },
  { id: '8', name: 'List Item', image: '/screenshots/fewshot_prompt-light.png', type: 'layout', category: 'Layout', icon: 'list' },
  { id: '9', name: 'Banner', image: '/screenshots/arena-dark.png', type: 'display', category: 'Display', icon: 'banner' },
  { id: '10', name: 'Carousel', image: '/screenshots/arena-light.png', type: 'display', category: 'Display', icon: 'view_carousel' },
  { id: '11', name: 'Chip', image: '/screenshots/fewshot_prompt-dark.png', type: 'interactive', category: 'Interactive', icon: 'label' },
  { id: '12', name: 'Progress Indicator', image: '/screenshots/fewshot_prompt-light.png', type: 'feedback', category: 'Feedback', icon: 'progress_activity' },
]);

// Element categories for filtering
const elementCategories = ref([
  { id: 'all', name: 'All Elements', icon: 'widgets', count: 12 },
  { id: 'button', name: 'Button', icon: 'smart_button', count: 2 },
  { id: 'form', name: 'Form', icon: 'text_fields', count: 2 },
  { id: 'navigation', name: 'Navigation', icon: 'navigation', count: 2 },
  { id: 'layout', name: 'Layout', icon: 'dashboard', count: 2 },
  { id: 'display', name: 'Display', icon: 'banner', count: 2 },
  { id: 'interactive', name: 'Interactive', icon: 'label', count: 1 },
  { id: 'feedback', name: 'Feedback', icon: 'progress_activity', count: 1 },
]);

// Mock data for flows
const mockFlows = ref<Flow[]>([
  {
    id: '1',
    name: 'Onboarding',
    screenCount: 22,
    screens: mockScreens.value.slice(0, 3)
  },
  {
    id: '2',
    name: 'Home Flow',
    screenCount: 3,
    screens: mockScreens.value.slice(2, 5)
  },
  {
    id: '3',
    name: 'Account Flow',
    screenCount: 5,
    screens: mockScreens.value.slice(1, 4)
  }
]);

// Initialize selected flow
selectedFlow.value = mockFlows.value[0];

// Tree nodes structure for navigation
const flowTreeNodes = ref([
  {
    label: 'App Flows',
    key: 'root',
    icon: 'account_tree',
    iconColor: 'primary',
    children: [
      {
        label: 'Onboarding Flow',
        key: 'onboarding',
        icon: 'login',
        iconColor: 'positive',
        count: '3 screens',
        children: [
          { label: 'Welcome Screen', key: 'onboarding-welcome', icon: 'waving_hand' },
          { label: 'Login Screen', key: 'onboarding-login', icon: 'login' },
          { label: 'Home Screen', key: 'onboarding-home', icon: 'home' }
        ]
      },
      {
        label: 'Home Flow',
        key: 'home',
        icon: 'home',
        iconColor: 'info',
        count: '3 screens',
        children: [
          { label: 'Home Screen', key: 'home-main', icon: 'dashboard' },
          { label: 'Profile Screen', key: 'home-profile', icon: 'person' },
          { label: 'Settings Screen', key: 'home-settings', icon: 'settings' }
        ]
      },
      {
        label: 'Account Flow',
        key: 'account',
        icon: 'account_circle',
        iconColor: 'warning',
        count: '3 screens',
        children: [
          { label: 'Login Screen', key: 'account-login', icon: 'login' },
          { label: 'Profile Screen', key: 'account-profile', icon: 'person' },
          { label: 'Notifications', key: 'account-notifications', icon: 'notifications' }
        ]
      }
    ]
  }
]);

// Methods
const saveTemplate = () => {
  console.log('Save template');
};

const rateTemplate = () => {
  showRatingDialog();
};

const showMoreOptions = () => {
  console.log('Show more options');
};

const selectScreen = (screen: Screen) => {
  console.log('Selected screen:', screen);
};

const selectElement = (element: Element) => {
  console.log('Selected element:', element);
};

const openFullScreenImage = (item: Screen | Element) => {
  fullScreenImageData.value = {
    src: item.image,
    alt: item.name,
    name: item.name
  };
  showFullScreenImage.value = true;
};

const closeFullScreenImage = () => {
  showFullScreenImage.value = false;
  fullScreenImageData.value = null;
};

const saveFullScreenItem = () => {
  if (fullScreenImageData.value) {
    console.log('Saving full screen item:', fullScreenImageData.value.name);
    // Could integrate with a favorites/bookmarks system
  }
};

const getFullScreenPrompt = () => {
  if (fullScreenImageData.value) {
    // Create a mock screen object for prompt generation
    const mockItem = {
      id: 'fullscreen',
      name: fullScreenImageData.value.name,
      image: fullScreenImageData.value.src
    };
    getPrompt(mockItem);
  }
};

const showRatingDialog = () => {
  showRating.value = true;
};

const closeRatingDialog = () => {
  showRating.value = false;
  userRating.value = 0;
};

const submitRating = async () => {
  if (userRating.value > 0) {
    submittingRating.value = true;

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      console.log('Rating submitted:', userRating.value);
      // TODO: Implement rating submission to backend
      // Could show a success toast here

      closeRatingDialog();
    } catch (error) {
      console.error('Failed to submit rating:', error);
      // Could show error toast here
    } finally {
      submittingRating.value = false;
    }
  }
};

const onRatingChange = (newRating: number) => {
  console.log('Rating changed to:', newRating);
  // Could add haptic feedback or sound here
};

const getRatingText = (rating: number): string => {
  const ratingTexts = {
    1: 'Not great',
    2: 'Could be better',
    3: 'Good',
    4: 'Very good',
    5: 'Excellent!'
  };
  return ratingTexts[rating as keyof typeof ratingTexts] || '';
};

// Computed properties for UI Elements
const selectedCategoryName = computed(() => {
  const category = elementCategories.value.find(cat => cat.id === selectedElementCategory.value);
  return category ? category.name : 'All Elements';
});

const filteredElements = computed(() => {
  let filtered = mockElements.value;

  // Filter by category
  if (selectedElementCategory.value !== 'all') {
    filtered = filtered.filter(element => element.type === selectedElementCategory.value);
  }

  // Filter by search query
  if (elementSearchQuery.value.trim()) {
    const query = elementSearchQuery.value.toLowerCase().trim();
    filtered = filtered.filter(element =>
      element.name.toLowerCase().includes(query) ||
      element.category.toLowerCase().includes(query)
    );
  }

  return filtered;
});

const unselectNode = () => {
  selectedTreeNode.value = null;
};

const scrollToSection = (sectionRef: HTMLElement | null) => {
  if (sectionRef && flowContentRef.value) {
    sectionRef.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
      inline: 'nearest'
    });
  }
};

const onNodeSelected = (nodeKey: string) => {
  if (!nodeKey) return;

  // Map tree nodes to scroll targets
  const scrollMap: Record<string, () => void> = {
    'onboarding': () => scrollToSection(onboardingSectionRef.value),
    'home': () => scrollToSection(homeSectionRef.value),
    'account': () => scrollToSection(accountSectionRef.value),
    // Individual screens within flows also scroll to parent section
    'onboarding-welcome': () => scrollToSection(onboardingSectionRef.value),
    'onboarding-login': () => scrollToSection(onboardingSectionRef.value),
    'onboarding-home': () => scrollToSection(onboardingSectionRef.value),
    'home-main': () => scrollToSection(homeSectionRef.value),
    'home-profile': () => scrollToSection(homeSectionRef.value),
    'home-settings': () => scrollToSection(homeSectionRef.value),
    'account-login': () => scrollToSection(accountSectionRef.value),
    'account-profile': () => scrollToSection(accountSectionRef.value),
    'account-notifications': () => scrollToSection(accountSectionRef.value)
  };

  const scrollAction = scrollMap[nodeKey];
  if (scrollAction) {
    scrollAction();
  }
};

const saveScreen = (screen: Screen) => {
  // TODO: Implement save functionality
  console.log('Saving screen:', screen.name);
  // Could integrate with a favorites/bookmarks system
};

const getPrompt = (screen: Screen) => {
  // Generate detailed UI description for AI agents/frontend engineers
  const detailedPrompt = generateUIPrompt(screen);

  // Copy to clipboard or show in dialog
  navigator.clipboard.writeText(detailedPrompt).then(() => {
    console.log('UI prompt copied to clipboard');
    // Could show a toast notification here
  }).catch(() => {
    console.log('Failed to copy to clipboard');
    // Fallback: show prompt in a dialog
    showPromptDialog(detailedPrompt);
  });
};

const saveElement = (element: Element) => {
  // TODO: Implement save functionality for UI elements
  console.log('Saving element:', element.name);
  // Could integrate with a favorites/bookmarks system
};

const getElementPrompt = (element: Element) => {
  // Generate detailed UI element description for developers
  const elementPrompt = generateElementPrompt(element);

  // Copy to clipboard or show in dialog
  navigator.clipboard.writeText(elementPrompt).then(() => {
    console.log('Element prompt copied to clipboard');
    // Could show a toast notification here
  }).catch(() => {
    console.log('Failed to copy to clipboard');
    // Fallback: show prompt in a dialog
    showPromptDialog(elementPrompt);
  });
};

const generateUIPrompt = (screen: Screen): string => {
  // Generate a comprehensive UI description based on screen name and context
  const prompts: Record<string, string> = {
    'Welcome Screen': `Create a mobile welcome screen with the following specifications:

LAYOUT & STRUCTURE:
- Full-screen layout with a clean, minimalist design
- Centered content with ample white space
- Status bar at top showing time (9:41), signal strength, WiFi, and battery
- Bottom safe area consideration for modern iOS devices

HEADER SECTION:
- User avatar (circular, 60px diameter) positioned top-left
- Chat/message icon (rounded square) positioned top-right
- Both elements should have subtle drop shadows

MAIN CONTENT:
- Large, bold number display "29.46" as the primary focal point
- Typography: Use a modern, clean font (SF Pro Display or similar)
- Font size: 48px, weight: 700, color: dark gray (#2C2C2C)

SECONDARY ELEMENT:
- Small pill-shaped badge below the main number
- Contains lightning bolt icon + "1X $FLY" text
- Background: light gray (#F5F5F5), text color: dark gray
- Rounded corners (16px radius), padding: 8px 16px

PROGRESS SECTION:
- Card container with rounded corners (12px radius)
- Title: "Progress to 2X Rewards" with right arrow (chevron)
- Two circular progress indicators side by side:
  1. Left: "3 / 5 Dines" with partial progress ring
  2. Right: "$50 / $500 Spend" with minimal progress
- Progress rings: 4px stroke width, primary color for progress, light gray for background

PROMOTIONAL CARD:
- Full-width card with rounded corners (16px radius)
- Dark background with promotional content
- Title: "Bar Blackbird SF"
- Subtitle: "A drink on us every night at 10+ great spots. Join the club."
- Right side: Small preview images arranged in a grid
- Bottom: Pagination dots indicating carousel functionality

BOTTOM NAVIGATION:
- Two-button layout: "Restaurants" (active/dark) and "Passes" (inactive/light)
- Active button: Dark background, white text, rounded corners
- Inactive button: Light gray text on transparent background

ACTION BUTTONS:
- Bottom overlay with two buttons: "Save" and "Copy"
- Save button: White background, dark text, rounded
- Copy button: Semi-transparent dark background, white text
- Both buttons have generous padding and clear touch targets

COLOR SCHEME:
- Primary: Dark charcoal (#2C2C2C)
- Secondary: Light gray (#F5F5F5)
- Accent: Brand color for progress indicators
- Background: Off-white (#FAFAFA)

TECHNICAL CONSIDERATIONS:
- Implement smooth transitions for interactive elements
- Ensure proper accessibility with sufficient color contrast
- Add haptic feedback for button interactions
- Consider dark mode alternative color scheme
- Optimize for various screen sizes (iPhone 12-15 series)`,

    'Login Screen': `Create a mobile login screen with the following specifications:

LAYOUT & STRUCTURE:
- Full-screen layout with gradient or solid background
- Centered form with proper spacing and alignment
- Status bar integration with appropriate styling
- Safe area handling for modern iOS devices

HEADER SECTION:
- App logo or brand icon at the top center
- Welcome text or app name below logo
- Subtitle explaining the login purpose

FORM ELEMENTS:
- Email/username input field with floating label
- Password input field with show/hide toggle
- Input fields with rounded corners and subtle borders
- Focus states with color changes and smooth transitions

AUTHENTICATION OPTIONS:
- Primary login button with brand colors
- Secondary authentication options (Apple ID, Google, etc.)
- "Forgot Password?" link positioned strategically
- Social login buttons with proper branding

FOOTER ELEMENTS:
- "Don't have an account? Sign up" link
- Terms of service and privacy policy links
- Version information or copyright notice

VISUAL DESIGN:
- Consistent typography hierarchy
- Proper spacing using 8px grid system
- Accessibility considerations for color contrast
- Loading states for form submission
- Error state styling for validation feedback

INTERACTIONS:
- Smooth keyboard handling and form field focus
- Haptic feedback for button presses
- Proper form validation with inline error messages
- Biometric authentication option if available`,

    'Home Screen': `Create a mobile home/dashboard screen with the following specifications:

LAYOUT & STRUCTURE:
- Navigation header with user profile and notifications
- Main content area with cards/widgets layout
- Bottom navigation or tab bar
- Pull-to-refresh functionality

HEADER SECTION:
- User avatar and greeting message
- Search functionality or quick actions
- Notification bell with badge count
- Settings or menu access

CONTENT WIDGETS:
- Balance/status cards with key metrics
- Recent activity or transaction list
- Quick action buttons for common tasks
- Promotional banners or announcements

NAVIGATION:
- Bottom tab bar with 4-5 main sections
- Clear active state indication
- Icon + label combination for clarity
- Smooth transitions between sections

DATA VISUALIZATION:
- Charts or graphs for relevant metrics
- Progress indicators for goals or targets
- Color-coded status indicators
- Real-time data updates where applicable

ACCESSIBILITY:
- VoiceOver support for all interactive elements
- Sufficient color contrast ratios
- Proper semantic markup and labels
- Support for dynamic type sizing`,

    'Profile Screen': `Create a mobile profile screen with the following specifications:

LAYOUT & STRUCTURE:
- Header section with user avatar and basic info
- Settings and preferences organized in logical groups
- Account management options
- Support and help resources

PROFILE HEADER:
- Large user avatar (120px) with edit capability
- User name and account type/status
- Key account metrics or achievements
- Edit profile button or link

SETTINGS SECTIONS:
- Personal information (name, email, phone)
- Privacy and security settings
- Notification preferences
- App-specific preferences
- Account management (billing, subscription)

VISUAL HIERARCHY:
- Clear section dividers and groupings
- Consistent iconography for each setting type
- Right chevrons indicating navigable items
- Toggle switches for boolean preferences

ACTIONS:
- Logout/sign out option prominently placed
- Delete account option (if applicable)
- Help and support access
- Terms and privacy policy links

RESPONSIVE DESIGN:
- Proper spacing and touch targets
- Scrollable content with proper insets
- Loading states for profile data
- Error handling for failed updates`,

    'Settings Screen': `Create a mobile settings screen with the following specifications:

LAYOUT & STRUCTURE:
- Organized sections with clear categorization
- Search functionality for finding specific settings
- Hierarchical navigation for sub-settings
- Consistent visual treatment throughout

SETTING CATEGORIES:
- Account & Profile settings
- Privacy & Security options
- Notifications & Communications
- App Preferences & Customization
- Data & Storage management
- Help & Support resources

INTERFACE ELEMENTS:
- Toggle switches for boolean settings
- Segmented controls for multiple choice options
- Sliders for range-based settings
- List selections with checkmarks
- Text input fields for custom values

VISUAL DESIGN:
- Clear section headers and dividers
- Consistent iconography for each category
- Proper spacing using design system grid
- Accessibility considerations for all controls
- Dark mode compatibility

FUNCTIONALITY:
- Real-time setting changes where appropriate
- Confirmation dialogs for destructive actions
- Search and filter capabilities
- Export/import settings options
- Reset to defaults functionality

USER EXPERIENCE:
- Clear descriptions for complex settings
- Preview or example content where helpful
- Undo capabilities for accidental changes
- Progressive disclosure for advanced options
- Contextual help and tooltips`,

    'Notifications': `Create a mobile notifications screen with the following specifications:

LAYOUT & STRUCTURE:
- Chronological list of notifications
- Clear visual hierarchy by importance/type
- Swipe actions for quick management
- Empty state for when no notifications exist

NOTIFICATION TYPES:
- System notifications (app updates, security)
- User activity (likes, comments, mentions)
- Transactional (payments, confirmations)
- Promotional (offers, announcements)
- Social (friend requests, messages)

VISUAL DESIGN:
- Distinct styling for read vs unread notifications
- Type-specific icons and color coding
- Relative timestamps (e.g., "2 hours ago")
- User avatars for social notifications
- Rich media previews where applicable

INTERACTION PATTERNS:
- Tap to view full notification details
- Swipe left/right for quick actions (archive, delete)
- Long press for additional options
- Pull to refresh for new notifications
- Mark all as read functionality

MANAGEMENT FEATURES:
- Filter by notification type
- Search through notification history
- Bulk selection and actions
- Notification preferences access
- Archive and delete capabilities

ACCESSIBILITY:
- VoiceOver support for all elements
- Clear action labels and descriptions
- Proper semantic markup
- Keyboard navigation support
- High contrast mode compatibility`
  };

  return prompts[screen.name] || `Create a mobile screen for "${screen.name}" with modern UI/UX principles:

GENERAL REQUIREMENTS:
- Follow iOS Human Interface Guidelines
- Implement proper spacing using 8px grid system
- Use consistent typography hierarchy
- Ensure accessibility compliance (WCAG 2.1 AA)
- Support both light and dark mode themes
- Optimize for various screen sizes

LAYOUT STRUCTURE:
- Status bar integration with proper styling
- Navigation header with contextual controls
- Main content area with logical information hierarchy
- Bottom navigation or action buttons as needed
- Safe area considerations for modern devices

VISUAL DESIGN:
- Clean, minimalist interface design
- Consistent color scheme and branding
- Appropriate use of white space
- Clear visual hierarchy with typography
- Subtle animations and micro-interactions

FUNCTIONALITY:
- Intuitive user interactions and gestures
- Proper loading and error states
- Form validation and feedback
- Responsive design principles
- Performance optimization considerations

Please implement this screen following modern mobile app design patterns and best practices.`;
};

const generateElementPrompt = (element: Element): string => {
  // Generate comprehensive UI element specifications
  const elementPrompts: Record<string, string> = {
    'Primary Button': `Create a primary button component with the following specifications:

COMPONENT TYPE: Primary Action Button
DESIGN SYSTEM: iOS/Material Design compliant

VISUAL SPECIFICATIONS:
- Height: 48px (minimum touch target)
- Border radius: 8px for modern appearance
- Background: Primary brand color (#007AFF or custom)
- Text color: White or high contrast
- Typography: System font, 16px, medium weight
- Padding: 12px horizontal, 16px vertical

STATES & INTERACTIONS:
- Default: Full opacity with subtle shadow
- Hover: Slight brightness increase (10%)
- Active/Pressed: Scale down to 98% with darker background
- Disabled: 40% opacity with gray background
- Loading: Spinner animation with text hidden

ACCESSIBILITY:
- Minimum 44x44pt touch target
- VoiceOver/TalkBack support
- High contrast mode compatibility
- Focus indicators for keyboard navigation
- Semantic button role

IMPLEMENTATION NOTES:
- Use haptic feedback on press (iOS)
- Ripple effect on press (Android)
- Smooth transitions (200ms ease-out)
- Support for icon + text combinations
- Flexible width based on content`,

    'Input Field': `Create an input field component with the following specifications:

COMPONENT TYPE: Text Input Field
DESIGN SYSTEM: Modern form design patterns

VISUAL SPECIFICATIONS:
- Height: 48px for comfortable interaction
- Border: 1px solid with rounded corners (8px)
- Background: System background color
- Typography: System font, 16px, regular weight
- Padding: 12px horizontal, 14px vertical
- Placeholder: Gray text with 60% opacity

STATES & VARIATIONS:
- Default: Subtle border with neutral color
- Focus: Primary color border with glow effect
- Error: Red border with error message below
- Success: Green border with checkmark icon
- Disabled: Gray background with reduced opacity

FUNCTIONALITY:
- Auto-focus capabilities
- Input validation with real-time feedback
- Clear button when content is present
- Password visibility toggle (for password fields)
- Character count for limited inputs

ACCESSIBILITY:
- Proper labeling and descriptions
- Screen reader announcements for errors
- Keyboard navigation support
- High contrast mode compatibility
- Focus management

INTERACTION PATTERNS:
- Smooth focus transitions
- Error state animations
- Auto-complete support
- Copy/paste functionality
- Undo/redo capabilities`
  };

  return elementPrompts[element.name] || `Create a ${element.name} UI component with the following specifications:

COMPONENT TYPE: ${element.category}
DESIGN SYSTEM: Modern UI component library

VISUAL SPECIFICATIONS:
- Follow design system spacing and typography
- Consistent with brand colors and themes
- Responsive design for multiple screen sizes
- Support for light and dark mode themes
- Accessibility-compliant color contrast

FUNCTIONALITY:
- Interactive states (default, hover, active, disabled)
- Smooth animations and transitions
- Touch-friendly sizing (minimum 44px touch targets)
- Keyboard navigation support
- Screen reader compatibility

IMPLEMENTATION:
- Semantic HTML structure
- ARIA labels and descriptions
- CSS custom properties for theming
- JavaScript for interactive behaviors
- Performance optimized rendering

USAGE CONTEXT:
- ${element.category} component for modern applications
- Reusable across different contexts
- Configurable props and styling options
- Documentation with usage examples
- Unit tests for functionality verification`;
};

const showPromptDialog = (prompt: string) => {
  // TODO: Implement dialog to show the prompt
  console.log('Showing prompt dialog:', prompt);
  // Could use Quasar's dialog component to display the prompt
};
</script>

<style lang="scss" scoped>
// Apple-style Typography Classes
.apple-title {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif !important;
  font-weight: 700 !important;
  letter-spacing: -0.022em !important;
  line-height: 1.05 !important;
}

.apple-subtitle {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif !important;
  font-weight: 400 !important;
  letter-spacing: -0.003em !important;
  line-height: 1.3 !important;
}

.apple-label {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif !important;
  font-weight: 600 !important;
  font-size: 11px !important;
  text-transform: uppercase !important;
  letter-spacing: 0.06em !important;
  line-height: 1.2 !important;
}

.apple-value {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif !important;
  font-weight: 590 !important;
  letter-spacing: -0.01em !important;
  line-height: 1.25 !important;
}

.apple-tab {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif !important;
  font-weight: 590 !important;
  font-size: 15px !important;
  letter-spacing: -0.01em !important;
}

.apple-btn {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif !important;
  font-weight: 590 !important;
  font-size: 15px !important;
  letter-spacing: -0.01em !important;
  transition: all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
  
  &:hover {
    transform: translateY(-0.5px);
  }
}

.template-detail-dialog {
  .bg-gradient-dark {
    background: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .bg-gradient-light {
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }

  .template-icon {
    border-radius: 16px;
    overflow: hidden;
  }
  
  .body--dark .template-icon {
    border: 2px solid rgba(255, 255, 255, 0.2);
  }
  
  .body--light .template-icon {
    border: 2px solid rgba(0, 0, 0, 0.1);
  }

  .filter-dropdown {
    border-radius: 8px;
    margin-right: 12px;
  }
  
  .body--dark .filter-dropdown {
    border: 1px solid rgba(255, 255, 255, 0.2);
  }
  
  .body--light .filter-dropdown {
    border: 1px solid rgba(0, 0, 0, 0.1);
  }

  .screens-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px;
  }

  .preview-screens-grid {
    display: grid;
    gap: 1.5rem;

    // Responsive grid based on platform type
    &.mobile-platform {
      grid-template-columns: repeat(4, 1fr);

      @media (max-width: 1400px) {
        grid-template-columns: repeat(3, 1fr);
      }

      @media (max-width: 1024px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 600px) {
        grid-template-columns: 1fr;
      }
    }

        &.web-platform {
      grid-template-columns: repeat(2, 1fr);

      @media (max-width: 800px) {
        grid-template-columns: 1fr;
      }
    }

    // Default fallback
    grid-template-columns: repeat(4, 1fr);
  }

  .screen-item {
    cursor: pointer;
    transition: transform 0.2s ease;

    &:hover {
      transform: translateY(-4px);
    }

    .screen-mockup {
      border-radius: 12px;
      overflow: hidden;
    }
    
    .body--dark .screen-mockup {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .body--light .screen-mockup {
      background: rgba(0, 0, 0, 0.02);
      border: 1px solid rgba(0, 0, 0, 0.1);
    }

    .screen-image {
      border-radius: 12px;
    }
  }

  .preview-screen-item {
    cursor: pointer;
    transition: transform 0.2s ease;

    &:hover {
      transform: translateY(-4px);
    }

    .screen-container {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
    }
    
    .body--dark .screen-container {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .body--light .screen-container {
      background: rgba(0, 0, 0, 0.02);
      border: 1px solid rgba(0, 0, 0, 0.1);
    }

    .screen-mockup {
      border-radius: 12px;
      overflow: hidden;

      &.mobile-screen {
        max-width: 280px;
        margin: 0 auto;
        border-radius: 20px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
      }

      &.web-screen {
        width: 100%;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
      }
    }

    .screen-image {
      border-radius: 12px;
    }

    .screen-actions-bar {
      background: linear-gradient(to top, rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.6), transparent);
      transition: opacity 0.3s ease;
      border-radius: 0 0 12px 12px;

      .actions-container {
        .action-btn-text {
          font-weight: 500;
          font-size: 14px;
          height: 40px;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

          &:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          }

          &:active {
            transform: translateY(0);
          }
        }
      }
    }
  }

  .elements-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 16px;
  }

  .elements-sidebar {
    width: 280px;
    min-height: 500px;
  }
  
  .body--dark .elements-sidebar {
    background: rgba(255, 255, 255, 0.03);
    border-right: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  .body--light .elements-sidebar {
    background: rgba(0, 0, 0, 0.02);
    border-right: 1px solid rgba(0, 0, 0, 0.1);
  }
  
  .elements-sidebar {

    .categories-list {
      .category-item {
        border-radius: 8px;
        margin-bottom: 4px;

        &.q-item--active {
          background: rgba(255, 255, 255, 0.1);
        }

        &:hover {
          background: rgba(255, 255, 255, 0.05);
        }
      }
    }
  }

  .elements-content {
    min-height: 500px;
    overflow-x: hidden; // Prevent horizontal overflow only
    overflow-y: visible; // Allow vertical overflow to prevent double scrollbars
    min-width: 0; // Allow flex item to shrink below content size
  }

  .ui-elements-grid {
    display: grid;
    gap: 1.5rem;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;

    // Responsive grid based on platform type
    &.mobile-platform {
      grid-template-columns: repeat(4, 1fr);

      @media (max-width: 1400px) {
        grid-template-columns: repeat(3, 1fr);
      }

      @media (max-width: 1024px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 600px) {
        grid-template-columns: 1fr;
      }
    }

    &.web-platform {
      grid-template-columns: repeat(2, 1fr);

      // Account for sidebar width and ensure proper fit
      @media (max-width: 1200px) {
        grid-template-columns: 1fr;
      }

      @media (max-width: 800px) {
        grid-template-columns: 1fr;
      }
    }

    // Default fallback
    grid-template-columns: repeat(4, 1fr);
  }

  .ui-element-item {
    cursor: pointer;
    transition: transform 0.2s ease;
    min-width: 0; // Allow flex/grid item to shrink
    width: 100%;
    max-width: 100%;

    &:hover {
      transform: translateY(-4px);
    }

    .element-container {
      position: relative;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.1);
      width: 100%;
      max-width: 100%;
    }

    .element-image {
      border-radius: 12px;
      width: 100%;
      max-width: 100%;
    }

    .element-actions-bar {
      background: linear-gradient(to top, rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.6), transparent);
      transition: opacity 0.3s ease;
      border-radius: 0 0 12px 12px;

      .actions-container {
        .action-btn-text {
          font-weight: 500;
          font-size: 12px;
          height: 32px;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

          &:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          }

          &:active {
            transform: translateY(0);
          }
        }
      }
    }
  }

  .element-item {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: transform 0.2s ease;

    &:hover {
      transform: translateY(-2px);
    }
  }

  .flow-content {
    min-height: 500px;
    overflow-x: auto; // Allow horizontal scrolling for flow screens
    overflow-y: visible; // Prevent vertical double scrollbars
  }

  .flow-sidebar {
    border-right: 1px solid rgba(255, 255, 255, 0.1);
    min-height: 500px;
    overflow-y: auto; // Allow sidebar scrolling if needed
    overflow-x: hidden;

    .flow-item {
      border-radius: 8px;
      margin-bottom: 4px;

      &.q-item--active {
        background: rgba(255, 255, 255, 0.1);
      }
    }

    .flow-tree {
      .q-tree__node {
        padding: 4px 0;
      }

      .q-tree__node-header {
        padding: 8px 12px;
        border-radius: 8px;
        transition: background-color 0.2s ease;

        &:hover {
          background: rgba(255, 255, 255, 0.05);
        }

        &.q-tree__node--selected {
          background: rgba(var(--q-primary-rgb), 0.2);

          .text-weight-medium {
            color: var(--q-primary);
          }
        }
      }

      .q-tree__node-collapsible .q-tree__node-header {
        font-weight: 600;
      }

      .q-tree__children .q-tree__node-header {
        margin-left: 16px;
        font-size: 0.875rem;
        opacity: 0.9;
      }

      .q-icon {
        margin-right: 8px;
      }
    }
  }

  .flow-screens-scroll-container {
    overflow-x: auto;
    padding-bottom: 1rem;

    &::-webkit-scrollbar {
      height: 8px;
    }

    &::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
    }

    &::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.3);
      border-radius: 4px;

      &:hover {
        background: rgba(255, 255, 255, 0.5);
      }
    }
  }

  .flow-screens-horizontal {
    display: flex;
    gap: 1.5rem;
    min-width: max-content;
    padding: 0 4px;
  }



  .flow-screen-item-large {
    flex: 0 0 auto;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: transform 0.2s ease;

    // Mobile screens - narrower width
    &.mobile-platform {
      width: 220px;
    }

    // Web screens - wider width
    &.web-platform {
      width: 320px;
    }

    // Default fallback
    width: 220px;

    &:hover {
      transform: translateY(-4px);
    }

    .screen-container {
      position: relative;
    }

    .screen-actions-bar {
      background: linear-gradient(to top, rgba(0, 0, 0, 0.9), rgba(0, 0, 0, 0.6), transparent);
      transition: opacity 0.3s ease;
      border-radius: 0 0 12px 12px;

      .actions-container {
        .action-btn-text {
          font-weight: 500;
          font-size: 14px;
          height: 40px;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

          &:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          }

          &:active {
            transform: translateY(0);
          }
        }
      }
    }
  }



  .template-content {
    min-height: 500px;
    overflow-y: visible; // Prevent double scrollbars
  }

  // Intersection observer animations
  .preview-screen-item,
  .ui-element-item,
  .flow-screen-item-large {
    &.q-intersection--invisible {
      opacity: 0;
      transform: scale(0.8);
    }

    &.q-intersection--visible {
      opacity: 1;
      transform: scale(1);
      transition: all 0.4s ease-out;
    }
  }
}

// Dark theme overrides
.body--dark {
  .q-list {
    background: transparent;
  }

  .q-item {
    color: white;

    &:hover {
      background: rgba(255, 255, 255, 0.1);
    }
  }
}

// Full screen image dialog styles
.fullscreen-image-dialog {
  .q-dialog__backdrop {
    background: rgba(0, 0, 0, 0.95);
  }

  .full-screen-image {
    cursor: grab;
    transition: transform 0.2s ease;

    &:active {
      cursor: grabbing;
    }

    &:hover {
      transform: scale(1.02);
    }
  }

  .close-btn-minimal {
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(8px);
    border-radius: 50%;

    &:hover {
      background: rgba(0, 0, 0, 0.7);
    }
  }

  .absolute-top-right {
    top: 0;
    right: 0;
    position: absolute;
    z-index: 1000;
  }

  .absolute-bottom-center {
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    position: absolute;
    z-index: 1000;
  }

  .compact-action-btn {
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(8px);
    transition: all 0.2s ease;

    &:hover {
      background: rgba(255, 255, 255, 1);
      transform: translateY(-2px);
    }
  }
}

// Rating modal styles - Minimalist with theme support
.rating-modal-minimal {
  min-width: 400px;
  max-width: 480px;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);

  .rating-stars-minimal {
    .q-rating__icon {
      transition: all 0.2s ease;
      margin: 0 4px;

      &:hover {
        transform: scale(1.1);
      }

      &.q-rating__icon--active {
        animation: starGlow 0.3s ease-out;
      }
    }
  }

  .rating-feedback-minimal {
    min-height: 28px;

    .fade-enter-active, .fade-leave-active {
      transition: all 0.2s ease;
    }
    .fade-enter-from, .fade-leave-to {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  .rating-btn-minimal {
    min-width: 100px;
    min-height: 40px;
    font-weight: 500;
    border-radius: 8px;
    text-transform: none;
    transition: all 0.2s ease;

    &:hover {
      transform: translateY(-1px);
    }
  }
}

// Dark theme support for rating modal
.body--dark .rating-modal-minimal {
  background: #1e1e1e;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
}

.body--light .rating-modal-minimal {
  background: white;
}

// Animations
@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-8px);
  }
}

@keyframes starGlow {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}
</style>