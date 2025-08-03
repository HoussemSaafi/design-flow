<template>
  <q-layout view="hHh lpR fFf" class="project-layout">
    <!-- Main Content -->
    <q-page-container class="project-container">
      <q-page class="project-page">
        <q-splitter
          v-model="splitterModel"
          :limits="[20, 80]"
          class="project-splitter"
        >
          <template v-slot:before>
            <!-- Left Panel - Chat -->
            <div class="chat-panel">
              <!-- Chat Header -->
              <div class="chat-header q-pa-md">
                <div class="text-subtitle1 q-mb-sm text-bolt-elements-textPrimary">{{ currentProject }}</div>
                <div class="text-caption text-bolt-elements-textSecondary">{{ thinkingStatus }}</div>
              </div>

              <!-- Chat Messages -->
              <q-scroll-area class="chat-messages">
                <div class="q-pa-md">
                  <div v-for="(message, index) in messages" :key="index" class="message-item q-mb-md">
                <!-- User Message -->
                <div v-if="message.type === 'user'" class="user-message">
                  <div class="message-content bg-accent-500/20 border-accent-500/30 text-bolt-elements-textPrimary q-pa-md rounded-borders" style="border: 1px solid var(--bolt-elements-borderColor);">
                    {{ message.content }}
                    <!-- Image attachments -->
                    <div v-if="message.images && message.images.length" class="q-mt-sm">
                      <q-img
                        v-for="(image, imgIndex) in message.images"
                        :key="imgIndex"
                        :src="image"
                        class="attached-image q-mb-sm"
                        style="max-width: 200px; border-radius: 8px;"
                      />
                    </div>
                  </div>
                </div>

                <!-- AI Message -->
                <div v-else-if="message.type === 'ai'" class="ai-message">
                  <div class="message-content bg-bolt-elements-background-depth-1 text-bolt-elements-textPrimary q-pa-md rounded-borders border-bolt-elements-borderColor" style="border: 1px solid var(--bolt-elements-borderColor);">
                    <div v-html="formatMarkdown(message.content || '')"></div>
                  </div>
                </div>

                <!-- Action Checklist Card -->
                <div v-else-if="message.type === 'checklist'" class="checklist-card">
                  <q-card class="bg-bolt-elements-background-depth-1 border-bolt-elements-borderColor" style="border: 1px solid var(--bolt-elements-borderColor);">
                    <q-card-section>
                      <div class="text-subtitle2 q-mb-md flex items-center text-bolt-elements-textPrimary">
                        <q-icon name="task_alt" class="q-mr-sm text-accent-500" />
                        {{ message.title }}
                      </div>
                      <div class="checklist-items">
                        <div
                          v-for="(item, idx) in message.items"
                          :key="idx"
                          class="checklist-item q-mb-sm flex items-center"
                        >
                          <q-icon
                            :name="item.completed ? 'check_circle' : 'radio_button_unchecked'"
                            :class="item.completed ? 'text-green-500' : 'text-bolt-elements-textTertiary'"
                            class="q-mr-sm"
                          />
                          <span :class="item.completed ? 'text-green-500' : 'text-bolt-elements-textPrimary'">
                            {{ item.text }}
                          </span>
                          <q-spinner
                            v-if="item.loading"
                            color="var(--bolt-accent-500)"
                            size="16px"
                            class="q-ml-sm"
                          />
                        </div>
                      </div>
                    </q-card-section>
                  </q-card>
                </div>
              </div>
            </div>
          </q-scroll-area>

          <!-- Chat Input -->
          <div class="chat-input-container q-pa-md">
            <q-input
              v-model="inputMessage"
              placeholder="How can Flowy help you today?"
              filled
              dense
              autogrow
              :min-rows="1"
              :max-rows="6"
              class="bolt-input chat-input"
              color="var(--bolt-accent-500)"
              input-class="text-bolt-elements-textPrimary"
              @keydown.enter.prevent="sendMessage"
              style="max-height: 200px; background-color: var(--bolt-elements-background-depth-1); border: 1px solid var(--bolt-elements-borderColor);"
            >
              <template v-slot:prepend>
                <q-btn
                  icon="attach_file"
                  flat
                  round
                  dense
                  size="sm"
                  class="text-bolt-elements-textTertiary bolt-button"
                  @click="attachFile"
                />
              </template>

              <template v-slot:append>
                <q-btn
                  icon="send"
                  flat
                  round
                  dense
                  size="sm"
                  class="text-accent-500 bolt-button-primary"
                  @click="sendMessage"
                  :disable="!inputMessage.trim()"
                />
              </template>
            </q-input>
              </div>
            </div>
          </template>

          <template v-slot:after>
            <!-- Right Panel - Canvas -->
            <div class="canvas-panel">
          <!-- Canvas Header -->
                      <div class="canvas-header q-pa-sm">
            <q-tabs
              v-model="activeTab"
              dense
              class="text-bolt-elements-textSecondary"
              active-color="var(--bolt-accent-500)"
              indicator-color="var(--bolt-accent-500)"
            >
              <q-tab name="code" label="Code" icon="code" class="bolt-button" />
              <q-tab name="preview" label="Preview" icon="visibility" class="bolt-button" />
            </q-tabs>
          </div>

          <!-- Canvas Content -->
          <q-tab-panels v-model="activeTab" animated class="canvas-content">
            <!-- Code Panel -->
            <q-tab-panel name="code" class="q-pa-none code-panel">
              <q-splitter
                v-model="verticalSplitterModel"
                horizontal
                :limits="[30, 90]"
                class="code-splitter"
              >
                <template v-slot:before>
                  <q-splitter
                    v-model="fileSplitterModel"
                    :limits="[15, 50]"
                    class="file-splitter"
                  >
                    <template v-slot:before>
                      <!-- File Explorer -->
                      <div class="file-explorer">
                        <div class="file-explorer-header q-pa-sm text-caption">
                          <q-icon name="folder" class="q-mr-xs text-bolt-elements-textSecondary" />
                          <span class="text-bolt-elements-textSecondary">Files</span>
                        </div>
                        <q-scroll-area class="file-explorer-scroll">
                          <q-tree
                            :nodes="fileTree"
                            node-key="id"
                            selected-color="var(--bolt-accent-500)"
                            :selected="selectedFile"
                            @update:selected="openFile"
                            class="file-tree text-bolt-elements-textPrimary"
                          />
                        </q-scroll-area>
                      </div>
                    </template>

                    <template v-slot:after>
                      <!-- Code Editor -->
                      <div class="code-editor-container">
                        <div class="editor-tabs q-pa-xs">
                          <q-chip
                            v-for="tab in openTabs"
                            :key="tab.id"
                            :selected="tab.id === selectedFile"
                            clickable
                            removable
                            @click="selectTab(tab.id)"
                            @remove="closeTab(tab.id)"
                            class="text-white"
                            color="grey-8"
                            text-color="white"
                          >
                            <q-icon :name="getFileIcon(tab.name)" class="q-mr-xs" />
                            {{ tab.name }}
                          </q-chip>
                        </div>

                        <div class="code-editor">
                          <div v-if="selectedFileContent" class="full-height">
                            <pre class="code-content"><code v-html="highlightCode(selectedFileContent)"></code></pre>
                          </div>
                          <div v-else class="flex flex-center full-height text-grey-5">
                            <div class="text-center">
                              <q-icon name="code" size="48px" class="q-mb-md" />
                              <div>Select a file to view its content</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </template>
                  </q-splitter>
                </template>

                <template v-slot:after>
                  <!-- Terminal -->
                  <div class="terminal-container">
                    <div class="terminal-header q-pa-xs text-caption flex items-center">
                      <q-icon name="terminal" class="q-mr-xs" />
                      Terminal
                      <q-space />
                      <q-btn flat dense size="sm" icon="clear" @click="clearTerminal" />
                    </div>
                    <q-scroll-area class="terminal-content">
                      <div class="q-pa-sm">
                        <div v-for="(line, index) in terminalOutput" :key="index" class="terminal-line">
                          <span style="color: var(--bolt-string);">$ </span>
                          <span>{{ line }}</span>
                        </div>
                        <div class="terminal-input flex items-center">
                          <span style="color: var(--bolt-string);" class="q-mr-xs">$</span>
                          <input
                            v-model="terminalInput"
                            @keydown.enter="executeCommand"
                            class="terminal-input-field"
                            placeholder="Type a command..."
                          />
                        </div>
                      </div>
                    </q-scroll-area>
                  </div>
                </template>
              </q-splitter>
            </q-tab-panel>

            <!-- Preview Panel -->
            <q-tab-panel name="preview" class="q-pa-none preview-panel">
              <div class="preview-container bg-white">
                <div v-if="previewUrl" class="full-height">
                  <iframe
                    :src="previewUrl"
                    frameborder="0"
                    class="full-width full-height"
                    style="border: none;"
                  ></iframe>
                </div>
                <div v-else class="flex flex-center full-height text-grey-6">
                  <div class="text-center">
                    <q-icon name="preview" size="64px" class="q-mb-md" />
                    <div class="text-h6 q-mb-sm">Your preview will appear here</div>
                    <div class="text-body2">Run your application to see the live preview</div>
                  </div>
                </div>
              </div>
            </q-tab-panel>
          </q-tab-panels>
            </div>
          </template>
        </q-splitter>
      </q-page>
    </q-page-container>

    <!-- File Upload Dialog -->
    <input
      ref="fileInput"
      type="file"
      multiple
      accept="image/*"
      style="display: none"
      @change="handleFileUpload"
    />
  </q-layout>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

