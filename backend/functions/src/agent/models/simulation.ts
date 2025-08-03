import { DocumentReference } from 'firebase-admin/firestore';

import { Environment } from './environment';
import { Agent } from './agent';

import { randomChoice, softmax } from '../utils';
import { Logger } from './log';

class Simulation {
    id: string;
    environment: Environment;
    agents: Agent[];
    maxTurns: number;
    agentElectionTemperature: number;
    llmName: string;

    logger: Logger;

    private storagePathPrefix: string;
    private simulationDocRef: DocumentReference;

    private constructor(params: {
        id: string;
        llmName: string;
        environment: Environment;
        agents: Agent[];
        maxTurns: number;
        simulationDocRef: DocumentReference;
        startTime?: Date;
        agentElectionTemperature?: number;
    }) {
        this.id = params.id;
        this.llmName = params.llmName;

        this.environment = params.environment;
        this.environment.simulation = this;
        this.environment.setTime(params.startTime || new Date());

        this.agents = params.agents;
        this.environment.registerAgents(this.agents);
        for (const agent of this.agents) {
            agent.simulation = this;
        }

        this.maxTurns = params.maxTurns;
        this.agentElectionTemperature = params.agentElectionTemperature || 0.1;
        this.storagePathPrefix = `simulations/${params.id}`;

        this.simulationDocRef = params.simulationDocRef;
        const logsCollection = this.simulationDocRef.collection('logs');
        this.logger = new Logger(logsCollection);
    }

    static async create(params: {
        id: string;
        llmName: string;
        environment: Environment;
        agents: Agent[];
        maxTurns: number;
        startTime?: Date;
        agentElectionTemperature?: number;
        deleteOldMemories: boolean;
        simulationDocRef: DocumentReference;
    }) {
        const {
            id,
            llmName,
            environment,
            agents,
            maxTurns,
            startTime = new Date(),
            agentElectionTemperature = 0.1,
            deleteOldMemories,
            simulationDocRef,
        } = params;

        const simulation = new Simulation({
            id,
            llmName,
            environment,
            agents,
            maxTurns,
            startTime,
            agentElectionTemperature,
            simulationDocRef,
        });

        for (const agent of simulation.agents) {
            await agent.registerEnvironment(simulation.environment, simulation.storagePathPrefix, deleteOldMemories);
        }

        return simulation;
    }

    async runSimulation() {
        for (let turn = 0; turn < this.maxTurns; turn++) {
            await this.runOneTurn(turn);
        }
    }

    async runOneTurn(turn: number) {
        const activeAgents = this.agents.filter((agent) => !agent.deactivated);
        if (activeAgents.length === 0) {
            return;
        }

        const chosenAgent = await this.chooseAgent(activeAgents, this.agentElectionTemperature);

        await this.logger.info(`########## Turn ${turn} - ${chosenAgent.name} ##########`, {
            agentName: chosenAgent.name,
        });
        const actions = await chosenAgent.chooseActions();
        await this.environment.updateEnvironmentStateIfNeeded(actions);
        for (const action of actions) {
            await this.environment.runAction(action);
        }

        await chosenAgent.updateState();
        chosenAgent.stateHistory[chosenAgent.stateHistory.length - 1].state = chosenAgent.state;
        await this.saveLastStateHistory(chosenAgent);
    }

    private async chooseAgent(activeAgents: Agent[], temperature: number): Promise<Agent> {
        if (activeAgents.length === 1) {
            return activeAgents[0];
        }

        const scores = await Promise.all(activeAgents.map((agent) => agent.determineEagerToActNextScore()));
        const softmaxScores = softmax(scores, temperature);
        await this.logger.info(
            `Softmax scores: ${activeAgents.map((agent, i) => [agent.name, softmaxScores[i]]).join(', ')}`
        );

        return randomChoice(activeAgents, softmaxScores);
    }

    private async saveLastStateHistory(agent: Agent) {
        await this.simulationDocRef
            .collection('agentsStateHistory')
            .doc(new Date().toISOString())
            .set({
                agentId: agent.id,
                agentName: agent.name,
                ...agent.stateHistory[agent.stateHistory.length - 1],
            });
    }
}

export { Simulation };
