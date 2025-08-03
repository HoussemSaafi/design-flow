<template>
  <div class="template-card-wrapper">
    <!-- Main Card with Image -->
    <q-card
      class="template-card cursor-pointer"
      flat
      @click="$emit('click')"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    >
            <!-- Image Container with Parallax -->
            <div
        class="image-container"
        ref="cardElement"
        :class="template.category === 'mobile' ? 'mobile-height' : 'web-height'"
      >
        <div class="parallax-image-wrapper">
          <img
            :src="currentPreviewImage"
            :alt="template.name"
            class="parallax-image"
            :style="{ transform: `translateY(${parallaxOffset}px)` }"
            @error="handlePreviewError"
            @load="handlePreviewLoad"
            v-show="!previewError && previewLoaded"
          />
          <!-- Preview loading placeholder -->
          <div
            v-show="!previewLoaded && !previewError"
            class="preview-placeholder loading-placeholder"
          >
            <q-spinner color="primary" size="48px" />
            <div class="loading-text q-mt-md text-center text-grey-6">
              Loading preview...
            </div>
          </div>
          <!-- Preview error placeholder -->
          <div
            v-show="previewError"
            class="preview-placeholder error-placeholder"
          >
            <q-icon name="image" size="64px" color="grey-4" />
            <div class="error-text q-mt-md text-center text-grey-5">
              Preview unavailable
            </div>
          </div>
        </div>

        <!-- Badges -->
        <q-badge
          v-if="template.isPopular"
          floating
          color="orange"
          text-color="white"
          class="popular-badge"
        >
          <q-icon name="star" size="xs" class="q-mr-xs" />
          Popular
        </q-badge>

        <!-- Navigation Controls -->
        <div
          v-if="template.previewScreens && template.previewScreens.length > 1 && isHovered"
          class="navigation-controls absolute-full flex items-center justify-between q-pa-md"
          @click.stop
        >
          <!-- Previous Button -->
          <q-btn
            round
            size="sm"
            color="white"
            text-color="dark"
            icon="chevron_left"
            @click="previousScreen"
            :disable="currentScreenIndex === 0"
            class="nav-btn nav-btn-left"
          />

          <!-- Next Button -->
          <q-btn
            round
            size="sm"
            color="white"
            text-color="dark"
            icon="chevron_right"
            @click="nextScreen"
            :disable="currentScreenIndex >= Math.min(4, template.previewScreens.length) - 1"
            class="nav-btn nav-btn-right"
          />
        </div>

        <!-- Preview Indicators -->
        <div
          v-if="template.previewScreens && template.previewScreens.length > 1"
          class="preview-indicators absolute-bottom-center q-ma-sm"
          @click.stop
        >
          <div class="indicator-dots row q-gutter-xs justify-center">
            <div
              v-for="(screen, index) in template.previewScreens.slice(0, 4)"
              :key="index"
              class="indicator-dot"
              :class="{ 'active': currentScreenIndex === index }"
              @click="switchToScreen(index)"
            />
          </div>
        </div>


      </div>
    </q-card>

        <!-- App Details Below Card -->
    <div class="app-details q-pt-md">
      <!-- App Header with Icon -->
      <div class="app-header row items-center">
        <q-avatar
          rounded
          size="48px"
          class="q-mr-md app-icon-avatar"
        >
          <img
            :src="getAppIcon(template)"
            :alt="`${template.name} icon`"
            @error="handleIconError"
            @load="handleIconLoad"
            v-show="!iconError && iconLoaded"
          />
          <!-- Loading placeholder -->
          <div
            v-show="!iconLoaded && !iconError"
            class="icon-placeholder loading-placeholder"
          >
            <q-spinner color="primary" size="24px" />
          </div>
          <!-- Error placeholder -->
          <div
            v-show="iconError"
            class="icon-placeholder error-placeholder"
          >
            <q-icon name="apps" size="24px" color="grey-5" />
          </div>
        </q-avatar>

        <div class="app-info flex-1">
          <h3 class="app-name text-weight-medium q-ma-none">
            {{ template.name }}
          </h3>
          <p class="app-subtitle text-body2 q-ma-none q-mt-xs">
            {{ template.description }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';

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

const props = defineProps<{
  template: Template;
}>();

defineEmits<{
  (e: 'click'): void;
  (e: 'preview'): void;
}>();

// Reactive state
const currentScreenIndex = ref(0);
const isHovered = ref(false);
const parallaxOffset = ref(0);
const cardElement = ref<HTMLElement | null>(null);
const autoSwitchInterval = ref<NodeJS.Timeout | null>(null);
const iconLoaded = ref(false);
const iconError = ref(false);
const previewLoaded = ref(false);
const previewError = ref(false);

// Computed property for current preview image
const currentPreviewImage = computed(() => {
  if (props.template.previewScreens && props.template.previewScreens.length > 0) {
    return props.template.previewScreens[currentScreenIndex.value];
  }
  return props.template.image;
});

// Methods
const switchToScreen = (index: number) => {
  currentScreenIndex.value = index;
};

const previousScreen = () => {
  if (currentScreenIndex.value > 0) {
    currentScreenIndex.value--;
  }
};

const nextScreen = () => {
  const maxIndex = Math.min(4, props.template.previewScreens?.length || 0) - 1;
  if (currentScreenIndex.value < maxIndex) {
    currentScreenIndex.value++;
  }
};

const getAppIcon = (template: Template) => {
  // Generate a consistent app icon based on the template name
  // Using a service that generates app-style icons
  const seed = template.name.toLowerCase().replace(/\s+/g, '');
  return `https://api.dicebear.com/7.x/shapes/svg?seed=${seed}&backgroundColor=random&size=96`;
};

const saveTemplate = () => {
  // Handle save template action
  console.log('Save template:', props.template.name);
  // TODO: Implement save functionality
};

const shareTemplate = () => {
  // Handle share template action
  console.log('Share template:', props.template.name);
  // TODO: Implement share functionality
};

// Icon loading handlers
const handleIconLoad = () => {
  iconLoaded.value = true;
  iconError.value = false;
};

const handleIconError = () => {
  iconError.value = true;
  iconLoaded.value = false;
};

// Preview image loading handlers
const handlePreviewLoad = () => {
  previewLoaded.value = true;
  previewError.value = false;
};

const handlePreviewError = () => {
  previewError.value = true;
  previewLoaded.value = false;
};

// Auto-switching functionality
const startAutoSwitch = () => {
  if (!props.template.previewScreens || props.template.previewScreens.length <= 1) return;

  stopAutoSwitch(); // Clear any existing interval

  autoSwitchInterval.value = setInterval(() => {
    const maxIndex = Math.min(4, props.template.previewScreens?.length || 0) - 1;
    currentScreenIndex.value = (currentScreenIndex.value + 1) % (maxIndex + 1);
  }, 2000); // Switch every 2 seconds
};

const stopAutoSwitch = () => {
  if (autoSwitchInterval.value) {
    clearInterval(autoSwitchInterval.value);
    autoSwitchInterval.value = null;
  }
};

// Mouse event handlers
const handleMouseEnter = () => {
  isHovered.value = true;
  startAutoSwitch();
};

const handleMouseLeave = () => {
  isHovered.value = false;
  stopAutoSwitch();
  // Reset to first image when leaving
  currentScreenIndex.value = 0;
};

// Parallax effect
// Enhanced Parallax effect with smooth easing
const updateParallax = () => {
  if (!cardElement.value) return;
  
  const rect = cardElement.value.getBoundingClientRect();
  const windowHeight = window.innerHeight;
  const elementTop = rect.top;
  const elementHeight = rect.height;
  
  // Only apply parallax if element is in viewport (with buffer)
  const buffer = 200; // Add buffer for smoother experience
  if (elementTop < windowHeight + buffer && (elementTop + elementHeight) > -buffer) {
    // Calculate viewport progress (0 to 1)
    const viewportProgress = (windowHeight - elementTop) / (windowHeight + elementHeight);
    
    // Apply easing function for smoother movement
    const easedProgress = easeInOutCubic(Math.max(0, Math.min(1, viewportProgress)));
    
    // Enhanced parallax with more sophisticated movement
    const maxParallax = 120; // Increased for more dramatic effect
    const scaledParallax = (easedProgress - 0.5) * maxParallax;
    
    parallaxOffset.value = scaledParallax;
  }
};

// Easing function for smoother parallax
const easeInOutCubic = (t: number): number => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

// Throttled scroll handler
let ticking = false;
const handleScroll = () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      updateParallax();
      ticking = false;
    });
    ticking = true;
  }
};