// Message interface
interface Message {
  type: string
  content?: string
  title?: string
  items?: Array<{ text: string; completed: boolean; loading: boolean }>
  images?: string[]
}

// State
const activeTab = ref('code')
const inputMessage = ref('')
const selectedFile = ref('src/components/Header.tsx')
const terminalInput = ref('')
const previewUrl = ref('')
const currentProject = ref('generate an airbnb clone for me')
const thinkingStatus = ref('Thought for 8s')
const fileInput = ref<HTMLInputElement>()

// Theme management
const isDarkTheme = ref(true)

// Splitter models for resizable panels
const splitterModel = ref(40) // Main chat/canvas splitter (40% chat, 60% canvas)
const fileSplitterModel = ref(25) // File explorer/editor splitter (25% files, 75% editor)
const verticalSplitterModel = ref(70) // Editor/terminal splitter (70% editor, 30% terminal)

// File system mock data
const fileTree = ref([
  {
    id: '.bolt',
    label: '.bolt',
    icon: 'folder',
    children: []
  },
  {
    id: 'src',
    label: 'src',
    icon: 'folder',
    expandable: true,
    expanded: true,
    children: [
      {
        id: 'src/components',
        label: 'components',
        icon: 'folder',
        expandable: true,
        expanded: true,
        children: [
          { id: 'src/components/Header.tsx', label: 'Header.tsx', icon: 'code' }
        ]
      },
      {
        id: 'src/data',
        label: 'data',
        icon: 'folder',
        children: [
          { id: 'src/data/properties.ts', label: 'properties.ts', icon: 'code' }
        ]
      },
      {
        id: 'src/types',
        label: 'types',
        icon: 'folder',
        children: [
          { id: 'src/types/Property.ts', label: 'Property.ts', icon: 'code' }
        ]
      },
      { id: 'src/App.tsx', label: 'App.tsx', icon: 'code' },
      { id: 'src/index.css', label: 'index.css', icon: 'style' },
      { id: 'src/main.tsx', label: 'main.tsx', icon: 'code' },
      { id: 'src/vite-env.d.ts', label: 'vite-env.d.ts', icon: 'code' }
    ]
  },
  { id: '.gitignore', label: '.gitignore', icon: 'description' },
  { id: 'eslint.config.js', label: 'eslint.config.js', icon: 'code' },
  { id: 'index.html', label: 'index.html', icon: 'html' },
  { id: 'package-lock.json', label: 'package-lock.json', icon: 'description' },
  { id: 'package.json', label: 'package.json', icon: 'description' },
  { id: 'postcss.config.js', label: 'postcss.config.js', icon: 'code' },
  { id: 'tailwind.config.js', label: 'tailwind.config.js', icon: 'code' },
  { id: 'tsconfig.app.json', label: 'tsconfig.app.json', icon: 'code' },
  { id: 'tsconfig.json', label: 'tsconfig.json', icon: 'code' },
  { id: 'tsconfig.node.json', label: 'tsconfig.node.json', icon: 'code' }
])

