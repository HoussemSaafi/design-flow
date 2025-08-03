<template>
  <q-page class="dashboard-page">
    <!-- Minimalistic Header -->
    <div class="minimal-header">
      <div class="header-content">
        <h1 class="page-title">
          Create your perfect<br>
          <span class="title-accent">AI experience</span><br>
          <span class="title-secondary">with the features you want</span>
        </h1>
        <p class="page-description">
          The headless and open source AI framework. Integrate over 100+ extensions and paid features like collaboration and AI agents to create the UX you want.
        </p>

        <!-- Navigation Pills -->
        <div class="nav-pills">
          <q-btn
            :class="['nav-pill', { active: viewMode === 'workspace' }]"
            @click="viewMode = 'workspace'"
            unelevated
            no-caps
            rounded
          >
            <q-icon name="dashboard" size="18px" class="q-mr-xs" />
            Workspace
          </q-btn>
          <q-btn
            :class="['nav-pill', { active: viewMode === 'projects' }]"
            @click="viewMode = 'projects'"
            unelevated
            no-caps
            rounded
          >
            <q-icon name="folder" size="18px" class="q-mr-xs" />
            Projects
          </q-btn>
          <q-btn
            :class="['nav-pill', { active: viewMode === 'prompts' }]"
            @click="viewMode = 'prompts'"
            unelevated
            no-caps
            rounded
          >
            <q-icon name="auto_awesome" size="18px" class="q-mr-xs" />
            AI Prompts
          </q-btn>
        </div>

        <!-- Search Bar -->
        <div class="search-section">
          <div class="elegant-search-container">
            <q-icon name="search" class="search-icon" />
            <q-input
              v-model="searchQuery"
              placeholder="What are you looking for today?"
              borderless
              class="elegant-search-input"
            />
          </div>
        </div>

      </div>
    </div>

    <!-- Quick Actions Section -->
    <div class="quick-actions-section">
      <div class="actions-content">
        <div class="action-card">
          <q-input
            v-model="projectPrompt"
            placeholder="Let's build something amazing..."
            filled
            dense
            autogrow
            :min-rows="1"
            :max-rows="6"
              class="custom-input"
              bg-color="grey-8"
              color="white"
              input-class="text-white"
              :loading="isGenerating"
              @keydown.enter.exact.prevent="handleSubmit"
              @keydown.enter.shift.exact="handleNewLine"
            >
              <template v-slot:prepend>
                <q-btn
                  icon="add"
                  flat
                  round
                  dense
                  size="sm"
                  class="add-btn"
                />
              </template>

              <template v-slot:append>
                <q-btn
                  flat
                  dense
                  class="public-btn"
                  @click="toggleVisibility"
                >
                  <q-icon name="public" size="18px" class="q-mr-xs" />
                  <span>{{ visibility === 'public' ? 'Public' : 'Private' }}</span>
                </q-btn>

                <q-btn
                  icon="send"
                  flat
                  round
                  dense
                  size="sm"
                  class="submit-btn q-ml-sm"
                  :loading="isGenerating"
                  :disable="!projectPrompt.trim()"
                  @click="handleSubmit"
                />
              </template>
            </q-input>

            <!-- Input Footer with Features -->
            <div class="input-footer">
              <div class="input-features">
                <div class="feature-item">
                  <q-icon name="flash_on" size="14px" />
                  <span>Instant Generation</span>
                </div>
                <div class="feature-item">
                  <q-icon name="code" size="14px" />
                  <span>Code & Design</span>
                </div>
                <div class="feature-item">
                  <q-icon name="devices" size="14px" />
                  <span>Multi-Platform</span>
                </div>
              </div>
              <div class="input-hint">
                <span>Press <kbd>⌘ + Enter</kbd> to generate • <kbd>Shift + Enter</kbd> for new line</span>
              </div>
            </div>
        </div>
      </div>
    </div>

    <!-- Workspace Section -->
    <div class="workspace-section">
      <div class="workspace-header">
        <h2 class="workspace-title">{{ userName }}'s Flowy Workspace</h2>

        <!-- Workspace Controls -->
        <div class="workspace-controls">
          <q-input
            v-model="searchQuery"
            placeholder="Search projects..."
            dense
            outlined
            class="search-input"
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>

          <q-select
            v-model="sortBy"
            :options="sortOptions"
            label="Last edited"
            dense
            outlined
            emit-value
            map-options
            class="sort-select"
          />

          <q-select
            v-model="filterBy"
            :options="filterOptions"
            label="All creators"
            dense
            outlined
            emit-value
            map-options
            class="filter-select"
          />

          <q-btn
            flat
            no-caps
            label="View All"
            color="primary"
            class="view-all-btn"
          />
        </div>
      </div>

      <!-- Projects Grid -->
      <div class="projects-grid">
        <div
          v-for="project in filteredProjects"
          :key="project.id"
          class="project-card"
          @click="openProject(project)"
        >
          <div class="project-preview">
            <img
              :src="project.preview"
              :alt="project.name"
              class="project-image"
              @error="handleImageError"
            />
            <div class="project-overlay">
              <q-btn
                round
                icon="play_arrow"
                color="primary"
                class="play-btn"
                @click.stop="previewProject(project)"
              />
            </div>
          </div>

          <div class="project-info">
            <div class="project-header">
              <h3 class="project-name">{{ project.name }}</h3>
              <q-chip
                :color="project.type === 'design' ? 'purple' : 'blue'"
                text-color="white"
                size="sm"
                class="project-type"
              >
                {{ project.type === 'design' ? 'Design' : 'CodeGen' }}
              </q-chip>
            </div>
            <p class="project-description">{{ project.description }}</p>
            <div class="project-meta">
              <span class="project-date">{{ formatDate(project.updatedAt) }}</span>
              <div class="project-actions">
                <q-btn
                  flat
                  round
                  icon="more_vert"
                  size="sm"
                  @click.stop="showProjectMenu(project, $event)"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- New Project Card -->
        <div class="project-card new-project-card" @click="createNewProject">
          <div class="new-project-content">
            <q-icon name="add" size="48px" color="grey-5" />
            <h3 class="new-project-title">New Project</h3>
            <p class="new-project-subtitle">Start building something amazing</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Project Menu -->
    <q-menu
      v-if="menuTarget"
      v-model="showMenu"
      :target="menuTarget"
      anchor="bottom right"
      self="top right"
      @hide="hideMenu"
      no-parent-event
    >
      <q-list dense>
        <q-item clickable @click="duplicateProject">
          <q-item-section avatar>
            <q-icon name="content_copy" />
          </q-item-section>
          <q-item-section>Duplicate</q-item-section>
        </q-item>
        <q-item clickable @click="shareProject">
          <q-item-section avatar>
            <q-icon name="share" />
          </q-item-section>
          <q-item-section>Share</q-item-section>
        </q-item>
        <q-item clickable @click="renameProject">
          <q-item-section avatar>
            <q-icon name="edit" />
          </q-item-section>
          <q-item-section>Rename</q-item-section>
        </q-item>
        <q-separator />
        <q-item clickable @click="deleteProject" class="text-negative">
          <q-item-section avatar>
            <q-icon name="delete" />
          </q-item-section>
          <q-item-section>Delete</q-item-section>
        </q-item>
      </q-list>
    </q-menu>

    <!-- New Project Dialog -->
    <q-dialog v-model="showNewProjectDialog">
      <q-card class="new-project-dialog">
        <q-card-section>
          <div class="text-h6">Create New Project</div>
        </q-card-section>

        <q-card-section>
          <q-input
            v-model="newProject.name"
            label="Project Name"
            outlined
            class="q-mb-md"
          />

          <q-input
            v-model="newProject.description"
            label="Description"
            outlined
            type="textarea"
            rows="3"
            class="q-mb-md"
          />

          <q-select
            v-model="newProject.type"
            :options="projectTypeOptions"
            label="Project Type"
            outlined
            emit-value
            map-options
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat label="Cancel" @click="showNewProjectDialog = false" />
          <q-btn
            color="primary"
            label="Create"
            @click="confirmCreateProject"
            :disable="!newProject.name.trim()"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

