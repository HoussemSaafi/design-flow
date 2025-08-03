<template>
  <q-dialog ref="dialogRef">
    <q-card>
      <q-card-section>
        <div class="text-h6">
          <q-icon name="note_add" class="q-mr-sm" />
          {{ $t('create_new_simulation') }}
        </div>
        <div>
          {{ $t('simulation_can_be_access') }}
        </div>
      </q-card-section>
      <q-separator />
      <q-card-section>
            <q-list class="row">
              <div class="row" style="justify-content:space-between">
              <q-item-label header style="padding:36px"> <q-icon name="terrain"></q-icon> {{ $t('select_environment') }}</q-item-label>
              <div class="q-flex q-items-start" max-width="150px">
                <q-input
                  v-model="search"
                  debounce="100"
                  filled
                  placeholder="Search"
                  size="xs"
                  class="q-pa-md"
                >
                  <template v-slot:append>
                    <q-icon name="search" />
                  </template>
                </q-input>
              </div>
              <q-card
                flat
                v-for="environment in filteredEnvRow"
                :key="environment.name"
                bordered
                clickable
                class="col-12 col-md-4 cursor-pointer selectable q-hoverable q-mb-sm decision-card"
                :active="draftRequest.environment === environment"
                @click="setEnvironment(environment)"
                active-class="my-menu-link"
              >
                <q-card-section>
                  <q-item class="q-pa-none">
                    <q-item-section avatar>
                      <q-icon :name="environment.icon" />
                    </q-item-section>
                    <q-item-section>
                      <q-item-label lines="2">
                        {{ environment.name }}
                      </q-item-label>
                    </q-item-section>
                    <q-tooltip max-width="200px">{{ environment.name }}:
                    {{
                      environment.description
                    }}</q-tooltip>
                  </q-item>
                </q-card-section>
              </q-card>
            </div>

            <q-separator spaced />
            <div class="row" style="justify-content:space-between">
            <q-item-label header style="padding:36px"> <q-icon name="add"></q-icon> {{ $t('add_agents_to_simulation') }}</q-item-label>
              <div class="q-flex q-items-start">
                <q-input
                  v-model="searchAgent"
                  debounce="100"
                  filled
                  placeholder="Search"
                  size="xs"
                  class="q-pa-md"
                >
                  <template v-slot:append>
                    <q-icon name="search" />
                  </template>
                </q-input>
              </div>
              <q-card
                flat
                v-for="agent in filteredAgentsRow"
                :key="agent.name"
                bordered
                clickable
                class="col-12 col-md-4 cursor-pointer selectable q-hoverable q-mb-sm"
                :active="draftRequest.agent === agent"
                @click="addAgentToDraftReq(agent)"
                active-class="my-menu-link"
              >
                <q-card-section>
                  <q-item class="q-pa-none">
                    <q-item-section avatar>
                      <q-icon :name="agent.icon" />
                    </q-item-section>
                    <q-item-section>
                      <q-item-label>
                        {{ agent.name }}
                      </q-item-label>
                    </q-item-section>
                    <q-tooltip max-width="200px">{{
                      agent.description
                    }}</q-tooltip>
                  </q-item>
                </q-card-section>
              </q-card>
              </div>
            </q-list>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat :label="$t('cancel')" v-close-popup />
        <q-btn
          flat
          :label="$t('add')"
          color="primary"
          @click="addSimulation"
          :loading="draftRequest.isBusy"
          :disable="notValid"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script lang="ts" setup>
import { computed, Ref, ref, watch } from 'vue';
import { useDialogPluginComponent } from 'quasar';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({ useScope: 'global' });
const tabModel = ref('environment');
const truncate = ref(true);
const search = ref('');
const searchAgent = ref('');