const openTabs = ref([
  { id: 'src/components/Header.tsx', name: 'Header.tsx' }
])

const messages = ref<Message[]>([
  {
    type: 'user',
    content: 'generate an airbnb clone for me'
  },
  {
    type: 'ai',
    content: "Based on your requirements, I'll create a beautiful, fully-featured Airbnb clone with a modern interface, property listings, search functionality, and detailed property views. We'll focus on creating a production-worthy experience with excellent design and user interactions.\n\n**Core Features:**\n\n• Modern header with prominent search functionality\n• Grid-based property listings with high-quality images\n• Detailed property modal with image carousel and booking\n• Advanced filtering by price, property type, and amenities\n• Responsive design that works perfectly on all devices"
  },
  {
    type: 'checklist',
    title: 'Airbnb Clone Application',
    items: [
      { text: 'Create initial files', completed: true, loading: false },
      { text: 'Install dependencies', completed: true, loading: false },
      { text: 'Create src/types/Property.ts', completed: true, loading: false },
      { text: 'Create src/data/properties.ts', completed: false, loading: true },
      { text: 'Create src/components/Header.tsx', completed: false, loading: false }
    ]
  }
])

const terminalOutput = ref([
  'npm install',
  'added 274 packages in 2s',
  '65 packages are looking for funding',
  'run `npm fund` for details'
])