interface Project {
  id: string;
  name: string;
  description: string;
  type: 'design' | 'codegen';
  preview: string;
  createdAt: Date;
  updatedAt: Date;
}

const $q = useQuasar();
const { t } = useI18n({ useScope: 'global' });
const $router = useRouter();

// Reactive data
const projectPrompt = ref('');
const searchQuery = ref('');
const viewMode = ref('workspace');
const sortBy = ref('last_edited');
const filterBy = ref('all');
const showMenu = ref(false);
const menuTarget = ref<HTMLElement | null>(null);
const selectedProject = ref<Project | null>(null);
const showNewProjectDialog = ref(false);
const visibility = ref('public');
const isGenerating = ref(false);
const inputFocused = ref(false);

// User info
const userName = ref('Houssem');

// New project form
const newProject = ref({
  name: '',
  description: '',
  type: 'design' as 'design' | 'codegen'
});

// Options
const sortOptions = [
  { label: 'Last edited', value: 'last_edited' },
  { label: 'Name', value: 'name' },
  { label: 'Created date', value: 'created' }
];

const filterOptions = [
  { label: 'All creators', value: 'all' },
  { label: 'My projects', value: 'mine' },
  { label: 'Shared with me', value: 'shared' }
];

const projectTypeOptions = [
  { label: 'Design', value: 'design' },
  { label: 'CodeGen', value: 'codegen' }
];