// Lifecycle
onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', updateParallax, { passive: true });
  updateParallax(); // Initial calculation
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
  window.removeEventListener('resize', updateParallax);
  stopAutoSwitch(); // Clean up interval
});
</script>

<style lang="scss" scoped>
.template-card-wrapper {
  width: 100%;
}

.template-card {
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.08),
    0 8px 24px rgba(0, 0, 0, 0.04);
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
  
  &:hover {
    box-shadow: 
      0 8px 32px rgba(0, 0, 0, 0.12),
      0 24px 64px rgba(0, 0, 0, 0.08),
      0 2px 8px rgba(0, 0, 0, 0.16);
    transform: translateY(-8px) scale(1.02);
    border-color: rgba(255, 255, 255, 0.2);
  }
  
  // Add subtle glow effect on hover
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, 
      rgba(255, 255, 255, 0.1) 0%, 
      transparent 50%, 
      rgba(255, 255, 255, 0.05) 100%);
    opacity: 0;
    transition: opacity 0.4s ease;
    pointer-events: none;
    border-radius: inherit;
    z-index: 1;
  }
  
  &:hover::after {
    opacity: 1;
  }
}

.image-container {
  position: relative;
  overflow: hidden;
  border-radius: 16px 16px 0 0;

  &.mobile-height {
    height: 45vh; // Mobile cards take 45% of viewport height
    min-height: 25rem; // Minimum height for very small screens
  }

  &.web-height {
    height: 40vh; // Web cards take 40% of viewport height
    min-height: 22rem; // Minimum height for very small screens
  }
}

