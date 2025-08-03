import llmManager from '../../postrefactor/shared/services/common-llm';

import { Agent } from './agent';
import { getContextPromptPart } from './promptConstructor';
import { Action } from './action';
import { Simulation } from './simulation';

class Environment {
    private _simulation?: Simulation;

    id: string;
    name: string;
    description: string;
    agents: Agent[];
    startTime: string;
    currentTime: string;

    constructor(id: string, name: string, description: string) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.agents = [];
        this.startTime = '';
        this.currentTime = '';
    }

    set simulation(simulation: Simulation) {
        this._simulation = simulation;
    }

    setTime(startTime: Date) {
        this.startTime = startTime.toISOString();
        this.currentTime = new Date(startTime.getTime() + 5000).toISOString();
    }

    async runAction(action: Action) {
        if (action.actionName === 'exit') {
            const agentToExit = this.agents.find((agent) => agent.id === action.senderId);
            if (agentToExit) {
                agentToExit.deactivated = true;
                await this._simulation?.logger.info(`Agent ${agentToExit.name} has decided to leave the environment.`, {
                    agentName: agentToExit.name,
                });
            }
        }

        this.agents.forEach((agent) => {
            if (!agent.deactivated) {
                agent.receiveAction(action);
            }
        });
    }

    async updateEnvironmentStateIfNeeded(actions: Action[]) {
        if (actions.length > 0) {
            this.currentTime = actions[actions.length - 1].time;
        }
        if (await this.isActionsUpdatingEnvironmentState(actions)) {
            await this.updateEnvironmentState(actions);
        }

        await this.updateAgentsState(actions);
    }

    async isActionsUpdatingEnvironmentState(actions: Action[]) {
        if (!this._simulation) {
            throw new Error('simulation is not set');
        }

        const contextPromptPart = getContextPromptPart({
            environmentDescription: this.description,
            startTime: this.startTime,
            currentTime: this.currentTime,
            allAgents: this.agents,
            envActionsTaken: actions,
        });

        const isActionsUpdatingEnvironmentStatePrompt =
            contextPromptPart +
            '\n' +
            'Answer the following question with yes or no:\n' +
            'Is the state of the environment changing based on the actions?\n\n' +
            'Note: \n' +
            '- The environment only changes when objects are moved, created, destroyed, or changed.\n' +
            '- Changes of the agents do not trigger an update of the environment.\n' +
            '- You are only allowed to respond with either yes or no - nothing else.';

        const answer = await llmManager.run(this._simulation.llmName, {
            prompt: isActionsUpdatingEnvironmentStatePrompt,
            reverseProviderPreference: true,
        });

        return answer.toLowerCase().includes('yes');
    }

    async updateEnvironmentState(actions: Action[]) {
        if (!this._simulation) {
            throw new Error('simulation is not set');
        }

        const contextPromptPart = getContextPromptPart({
            environmentDescription: this.description,
            startTime: this.startTime,
            currentTime: this.currentTime,
            allAgents: this.agents,
            envActionsTaken: actions,
        });

        const updateEnvironmentStatePrompt =
            contextPromptPart +
            '\n' +
            'The actions have influence on the state of the environment and the agents.\n' +
            'Note: You must output the updated environment description as JSON in the following format:\n' +
            '{\n' +
            '    "updatedEnvironmentDescription": "<updated environment description here>",\n' +
            '}\n';

        const parsed = JSON.parse(
            await llmManager.run(this._simulation.llmName, {
                prompt: updateEnvironmentStatePrompt,
                reverseProviderPreference: true,
            })
        );

        this.description = parsed['updatedEnvironmentDescription'];
        await this._simulation?.logger.info(`The environment description has been updated to:\n${this.description}`, {
            environmentName: this.name,
        });
    }

    async updateAgentsState(actions: Action[]) {
        if (!this._simulation) {
            throw new Error('simulation is not set');
        }

        const contextPromptPart = getContextPromptPart({
            environmentDescription: this.description,
            startTime: this.startTime,
            currentTime: this.currentTime,
            allAgents: this.agents,
            envActionsTaken: actions,
        });

        const updateAgentsStatePrompt =
            contextPromptPart +
            '\n' +
            'The actions may have influenced the states of the agents.\n' +
            'Generate the list of agent ids that left the environment or were removed from the environment.\n' +
            'Note: You must list the agents that have left or were removed from the environment as JSON in the following format:\n' +
            '{\n' +
            '    "exited_agents": [<list of agent ids here>]\n' +
            '}\n';

        const parsed = JSON.parse(
            await llmManager.run(this._simulation.llmName, {
                prompt: updateAgentsStatePrompt,
                reverseProviderPreference: true,
            })
        );

        await this._simulation?.logger.info(`The following agents left the environment: ${parsed['exited_agents']}`);
        if (parsed['exited_agents']) {
            return;
        }

        this.agents.forEach((agent) => {
            if (parsed['exited_agents'].includes(agent.id)) {
                agent.deactivated = true;
            }
        });
    }

    registerAgents(agents: Agent[]) {
        this.agents = agents;
    }

    toObject() {
        return {
            id: this.id,
            name: this.name,
            description: this.description,
            startTime: this.startTime,
            currentTime: this.currentTime,
            agentIds: this.agents.map((agent) => agent.id),
            _simulationId: this._simulation?.id,
        };
    }

    static fromObject(obj: ReturnType<Environment['toObject']>): Environment {
        const environment = new Environment(obj.id, obj.name, obj.description);
        environment.startTime = obj.startTime;
        environment.currentTime = obj.currentTime;
        return environment;
    }
}

export { Environment };