// Mock projects data
const projects = ref<Project[]>([
  {
    id: '1',
    name: 'E-commerce Dashboard',
    description: 'Modern dashboard for online store management',
    type: 'design',
    preview: 'https://picsum.photos/400/300?random=1',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-20')
  },
  {
    id: '2',
    name: 'Task Management App',
    description: 'Collaborative task tracking application',
    type: 'codegen',
    preview: 'https://picsum.photos/400/300?random=2',
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-18')
  },
  {
    id: '3',
    name: 'Landing Page',
    description: 'Marketing landing page for SaaS product',
    type: 'design',
    preview: 'https://picsum.photos/400/300?random=3',
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-16')
  },
  {
    id: '4',
    name: 'Chat Application',
    description: 'Real-time messaging platform',
    type: 'codegen',
    preview: 'https://picsum.photos/400/300?random=4',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-14')
  }
]);

// Computed properties
const filteredProjects = computed(() => {
  let filtered = [...projects.value];

  // Apply search filter
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(project =>
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query)
    );
  }

  // Apply sorting
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'created':
        return b.createdAt.getTime() - a.createdAt.getTime();
      case 'last_edited':
      default:
        return b.updatedAt.getTime() - a.updatedAt.getTime();
    }
  });

  return filtered;
});

// Methods
const handleSubmit = () => {
  if (!projectPrompt.value.trim()) return;

  isGenerating.value = true;

  // Handle project creation from prompt
  $q.notify({
    type: 'positive',
    message: 'Creating project from prompt...',
    position: 'top'
  });

  // Simulate AI generation
  setTimeout(() => {
    isGenerating.value = false;

    // Create a new project and navigate to it
    const newProjectId = Date.now().toString();
    const project: Project = {
      id: newProjectId,
      name: projectPrompt.value.substring(0, 50) + (projectPrompt.value.length > 50 ? '...' : ''),
      description: projectPrompt.value,
      type: 'design',
      preview: `https://picsum.photos/400/300?random=${Math.floor(Math.random() * 100)}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    projects.value.unshift(project);

    // Navigate to project page
    $router.push(`/project/${newProjectId}`);

    projectPrompt.value = '';
  }, 2000);
};

const handleNewLine = () => {
  // Allow new line with Shift+Enter
  projectPrompt.value += '\n';
};

const openProject = (project: Project) => {
  $q.notify({
    type: 'info',
    message: `Opening ${project.name}...`,
    position: 'top'
  });

  // Navigate to project page
  $router.push(`/project/${project.id}`);
};

const previewProject = (project: Project) => {
  $q.notify({
    type: 'info',
    message: `Previewing ${project.name}...`,
    position: 'top'
  });
  // TODO: Open project preview
};

const showProjectMenu = (project: Project, event: Event) => {
  // Prevent menu from showing if no valid target
  if (!event.target) return;

  selectedProject.value = project;
  menuTarget.value = event.target as HTMLElement;
  showMenu.value = true;
};

const hideMenu = () => {
  showMenu.value = false;
  menuTarget.value = null;
  selectedProject.value = null;
};



// Input interaction methods
const onInputFocus = () => {
  inputFocused.value = true;
};

const onInputBlur = () => {
  inputFocused.value = false;
};

// Toggle visibility method
const toggleVisibility = () => {
  visibility.value = visibility.value === 'public' ? 'private' : 'public';
};

// Particle animation method
const getParticleStyle = (index: number) => {
  const delay = index * 0.2;
  const duration = 3 + (index % 3);
  const size = 2 + (index % 4);
  const left = (index * 7) % 100;
  const top = (index * 11) % 100;

  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`
  };
};

const createNewProject = () => {
  showNewProjectDialog.value = true;
};

const confirmCreateProject = () => {
  const project: Project = {
    id: Date.now().toString(),
    name: newProject.value.name,
    description: newProject.value.description,
    type: newProject.value.type,
    preview: `https://picsum.photos/400/300?random=${Math.floor(Math.random() * 100)}`,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  projects.value.unshift(project);

  // Reset form
  newProject.value = {
    name: '',
    description: '',
    type: 'design'
  };

  showNewProjectDialog.value = false;

  $q.notify({
    type: 'positive',
    message: 'Project created successfully!',
    position: 'top'
  });
};

const duplicateProject = () => {
  if (!selectedProject.value) return;

  const duplicate: Project = {
    ...selectedProject.value,
    id: Date.now().toString(),
    name: `${selectedProject.value.name} (Copy)`,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  projects.value.unshift(duplicate);
  hideMenu();

  $q.notify({
    type: 'positive',
    message: 'Project duplicated successfully!',
    position: 'top'
  });
};

const shareProject = () => {
  if (!selectedProject.value) return;

  hideMenu();
  $q.notify({
    type: 'info',
    message: 'Share functionality coming soon!',
    position: 'top'
  });
};

const renameProject = () => {
  if (!selectedProject.value) return;

  hideMenu();

  $q.dialog({
    title: 'Rename Project',
    message: 'Enter new project name:',
    prompt: {
      model: selectedProject.value.name,
      type: 'text'
    },
    cancel: true,
    persistent: true
  }).onOk((newName: string) => {
    if (selectedProject.value && newName.trim()) {
      selectedProject.value.name = newName.trim();
      selectedProject.value.updatedAt = new Date();

      $q.notify({
        type: 'positive',
        message: 'Project renamed successfully!',
        position: 'top'
      });
    }
  });
};

const deleteProject = () => {
  if (!selectedProject.value) return;

  hideMenu();

  $q.dialog({
    title: 'Delete Project',
    message: `Are you sure you want to delete "${selectedProject.value.name}"?`,
    cancel: true,
    persistent: true,
    color: 'negative'
  }).onOk(() => {
    if (selectedProject.value) {
      const index = projects.value.findIndex(p => p.id === selectedProject.value!.id);
      if (index > -1) {
        projects.value.splice(index, 1);

        $q.notify({
          type: 'positive',
          message: 'Project deleted successfully!',
          position: 'top'
        });
      }
    }
  });
};

const formatDate = (date: Date) => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString();
  }
};

const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement;
  img.src = 'https://via.placeholder.com/400x300/f5f5f5/999999?text=Preview';
};

onMounted(() => {
  // Initialize dashboard
});
</script>

<style lang="scss" scoped>
.dashboard-page {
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

  .search-icon {
    color: #a1a1a6;
    margin-right: 16px;
    font-size: 20px;
    transition: all 0.3s ease;
  }

  .elegant-search-input {
    flex: 1;

    .q-field__control {
      min-height: auto;
      padding: 0;
      background: transparent;
      border: none;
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
        color: #8e8e93;

        .body--dark & {
          color: #8e8e93;
        }
      }
    }
  }

  &:hover {
    transform: translateY(-2px) scale(1.01);

    .search-icon {
      color: #424245;
      transform: scale(1.1);
    }
  }

  &:focus-within {
    transform: translateY(-2px) scale(1.01);
    border-color: rgba(0, 122, 255, 0.4);
    box-shadow:
      0 0 0 4px rgba(0, 122, 255, 0.08),
      0 8px 32px rgba(0, 122, 255, 0.12),
      0 24px 96px rgba(0, 122, 255, 0.04);

    .search-icon {
      color: #007aff;
    }
  }

  .body--dark & {
    background: rgba(28, 28, 30, 0.95);
    border: 2px solid rgba(84, 84, 88, 0.6);

    &:focus-within {
      border-color: rgba(10, 132, 255, 0.6);
      box-shadow:
        0 0 0 4px rgba(10, 132, 255, 0.15),
        0 8px 32px rgba(10, 132, 255, 0.2),
        0 24px 96px rgba(10, 132, 255, 0.08);
    }
  }
}