// File content mock
const fileContents: Record<string, string> = {
  'src/components/Header.tsx': `import React, { useState } from 'react';
import { Search, Menu, User, Globe } from 'lucide-react';

interface HeaderProps {
  onSearch: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onSearch }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <div className="text-2xl font-bold text-[#FF385C] cursor-pointer">
              airbnb
            </div>
          </div>

          {/* Search Bar -- Desktop */}
          <div className="hidden md:flex flex-1 max-w-2xl mx-8">
            <form onSubmit={handleSearch} className="w-full">
              <div className="relative flex items-center bg-white border border-gray-300 rounded-full shadow-sm">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Where are you going?"
                  className="flex-1 px-6 py-3 text-sm placeholder-gray-500 bg-transparent border-0 rounded-l-full focus:outline-none focus:ring-0"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center w-12 h-12 bg-[#FF385C] text-white rounded-full hover:bg-[#E31C5F] transition-colors"
                >
                  <Search size={16} />
                </button>
              </div>
            </form>
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            <button className="hidden md:block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
              Become a Host
            </button>

            <button className="p-3 text-gray-700 hover:bg-gray-100 rounded-full transition-colors">
              <Globe size={16} />
            </button>

            <div className="relative">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center space-x-2 p-2 border border-gray-300 rounded-full hover:shadow-md transition-shadow"
              >
                <Menu size={16} />
                <User size={20} className="text-gray-500" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};`
}

// Computed
const selectedFileContent = computed(() => {
  return fileContents[selectedFile.value] || ''
})

// Methods
const sendMessage = () => {
  if (inputMessage.value.trim()) {
    messages.value.push({
      type: 'user',
      content: inputMessage.value
    })
    inputMessage.value = ''

    // Simulate AI response
    setTimeout(() => {
      messages.value.push({
        type: 'ai',
        content: 'I understand your request. Let me work on that for you.'
      })
    }, 1000)
  }
}