.parallax-image-wrapper {
  position: absolute;
  top: -15%;
  left: 0;
  width: 100%;
  height: 130%; // More extra height for enhanced parallax movement
  overflow: hidden;
  border-radius: inherit;
}

.parallax-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: transform;
  transform-origin: center center;
  backface-visibility: hidden;
  transform: translateZ(0); // Force hardware acceleration
  
  // Add subtle filter effects for modern feel
  filter: contrast(1.05) saturate(1.1);
  
  .template-card:hover & {
    filter: contrast(1.08) saturate(1.15) brightness(1.02);
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
}

.popular-badge {
  top: 12px;
  right: 12px;
  z-index: 10;
}

.navigation-controls {
  z-index: 20;
  pointer-events: none;

  .nav-btn {
    pointer-events: auto;
    opacity: 0.8;
    transition: all 0.2s ease;
    backdrop-filter: blur(4px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

    &:hover:not(:disabled) {
      opacity: 1;
      transform: scale(1.1);
    }

    &:disabled {
      opacity: 0.3;
    }

    &.nav-btn-left {
      transform: translateX(-4px);
    }

    &.nav-btn-right {
      transform: translateX(4px);
    }
  }
}

.preview-indicators {
  z-index: 15;

  .indicator-dots {
    .indicator-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.8);
      cursor: pointer;
      transition: all 0.3s ease;
      backdrop-filter: blur(2px);

      &.active {
        background: white;
        transform: scale(1.3);
        box-shadow: 0 0 8px rgba(255, 255, 255, 0.6);
      }

      &:hover {
        background: rgba(255, 255, 255, 0.8);
        transform: scale(1.15);
      }
    }
  }
}



// Placeholder styles
.icon-placeholder,
.preview-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;

  &.loading-placeholder {
    background: rgba(0, 0, 0, 0.02);
    color: var(--q-primary);
  }

  &.error-placeholder {
    background: rgba(0, 0, 0, 0.04);
    color: var(--q-grey-5);
  }
}

.preview-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 16px 16px 0 0;

  .loading-text,
  .error-text {
    font-size: 0.875rem;
    font-weight: 500;
    max-width: 80%;
  }
}

.app-icon-avatar {
  position: relative;

  .icon-placeholder {
    position: absolute;
    top: 0;
    left: 0;
    border-radius: inherit;
    background: rgba(0, 0, 0, 0.04);
  }

  img {
    border-radius: inherit;
    transition: opacity 0.3s ease;
  }
}

.app-details {
  padding: 0 4px;

  .app-header {
    .app-info {
      min-width: 0; // Allows text to truncate properly

      .app-name {
        line-height: 1.2;
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 2px;
      }

      .app-subtitle {
        line-height: 1.3;
        font-size: 13px;
        opacity: 0.7;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
    }
  }
}

// Responsive adjustments
@media (max-width: 768px) {
  .template-card {
    border-radius: 12px;
  }

  .hover-overlay {
    .app-name {
      font-size: 1.2rem;
    }

    .quick-actions .q-btn {
      transform: scale(0.9);
    }
  }

  .app-details {
    padding: 0 2px;

    .app-header .app-name {
      font-size: 1.1rem;
    }
  }
}
</style>