.quick-actions-section {
  padding: 0 40px;
  @media (max-width: 768px) {
    padding: 0 20px;
  }
}

.actions-content {
  max-width: 1200px;
  margin: 0 auto;
}

.action-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);

  .body--dark & {
    background: rgba(28, 28, 30, 0.9);
  }
}


.workspace-section {
  background: #f1f5f9;
  min-height: 60vh;
  padding: 2rem;
  border-radius: 24px 24px 0 0;
  margin-top: -2rem;

  .workspace-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    flex-wrap: wrap;
    gap: 1rem;

    .workspace-title {
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', system-ui, sans-serif;
      font-size: 1.75rem;
      font-weight: 650;
      color: #1d1d1f;
      margin: 0;
      letter-spacing: -0.025em;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;

      .body--dark & {
        color: #f5f5f7;
      }
    }

    .workspace-controls {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;

      .search-input {
        min-width: 200px;
      }

      .sort-select,
      .filter-select {
        min-width: 140px;
      }

      .view-all-btn {
        font-weight: 500;
      }
    }
  }
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.project-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  }

  .project-preview {
    position: relative;
    height: 200px;
    overflow: hidden;

    .project-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.3s ease;
    }

    .project-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.3s ease;

      .play-btn {
        transform: scale(0.8);
        transition: transform 0.3s ease;
      }
    }

    &:hover {
      .project-image {
        transform: scale(1.05);
      }

      .project-overlay {
        opacity: 1;

        .play-btn {
          transform: scale(1);
        }
      }
    }
  }

  .project-info {
    padding: 1.25rem;

    .project-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 0.5rem;

      .project-name {
        font-size: 1.1rem;
        font-weight: 600;
        color: #2c3e50;
        margin: 0;
        flex: 1;
      }

      .project-type {
        margin-left: 0.5rem;
      }
    }

    .project-description {
      color: #6c757d;
      font-size: 0.9rem;
      line-height: 1.4;
      margin-bottom: 1rem;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .project-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .project-date {
        color: #6c757d;
        font-size: 0.85rem;
      }
    }
  }
}

