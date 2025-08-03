import llmManager from '../../postrefactor/shared/services/common-llm';

import { Memory } from './vector_db';
import { Action, ActionDefinitionType } from './action';
import { getAgentContextPromptPart } from './promptConstructor';
import { Environment } from './environment';
import { Simulation } from './simulation';

class Agent {
    static readonly SHORT_TERM_MEMORY_SIZE = 5;

    name: string;
    icon: string;
    id: string;
    description: string;
    deactivated: boolean;
    stateHistory: {
        currentTime: string;
        actions: string;
        state: any;
    }[];

    private _simulation?: Simulation;
    private _environment?: Environment;
    private _memory?: Memory;

    private _actionDefinitions: { [actionName: string]: ActionDefinitionType };

    private _mostRecentActions: Action[];
    private _notMemorizedActions: Action[];
    private _state: any | null;
    private _stateDefinitionList: any[];
    private relationships: Agent[];
    private goal: string;
    private otherAgents: Agent[];
    private _currentMemories: string[];
    private _generalDescriptionOfHistory: string;
    private _currentStrategy?: string;

    constructor(params: {
        id: string;
        icon: string;
        name: string;
        description: string;
        goal: string;
        actionDefinitions: { [actionName: string]: ActionDefinitionType };
        stateDefinitions: any[];
        relationships?: Agent[];
        stateHistory?: {
            currentTime: string;
            actions: string;
            state: any;
        }[];
    }) {
        this.name = params.name;
        this.icon = params.icon;
        this.id = params.id;
        this._actionDefinitions = params.actionDefinitions;
        this._stateDefinitionList = params.stateDefinitions;
        this.description = params.description;
        this.relationships = params.relationships || [];
        this.goal = params.goal;

        this.stateHistory = params.stateHistory || [];
        this._mostRecentActions = [];
        this._notMemorizedActions = [];
        this._state = null;
        this.otherAgents = [];
        this._currentMemories = [];
        this._generalDescriptionOfHistory = '';
        this.deactivated = false;
    }

    get state(): any {
        return this._state;
    }

    set simulation(simulation: Simulation) {
        this._simulation = simulation;
    }

    async registerEnvironment(environment: Environment, storagePath: string, deleteOldMemories: boolean) {
        this._environment = environment;
        this.otherAgents = environment.agents.filter((agent) => agent !== this);
        this._memory = new Memory(`${storagePath}/agent-${this.id}-memory.json`);
        if (deleteOldMemories) {
            await this._memory.deleteMemories();
        }
    }