//these should be imported from the store or passed in through the function call to open the dialogue.
const environmentRow = [
  {
    id: '8f8e9dae-49c8-48fc-8e22-23b4d4de5929',
    name: 'Unhabitable Earth',
    icon: 'img:https://www.svgrepo.com/show/17595/planet-earth.svg',
    description: 'A landscape full of waste dumped by humans that no plant can thrive including humans. Currently only used by robots that are specialized in waste allocation.'
  },
  {
    id: '9fb8777d-c7de-4a78-b65c-fcf362822dd9',
    name: 'Ashish\'s Room',
    icon: 'img:https://www.svgrepo.com/show/521405/smiling-face-with-halo.svg',
    description: 'A room full with Raspberry Pi integrated that can operate every electorincs like Televison, computer, PS4, Alexa and lights.'
  },
  {
    id: '9fb8777d-c7de-3a78-b65c-fcf362822dd9',
    name: 'Houssem\'s Room',
    icon: 'img:https://www.svgrepo.com/show/530182/crab.svg',
    description: 'A room full with Raspberry Pi integrated that can operate every electorincs like Televison, computer, PS4, Alexa and lights.'
  },
  {
    id: '9fb8777d-c7FF-4a78-b65c-fcf362822dd9',
    name: 'Hello world',
    icon: 'img:https://www.svgrepo.com/show/508382/agent.svg',
    description: 'A room full with Raspberry Pi integrated that can operate every electorincs like Televison, computer, PS4, Alexa and lights.'
  }
];

const agentRow = [
  {
    id: '8f8e9dae-49c8-48fc-8e22-222224de5929',
    name: 'Special Agent',
    icon: 'img:https://www.svgrepo.com/show/508382/agent.svg',
    description: 'This is an agent that works perfectly under all kinds of environments, does not have any particular skill yet they can learn things in a fast paced manner'
  },
  {
    id: '9fb8777d-c7de-4a78-b65c-fc323222dd9',
    name: 'Hip-Hop Boy',
    icon: 'img:https://www.svgrepo.com/show/508395/hip-hop-boy.svg',
    description: 'This is an agent that excels at writing captivating story lines.'
  },
  {
    id: '9fb8777d-c7de-4a78-b65c-fc323222dada9',
    name: 'Mr. Crab',
    icon: 'img:https://www.svgrepo.com/show/530182/crab.svg',
    description: 'This is an agent that has claws that could be adapted for various tasks.'
  }
];

const defaultDraftRequest: Ref<any> = ref({
  environment: '',
  agents: [],
  goal: '',
});

const draftRequest = ref({ ...defaultDraftRequest.value });
const { dialogRef, onDialogOK } = useDialogPluginComponent();

function resetRequest() {
  draftRequest.value.environment = '';
  draftRequest.value.agents = [];
}

function setEnvironment(environment) {
  draftRequest.value.environment = environment;
}

function addAgentToDraftReq(agent) {
  const agentExists = draftRequest.value.agents.some((existingAgent) => existingAgent.id === agent.id);
  if (!agentExists) {
    draftRequest.value.agents.push(agent);
  }
}

function onResetClick() {
  draftRequest.value.agents = [];
}
function addSimulation() {
  console.log(draftRequest.value);
}

const notValid = computed(() => {
  return !draftRequest.value.agents || !draftRequest.value.environment;
});

let filteredEnvRow = environmentRow;
let filteredAgentsRow = agentRow;

const filteredEnvironmentRow = computed(() => {
  if (!search.value || search.value === '') {
    filteredEnvRow = environmentRow;
    return filteredEnvRow;
  }

  filteredEnvRow = environmentRow.filter((environment) =>
    environment.name.toLowerCase().includes(search.value.toLowerCase().trim())
  );
  return filteredEnvRow;
});

const filteredAgentRow = computed(() => {
  if (!searchAgent.value || searchAgent.value === '') {
    filteredAgentsRow = agentRow;
    return filteredAgentsRow;
  }

  filteredAgentsRow = agentRow.filter((agent) =>
    agent.name.toLowerCase().includes(searchAgent.value.toLowerCase().trim())
  );
  return filteredAgentsRow;
});


watch(search, () => {
  filteredEnvironmentRow.value;
});

watch(searchAgent, () => {
  filteredAgentRow.value;
});

</script>