.new-project-card {
  border: 2px dashed #dee2e6;
  background: #f8f9fa;

  &:hover {
    border-color: var(--q-primary);
    background: #e3f2fd;
  }

  .new-project-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 300px;
    padding: 2rem;
    text-align: center;

    .new-project-title {
      font-size: 1.25rem;
      font-weight: 600;
      color: #495057;
      margin: 1rem 0 0.5rem;
    }

    .new-project-subtitle {
      color: #6c757d;
      font-size: 0.9rem;
      margin: 0;
    }
  }
}

.new-project-dialog {
  min-width: 400px;

  @media (max-width: 768px) {
    min-width: 90vw;
  }
}

// Dark mode support
.body--dark {
  .workspace-section {
    background: #1e1e1e;
    color: white;

    .workspace-title {
      color: white;
    }
  }

  .project-card {
    background: #2d2d2d;

    .project-info {
      .project-name {
        color: white;
      }
    }
  }

  .new-project-card {
    background: #2d2d2d;
    border-color: #404040;

    &:hover {
      background: #3d3d3d;
    }

    .new-project-content {
      .new-project-title {
        color: white;
      }
    }
  }
}

// Premium Animations
@keyframes float {
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  33% { transform: translateY(-10px) rotate(120deg); }
  66% { transform: translateY(5px) rotate(240deg); }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 0.7; }
  50% { transform: scale(1.05); opacity: 1; }
}