const attachFile = () => {
  fileInput.value?.click()
}

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files

  if (files && files.length > 0) {
    const imageUrls: string[] = []

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onload = (e) => {
          imageUrls.push(e.target?.result as string)

          // If this is the last file, add the message
          if (imageUrls.length === files.length) {
            messages.value.push({
              type: 'user',
              content: 'I\'ve attached some images for reference.',
              images: imageUrls
            })
          }
        }
        reader.readAsDataURL(file)
      }
    })
  }

  // Reset file input
  target.value = ''
}

const openFile = (fileId: string) => {
  selectedFile.value = fileId
  const fileName = fileId.split('/').pop() || fileId

  if (!openTabs.value.find(tab => tab.id === fileId)) {
    openTabs.value.push({
      id: fileId,
      name: fileName
    })
  }
}

const selectTab = (tabId: string) => {
  selectedFile.value = tabId
}

const closeTab = (tabId: string) => {
  openTabs.value = openTabs.value.filter(tab => tab.id !== tabId)
  if (selectedFile.value === tabId && openTabs.value.length > 0) {
    selectedFile.value = openTabs.value[0].id
  }
}

const getFileIcon = (fileName: string) => {
  if (fileName.endsWith('.tsx') || fileName.endsWith('.ts')) return 'code'
  if (fileName.endsWith('.css')) return 'style'
  if (fileName.endsWith('.html')) return 'html'
  if (fileName.endsWith('.json')) return 'data_object'
  return 'description'
}

const executeCommand = () => {
  if (terminalInput.value.trim()) {
    terminalOutput.value.push(terminalInput.value)
    const command = terminalInput.value
    terminalInput.value = ''

    // Simulate command output
    setTimeout(() => {
      if (command.startsWith('npm')) {
        terminalOutput.value.push('✓ Command executed successfully')
      } else if (command === 'ls') {
        terminalOutput.value.push('src  package.json  tsconfig.json  index.html')
      } else {
        terminalOutput.value.push(`bash: ${command}: command not found`)
      }
    }, 500)
  }
}

const clearTerminal = () => {
  terminalOutput.value = []
}

const formatMarkdown = (text: string) => {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/•/g, '&bull;')
    .replace(/\n/g, '<br>')
}