    async chooseActions(): Promise<Action[]> {
        if (!this._environment || !this._memory || !this._simulation) {
            throw new Error('environment, simulation or memory is not set');
        }

        const thought = await this._generateThought();
        await this._simulation?.logger.debug(
            `"${this.name}" access the memory via the following thought:\n"${thought}"`,
            { agentName: this.name }
        );

        const memories = await this._memory.readFromMemory(thought);
        this._currentMemories = memories.map((m) => m.reflection);

        await this._simulation?.logger.debug(`"${this.name}" found the following memories:\n${this._currentMemories}`, {
            agentName: this.name,
        });

        const reflections = await this._decideWhatToMemorize();
        await this._simulation?.logger.debug(
            `"${this.name}" decided to memorize the following reflections:\n${JSON.stringify(reflections, null, 4)}`,
            { agentName: this.name }
        );

        await this._memory.writeToMemory(reflections);

        await this._updateGeneralDescriptionOfHistory();
        await this._simulation?.logger.debug(
            `"${this.name}" new compressed version of what happened so far:\n${this._generalDescriptionOfHistory}`,
            { agentName: this.name }
        );

        await this._updateCurrentStrategy();
        await this._simulation?.logger.debug(
            `"${this.name}" decided to use the following strategy:\n${this._currentStrategy}`,
            { agentName: this.name }
        );

        const contextPromptPart = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._mostRecentActions,
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            memories: this._currentMemories,
            agentCurrentStrategy: this._currentStrategy,
        });

        const actionsCouldBeTaken = Object.values(this._actionDefinitions);

        const chooseActionPrompt =
            contextPromptPart +
            `Think from the perspective of "${this.name}" and select between 0 to 3 of the following actions (max one action of the same kind):\n` +
            `${JSON.stringify(actionsCouldBeTaken, null, 4)}\n` +
            `Note:\n` +
            `- it is totally fine not to say or not to do anything or to exit the environment if you want to.\n` +
            `${this.agentsAreAwayPromptPart()}` +
            `- MOST IMPORTANTLY: TAKE ACTIONS, THAT BRING YOU CLOSER TO FULFILL YOUR GOAL. IF YOU REACHED YOUR GOAL, THEN LEAVE THE ENVIRONMENT.\n` +
            `- output is a JSON list in the following format:\n` +
            `[\n` +
            `    {\n` +
            `        "time": "<time when the action is created>",\n` +
            `        "sender_id": "${this.id}",\n` +
            `        "recipient_ids": ["<recipient_id1>", "<recipient_id2>", ... (could even be ${this.id})]\n` +
            `        "action_name": "<name of the action>"\n` +
            `        "parameters": {\n` +
            `            "<parameter_name1>": "<parameter_value1>",\n` +
            `            "<parameter_name2>": "<parameter_value2>",\n` +
            `            ...\n` +
            `        }\n` +
            `    },\n` +
            `    ...\n` +
            `]\n`;
        const actionJsonList = await llmManager.run(this._simulation.llmName, {
            prompt: chooseActionPrompt,
            reverseProviderPreference: true,
        });
        const actions = Action.fromJsonList(actionJsonList);
        this.stateHistory.push({
            currentTime: this._environment.currentTime,
            actions: actions.map((action) => action.toString()).join('\n'),
            state: null,
        });
        for (const action of actions) {
            await this._simulation?.logger.info(action.getSimplePrintText(), {
                action: action.toObject(),
                agentName: this.name,
            });
        }

        return actions;
    }

    receiveAction(action: Action): void {
        this._mostRecentActions.push(action);
        this._mostRecentActions = this._mostRecentActions.slice(-Agent.SHORT_TERM_MEMORY_SIZE);
        this._notMemorizedActions.push(action);
    }

    private async _decideWhatToMemorize(): Promise<any[]> {
        if (this._mostRecentActions.length === 0) {
            await this._simulation?.logger.debug(
                `skip memorization because there are no most recent actions for ${this.name}`,
                { agentName: this.name }
            );
            return [];
        }

        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPromptPart = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._notMemorizedActions,
        });

        const whatToMemorizePrompt =
            contextPromptPart +
            'Generate a list of important information you want to memorize from the most recent actions.\n\n' +
            'Note: \n' +
            '- You must memorize important information about actions you did and others did.\n' +
            '- The list of information can even be empty.\n' +
            '- Every information is concise and can be expressed in one sentence.\n' +
            '- The only thing you return is JSON - nothing else.\n' +
            '- You must output the reflection as JSON in the following format:\n' +
            '[\n' +
            '    "<timestamp1>: <information1>",\n' +
            '    "<timestamp2>: <information2>",\n' +
            '    ...\n' +
            ']\n';
        this._notMemorizedActions = [];
        const reflection = JSON.parse(
            await llmManager.run(this._simulation.llmName, {
                prompt: whatToMemorizePrompt,
                reverseProviderPreference: true,
            })
        );
        return reflection;
    }

    private async _generateThought(): Promise<string> {
        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPromptPart = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._mostRecentActions,
        });

        const generateThoughtPrompt =
            contextPromptPart +
            'Generate a cue thought based on the most recent actions and your goal.\n' +
            'Note: ' +
            '- The cue thought must be concise and expressed in one sentence.\n' +
            '- Later, the cue thought will be used as a key to access your memory.\n' +
            '- You must output the cue thought as JSON in the following format:\n' +
            ' {\n' +
            '      "cue_thought": "<your cue thought here>"\n' +
            ' }\n';

        const res = await llmManager.run(this._simulation.llmName, {
            prompt: generateThoughtPrompt,
            reverseProviderPreference: true,
        });
        const thought = JSON.parse(res)['cue_thought'];
        return thought;
    }

    async updateState() {
        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPrompt = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._mostRecentActions,
            memories: this._currentMemories,
        });

        const updateStatePrompt =
            contextPrompt +
            'What is your new state after the most recent actions and the current time?\n' +
            'Generate the updated state\n' +
            'Note:\n' +
            '- if the state did not change, just return the previous state\n' +
            '- only output JSON - nothing else\n' +
            '- output is a JSON object in the following format:\n' +
            JSON.stringify(
                this._stateDefinitionList.reduce((acc, stateDefinition) => {
                    acc[
                        stateDefinition['name']
                    ] = `<value between ${stateDefinition['range'][0]} and ${stateDefinition['range'][1]} here>`;
                    return acc;
                }, {}),
                null,
                4
            );

        const stateString = await llmManager.run(this._simulation.llmName, {
            reverseProviderPreference: true,
            prompt: updateStatePrompt,
        });
        await this._simulation?.logger.info(`The state of the agent is now updated: ${stateString}`, {
            agentName: this.name,
        });
        this._state = JSON.parse(stateString);
    }

    private async _updateGeneralDescriptionOfHistory() {
        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPrompt = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._mostRecentActions,
            memories: this._currentMemories,
        });

        const updateGeneralDescriptionOfHistoryPrompt =
            contextPrompt +
            'Generate a concise description of the story so far from the perspective of your agent.\n' +
            'Note:\n' +
            '- the description has 20 words\n' +
            '- only output JSON - nothing else\n' +
            '- output is a JSON object in the following format:\n' +
            '{\n' +
            '    "story_description": "<your description here>"\n' +
            '}\n';
        const generalDescriptionOfHistoryString = await llmManager.run(this._simulation.llmName, {
            reverseProviderPreference: true,
            prompt: updateGeneralDescriptionOfHistoryPrompt,
        });
        this._generalDescriptionOfHistory = JSON.parse(generalDescriptionOfHistoryString)['story_description'];
    }

    async determineEagerToActNextScore(): Promise<number> {
        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPrompt = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            mostRecentActions: this._mostRecentActions,
            memories: this._currentMemories,
        });

        const determineEagerToActNextScorePrompt =
            contextPrompt +
            'How eager are you to act next? V.S. How much do you want to wait for others to act?\n' +
            'Generate a score between 0.000 and 1.000\n' +
            'A number close to 0.000 means you want to wait for the actions of the others ' +
            'before you do anything further (for instance because you just acted and want to see the reactions of the others first).\n' +
            'A number close to 1.000 means you want to act right now - even before the others do.\n' +
            'Note:\n' +
            '- be very accurate with the score. Define it up to 3 decimal places.\n' +
            '- only output JSON - nothing else\n' +
            '- output is a JSON object in the following format:\n' +
            '{\n' +
            '    "eager_to_act_next_score": <your score here>\n' +
            '}\n';
        const eagerToActNextScoreString = await llmManager.run(this._simulation.llmName, {
            reverseProviderPreference: true,
            prompt: determineEagerToActNextScorePrompt,
        });
        const res = parseFloat(JSON.parse(eagerToActNextScoreString)['eager_to_act_next_score']);
        await this._simulation?.logger.info(`How much does ${this.name} want to act next? ${res.toFixed(3)}`, {
            agentName: this.name,
        });
        return res;
    }

    private async _updateCurrentStrategy() {
        if (!this._environment || !this._simulation) {
            throw new Error('Environment or simulation is not set');
        }

        const contextPrompt = getAgentContextPromptPart({
            environmentDescription: this._environment.description,
            startTime: this._environment.startTime,
            currentTime: this._environment.currentTime,
            allAgents: [this, ...this.otherAgents],
            agentName: this.name,
            agentDescription: this.description,
            agentRelationships: this.relationships,
            agentGoal: this.goal,
            agentCurrentState: this._state,
            agentStateDefinition: this._stateDefinitionList,
            agentGeneralDescriptionOfHistory: this._generalDescriptionOfHistory,
            agentCurrentStrategy: this._currentStrategy,
            mostRecentActions: this._mostRecentActions,
            memories: this._currentMemories,
        });

        let strategyPrompt: string;
        if (this._currentStrategy === null) {
            strategyPrompt = 'Generate a creative strategy planning multiple steps ahead into the future.\n';
        } else {
            strategyPrompt =
                'You have already implemented some steps of your current strategy. ' +
                'To further optimize it, remove the steps you have already done ' +
                'and focus on the next steps. ' +
                'Generate the updated strategy that focuses on the next steps to do.\n';
        }
        const updateCurrentStrategyPrompt =
            contextPrompt +
            `${strategyPrompt}\n` +
            'Note:\n' +
            '- the strategy has 20 words\n' +
            `- the strategy must solely focus on the goal ${this.name} has and not the goals other agents have\n` +
            `- the strategy must involve assumptions about how the other agents will act in return after ${this.name} acted and how ${this.name} will then act to their response\n` +
            '- escalate quickly\n' +
            '- leave the environment when your goal is achieved is part of the strategy\n' +
            `${this.agentsAreAwayPromptPart()}` +
            '- only output JSON - nothing else\n' +
            '- output is a JSON object in the following format:\n' +
            '{\n' +
            '    "strategy": "<your strategy here>"\n' +
            '}\n';
        const currentStrategyString = await llmManager.run(this._simulation.llmName, {
            reverseProviderPreference: true,
            prompt: updateCurrentStrategyPrompt,
        });
        this._currentStrategy = JSON.parse(currentStrategyString)['strategy'];
    }

    agentsAreAwayPromptPart(): string {
        const deactivatedAgents = this.otherAgents.filter((agent) => agent.deactivated).map((agent) => agent.name);
        let agentsAreAwayString = '';
        if (deactivatedAgents.length === this.otherAgents.length) {
            agentsAreAwayString = '- there is no other agent to talk to or interact with.\n';
        } else if (deactivatedAgents.length > 0) {
            agentsAreAwayString = `- the following agents are away: ${deactivatedAgents.join(
                ', '
            )}. Therefore, you can not interact with them.\n`;
        }
        return agentsAreAwayString;
    }

    toObject() {
        return {
            name: this.name,
            icon: this.icon,
            id: this.id,
            description: this.description,
            deactivated: this.deactivated,
            stateHistory: this.stateHistory,

            _simulationId: this._simulation?.id,
            _environmentId: this._environment?.id,

            _actionDefinitions: this._actionDefinitions,
            _mostRecentActions: this._mostRecentActions.map((action) => action.toObject()),
            _notMemorizedActions: this._notMemorizedActions.map((action) => action.toObject()),
            _state: this._state,
            _stateDefinitionList: this._stateDefinitionList,
            goal: this.goal,
            _currentMemories: this._currentMemories,
            _generalDescriptionOfHistory: this._generalDescriptionOfHistory,
            _currentStrategy: this._currentStrategy,

            relationshipAgentIds: this.relationships.map((agent) => agent.id),
            otherAgentIds: this.otherAgents.map((agent) => agent.id),
        };
    }

    static fromObject(obj: ReturnType<Agent['toObject']>): Agent {
        const agent = new Agent({
            id: obj.id,
            icon: obj.icon,
            name: obj.name,
            description: obj.description,
            goal: obj.goal,
            actionDefinitions: obj._actionDefinitions,
            stateDefinitions: obj._stateDefinitionList,
            relationships: [],
        });

        agent.deactivated = obj.deactivated;
        agent.stateHistory = obj.stateHistory;

        agent._mostRecentActions = Action.fromObjectList(obj._mostRecentActions || []);
        agent._notMemorizedActions = Action.fromObjectList(obj._notMemorizedActions || []);
        agent._state = obj._state;
        agent._stateDefinitionList = obj._stateDefinitionList;
        agent._currentMemories = obj._currentMemories;
        agent._generalDescriptionOfHistory = obj._generalDescriptionOfHistory;
        agent._currentStrategy = obj._currentStrategy;

        agent.relationships = [];
        agent.otherAgents = [];

        return agent;
    }
}

export { Agent };