@keyframes pulse-green {
  0%, 100% { box-shadow: 0 0 8px rgba(167, 243, 208, 0.4); }
  50% { box-shadow: 0 0 15px rgba(110, 231, 183, 0.6); }
}

@keyframes glow {
  0% { box-shadow: 0 4px 20px rgba(107, 33, 168, 0.2); }
  100% { box-shadow: 0 4px 30px rgba(124, 58, 237, 0.3); }
}

/* Dark theme adjustments for custom input */
.body--dark .custom-input :deep(.q-field__control) {
  background: linear-gradient(135deg, #4a4a4a 0%, #2a2a2a 100%);
}

@keyframes heartbeat {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

// Responsive Design Enhancements
@media (max-width: 1024px) {
  .hero-section {
    padding: 2rem 1.5rem 6rem;

    .hero-content {
      max-width: 100%;
    }

    .input-section .input-container {
      max-width: 100%;
    }
  }
}

@media (max-width: 768px) {
  .hero-section {
    .bg-glow {
      width: 500px;
      height: 500px;
    }

    .premium-badge {
      margin-bottom: 1.5rem;
    }

    .title-container .hero-title {
      font-size: 2.8rem;
    }

    .hero-subtitle {
      font-size: 1.2rem;
      margin-bottom: 3rem;
    }

    .input-section {
      .input-container {
        max-width: 95%;
      }

      .input-header {
        flex-direction: column;
        gap: 1rem;
        text-align: center;
      }

            .main-input :deep(.q-field__control) {
        min-height: 55px;
      }

      .main-input :deep(.q-field__native) {
        font-size: 1rem;
        padding: 14px 20px;
      }

      .input-controls {
        flex-wrap: wrap;
        justify-content: center;
        gap: 12px;
        margin-left: 0;
      }

      .input-footer {
        margin-top: 1.5rem;
        gap: 1.5rem;
      }
    }
  }
}

@media (max-width: 480px) {
  .hero-section {
    padding: 1.5rem 1rem 4rem;

    .title-container .hero-title {
      font-size: 2.2rem;
    }

    .hero-subtitle {
      font-size: 1rem;

      .subtitle-accent {
        font-size: 0.9rem;
      }
    }

    .input-section {
      .input-container {
        max-width: 100%;
        padding: 0 0.5rem;
      }

            .main-input :deep(.q-field__control) {
        min-height: 50px;
      }

      .main-input :deep(.q-field__native) {
        font-size: 0.95rem;
        padding: 12px 16px;
      }

      .input-controls {
        gap: 8px;

        .submit-btn {
          min-width: 36px;
          min-height: 36px;
        }

        .visibility-btn {
          font-size: 0.8rem;
          padding: 6px 12px;
        }
      }

      .input-features {
        .feature-item {
          font-size: 0.8rem;
        }
      }

      .input-footer {
        gap: 1rem;
      }
    }
  }
}
</style>