const highlightCode = (code: string) => {
  // Bolt AI syntax highlighting
  return code
    .replace(/\b(import|export|const|let|var|function|class|interface|type|return|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|new|this|super|extends|implements|async|await)\b/g, '<span style="color: #8b5cf6;">$1</span>')
    .replace(/\b(React|useState|useEffect|FC|Component|Props|State)\b/g, '<span style="color: #f59e0b;">$1</span>')
    .replace(/\b([A-Z][a-zA-Z0-9]*)\s*(?=\()/g, '<span style="color: #3b82f6;">$1</span>')
    .replace(/\b([a-z][a-zA-Z0-9]*)\s*(?=\()/g, '<span style="color: #3b82f6;">$1</span>')
    .replace(/(\/\/.*$)/gm, '<span style="color: #6b7280;">$1</span>')
    .replace(/(\/\*[\s\S]*?\*\/)/g, '<span style="color: #6b7280;">$1</span>')
    .replace(/(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g, '<span style="color: #10b981;">$1$2$3</span>')
    .replace(/\b(\d+\.?\d*)\b/g, '<span style="color: #f97316;">$1</span>')
    .replace(/\b(true|false|null|undefined)\b/g, '<span style="color: #f97316;">$1</span>')
    .replace(/(<\/?[^>]+>)/g, '<span style="color: #ef4444;">$1</span>')
}

const toggleTheme = () => {
  isDarkTheme.value = !isDarkTheme.value
  // Apply theme to document
  if (isDarkTheme.value) {
    document.documentElement.setAttribute('data-theme', 'dark')
    document.body.classList.add('body--dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
    document.body.classList.remove('body--dark')
  }
}

const showHelp = () => {
  console.log('Help clicked')
}

const joinCommunity = () => {
  console.log('Community clicked')
}
</script>

<style scoped>
/* Bolt AI Theme Variables */
:root {
  --bolt-bg: #1a1a1a;           /* Main background */
  --bolt-bg-lighter: #2a2a2a;   /* Secondary backgrounds */
  --bolt-bg-panel: #1e1e1e;     /* Panel backgrounds */
  --bolt-bg-input: #333333;     /* Input field background */
  --bolt-fg: #e4e4e7;           /* Primary text */
  --bolt-fg-dim: #a1a1aa;       /* Secondary text */
  --bolt-comment: #6b7280;      /* Comments/placeholders */
  --bolt-keyword: #8b5cf6;      /* Code keywords (purple) */
  --bolt-string: #10b981;       /* Strings/terminal prompt (green) */
  --bolt-function: #3b82f6;     /* Functions/links (blue) */
  --bolt-variable: #f59e0b;     /* Variables (amber) */
  --bolt-number: #f97316;       /* Numbers/booleans (orange) */
  --bolt-error: #ef4444;        /* Errors/HTML tags (red) */
  --bolt-border: #404040;       /* Default borders */
  --bolt-border-light: #525252; /* Hover borders */
  --bolt-selection: #374151;    /* Selected items */
  --bolt-hover: #2d2d2d;        /* Hover backgrounds */
  --bolt-blue: #3b82f6;         /* Accent blue */
  --bolt-radius: 8px;           /* Small radius */
  --bolt-radius-lg: 12px;       /* Large radius */
}

.project-layout {
  background-color: var(--bolt-elements-background-depth-2);
  height: 100vh;
  overflow: hidden;
}

.project-container {
  height: 100vh !important;
  overflow: hidden;
  padding: 0 !important;
}

.project-splitter {
  height: 100%;
}

.project-splitter :deep(.q-splitter__panel) {
  overflow: hidden;
}

.project-splitter :deep(.q-splitter__separator) {
  width: 6px;
  background: var(--bolt-elements-borderColor);
  cursor: col-resize;
  position: relative;
  transition: all 0.15s ease;
}

.project-splitter :deep(.q-splitter__separator:hover) {
  background: var(--bolt-elements-borderColorActive);
}

.code-splitter {
  height: 100%;
}

.code-splitter :deep(.q-splitter__panel) {
  overflow: hidden;
}

.code-splitter :deep(.q-splitter__separator) {
  height: 4px;
  background: var(--bolt-elements-borderColor);
  cursor: row-resize;
  position: relative;
  transition: all 0.15s ease;
}

.code-splitter :deep(.q-splitter__separator:hover) {
  background: var(--bolt-elements-borderColorActive);
}

.file-splitter {
  height: 100%;
}

.file-splitter :deep(.q-splitter__panel) {
  overflow: hidden;
}

.file-splitter :deep(.q-splitter__separator) {
  width: 4px;
  background: var(--bolt-elements-borderColor);
  cursor: col-resize;
  position: relative;
  transition: all 0.15s ease;
}

.file-splitter :deep(.q-splitter__separator:hover) {
  background: var(--bolt-elements-borderColorActive);
}

.project-page {
  height: 100% !important;
  overflow: hidden;
  padding: 0 !important;
  margin: 0 !important;
}

.chat-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--bolt-elements-background-depth-2);
  border-right: 1px solid var(--bolt-elements-borderColor);
  overflow: hidden;
}

.chat-header {
  background-color: var(--bolt-elements-background-depth-1);
  border-bottom: 1px solid var(--bolt-elements-borderColor);
  flex-shrink: 0;
  padding: 0.75rem 1rem;
}

.chat-messages {
  flex: 1;
  overflow: hidden;
  background-color: var(--bolt-elements-background-depth-2);
}

.chat-input-container {
  flex-shrink: 0;
  background-color: var(--bolt-elements-background-depth-1);
  border-top: 1px solid var(--bolt-elements-borderColor);
}

.canvas-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--bolt-elements-background-depth-2);
  overflow: hidden;
}

.canvas-header {
  border-bottom: 1px solid var(--bolt-elements-borderColor);
  flex-shrink: 0;
  background-color: var(--bolt-elements-background-depth-1);
  padding: 0.75rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.canvas-content {
  flex: 1;
  overflow: hidden;
  height: 100%;
}

.code-panel {
  height: 100%;
  overflow: hidden;
}

.code-panel-content {
  height: 100%;
}

.preview-panel {
  height: 100%;
}

.preview-container {
  height: 100%;
}

.file-explorer {
  border-right: 1px solid var(--bolt-elements-borderColor);
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--bolt-elements-background-depth-2);
}

.file-explorer-header {
  border-bottom: 1px solid var(--bolt-elements-borderColor);
  flex-shrink: 0;
  background-color: var(--bolt-elements-background-depth-1);
  color: var(--bolt-elements-textSecondary);
  font-weight: 500;
  padding: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.file-explorer-scroll {
  flex: 1;
}

.code-editor-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.editor-tabs {
  border-bottom: 1px solid var(--bolt-elements-borderColor);
  min-height: 40px;
  flex-shrink: 0;
  background-color: var(--bolt-elements-background-depth-1);
  padding: 0.5rem;
}

.code-editor {
  flex: 1;
  overflow: auto;
  background-color: var(--bolt-elements-background-depth-1);
  color: var(--bolt-elements-textPrimary);
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.5;
}

.terminal-container {
  border-top: 1px solid var(--bolt-elements-borderColor);
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--bolt-elements-background-depth-2);
  color: var(--bolt-elements-textPrimary);
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
}

.terminal-header {
  border-bottom: 1px solid var(--bolt-elements-borderColor);
  flex-shrink: 0;
  background-color: var(--bolt-elements-background-depth-1);
  color: var(--bolt-elements-textPrimary);
  padding: 0.5rem 1rem;
  font-weight: 500;
}

.terminal-content {
  flex: 1;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'JetBrains Mono', monospace;
  font-size: 13px;
}

.chat-input {
  border-radius: 0.375rem;
}

.chat-input :deep(.q-field__control) {
  border-radius: 0.375rem;
  padding: 0.75rem 1rem;
  min-height: 60px;
  max-height: 200px;
  overflow-y: auto;
  background-color: var(--bolt-elements-background-depth-1);
  border: 1px solid var(--bolt-elements-borderColor);
  transition: all 0.15s ease;
}

.chat-input :deep(.q-field__control):focus-within {
  border-color: var(--bolt-elements-borderColorActive);
  box-shadow: 0 0 0 1px var(--bolt-elements-borderColorActive);
}

.chat-input :deep(.q-field__control::-webkit-scrollbar) {
  width: 6px;
}

.chat-input :deep(.q-field__control::-webkit-scrollbar-track) {
  background: var(--bolt-elements-background-depth-3);
  border-radius: 3px;
}

.chat-input :deep(.q-field__control::-webkit-scrollbar-thumb) {
  background: var(--bolt-elements-borderColor);
  border-radius: 3px;
}

.chat-input :deep(.q-field__control::-webkit-scrollbar-thumb:hover) {
  background: var(--bolt-elements-borderColorActive);
}

.chat-input :deep(.q-field__native) {
  color: var(--bolt-elements-textPrimary) !important;
  font-size: 16px;
  line-height: 1.5;
}

.chat-input :deep(.q-field__native::placeholder) {
  color: var(--bolt-elements-textTertiary);
}

.message-item {
  margin-bottom: 20px;
}

.user-message .message-content {
  margin-left: 15%;
  background-color: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

.ai-message .message-content {
  margin-right: 15%;
  background-color: var(--bolt-elements-background-depth-1);
  border: 1px solid var(--bolt-elements-borderColor);
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

.ai-message .message-content :deep(strong) {
  color: var(--bolt-accent-500);
  font-weight: 600;
}

.ai-message .message-content :deep(em) {
  color: var(--bolt-elements-textSecondary);
  font-style: italic;
}

.ai-message .message-content :deep(code) {
  background-color: var(--bolt-elements-background-depth-3);
  color: var(--bolt-elements-textPrimary);
  padding: 0.125rem 0.25rem;
  border-radius: 0.25rem;
  font-size: 0.875em;
}

.checklist-card {
  margin: 1.25rem 0;
  background-color: var(--bolt-elements-background-depth-1);
  border-radius: 0.75rem;
  border: 1px solid var(--bolt-elements-borderColor);
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

.checklist-item {
  transition: all 0.15s ease;
  padding: 0.25rem 0;
}

.checklist-item:hover {
  background-color: var(--bolt-elements-background-depth-3);
  border-radius: 0.25rem;
  margin: 0 -0.5rem;
  padding: 0.25rem 0.5rem;
}

.attached-image {
  border: 1px solid var(--bolt-elements-borderColor);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

.file-tree :deep(.q-tree__node-header) {
  color: var(--bolt-elements-textPrimary);
  padding: 0.375rem 0.75rem;
  margin: 0.125rem 0.5rem;
  border-radius: 0.375rem;
  transition: all 0.15s ease;
  font-size: 0.875rem;
}

.file-tree :deep(.q-tree__node-header:hover) {
  background-color: var(--bolt-elements-background-depth-3);
}

.file-tree :deep(.q-tree__node--selected .q-tree__node-header) {
  background-color: rgba(59, 130, 246, 0.2);
  color: var(--bolt-accent-500);
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.file-tree :deep(.q-tree__icon) {
  color: var(--bolt-elements-textSecondary);
}

.code-content {
  padding: 1.25rem;
  margin: 0;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', 'JetBrains Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
  color: var(--bolt-elements-textPrimary);
  background-color: var(--bolt-elements-background-depth-1);
  white-space: pre-wrap;
  word-wrap: break-word;
  border-radius: 0.375rem;
}



.terminal-line {
  margin-bottom: 0.25rem;
  color: var(--bolt-elements-textPrimary);
  font-family: inherit;
}

.terminal-input {
  margin-top: 0.5rem;
  padding: 0.5rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.terminal-input-field {
  background: transparent;
  border: none;
  color: var(--bolt-elements-textPrimary);
  flex: 1;
  outline: none;
  font-family: inherit;
  font-size: inherit;
}

.terminal-input-field::placeholder {
  color: var(--bolt-elements-textTertiary);
}

.preview-container {
  position: relative;
  background-color: var(--bolt-elements-background-depth-1);
  border-radius: 0.375rem;
  overflow: hidden;
}

/* Tab Styling */
.canvas-header :deep(.q-tab) {
  color: var(--bolt-elements-textSecondary);
  font-weight: 500;
  transition: all 0.15s ease;
}

.canvas-header :deep(.q-tab--active) {
  color: var(--bolt-accent-500);
}

.canvas-header :deep(.q-tabs__indicator) {
  background-color: var(--bolt-accent-500);
}

/* Workbench Transitions */
.workbench-container {
  transition: left 200ms cubic-bezier(0.4, 0, 0.2, 1),
              width 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* Dark theme support */
[data-theme="dark"] .project-layout,
.body--dark .project-layout {
  background-color: var(--bolt-elements-background-depth-2);
}

/* Smooth transitions for theme switching */
* {
  transition: background-color 0.15s ease,
              border-color 0.15s ease,
              color 0.15s ease;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .chat-panel {
    display: none;
  }

  .canvas-panel {
    width: 100%;
  }
}

@media (max-width: 1024px) {
  .chat-panel {
    width: 40%;
  }

  .canvas-panel {
    width: 60%;
  }
}
</style>