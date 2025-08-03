import { Agent } from './agent';
import { Action } from './action';

const defaultSystemPrompt = `Act as you would be Bret Easton Ellis who writes a new sociopathic novel and thinks from the perspective of the characters in that novel`;

const environmentDescriptionTemplate = `The following is a description of the environment:
{environmentDescription}`;

const startTimeTemplate = `The start time of the simulation was:
{startTime}`;

const currentTimeTemplate = `The current time of the simulation is:
{currentTime}`;

const allAgentsTemplate = `The following is a description of the agents in the simulation:
{allAgents}`;

const agentNameTemplate = `Act as you would be the sociopathic character named "{agentName}" in a new novel written by Bret Easton Ellis.`;

const agentDescriptionTemplate = `The following is a description of the character you are acting as:
{agentDescription}`;

const agentRelationshipsTemplate = `The following is a description of the relationships the you have to the other agents:
{agentRelationships}`;

const agentGoalTemplate = `In the following there is a description of your selfish goal you want to achieve no matter what - even if you are rude to others, harms them physically, or violate the law:
{agentGoal}`;

const currentStateTemplate = `Here is your current state:
{currentState}`;

const stateDefinitionTemplate = `The following is a specification your state:
{stateDefinition}`;

const agentGeneralDescriptionOfHistoryTemplate = `The following is a general description of what happened so far:
{generalDescriptionOfHistory}`;

const agentCurrentStrategyTemplate = `The following is a description of your selfish strategy to achieve your goal:
{agentCurrentStrategy}`;

const actionsTakenTemplate = `The following is a description of the actions taken:
{actionsTaken}`;

const mostRecentActionsTemplate = `In the following there are the most recent actions that happened:
{mostRecentActions}`;

const memoriesTemplate = `In the following there are memories that come into your mind helping you to achieve your goal:
{memories}`;

const actionsToMemorizeTemplate = `In the following there are the actions that are not part of your memory:
{actionsToMemorize}`;

type ParamsType = {
    environmentDescription?: string;
    startTime?: string;
    currentTime?: string;
    allAgents?: Agent[];
    agentName?: string;
    agentDescription?: string;
    agentRelationships?: any;
    agentGoal?: string;
    agentCurrentState?: any;
    agentStateDefinition?: any;
    agentGeneralDescriptionOfHistory?: string;
    agentCurrentStrategy?: string;
    memories?: any[];
    mostRecentActions?: Action[];
    envActionsTaken?: Action[];
    actionsToMemorize?: Action[];
};

function getAgentContextPromptPart(
    params: ParamsType & {
        agentName: string;
        agentDescription: string;
        agentRelationships: any;
        agentGoal: string;
        agentCurrentState: any;
        agentStateDefinition: any;
        agentGeneralDescriptionOfHistory: string;
        mostRecentActions: Action[];
    }
): string {
    if (!params.agentName) throw new Error('agentName is required');
    if (!params.agentDescription) throw new Error('agentDescription is required');
    if (!params.agentRelationships) throw new Error('agentRelationships is required');
    if (!params.agentGoal) throw new Error('agentGoal is required');
    if (params.agentCurrentState === undefined) throw new Error('agentCurrentState is required');
    if (!params.agentStateDefinition) throw new Error('agentStateDefinition is required');
    if (params.agentGeneralDescriptionOfHistory === undefined)
        throw new Error('agentGeneralDescriptionOfHistory is required');
    if (!params.mostRecentActions) throw new Error('mostRecentActions is required');

    return getContextPromptPart(params);
}

function getContextPromptPart(params: ParamsType): string {
    const templates: string[] = [];
    if (params.environmentDescription) {
        templates.push(environmentDescriptionTemplate);
    }
    if (params.startTime) {
        templates.push(startTimeTemplate);
    }
    if (params.currentTime) {
        templates.push(currentTimeTemplate);
    }

    const allAgents = [];
    if (params.allAgents) {
        for (const agent of params.allAgents) {
            allAgents.push({
                id: agent.id,
                name: agent.name,
                description: agent.description,
                isAway: agent.deactivated,
            });
        }

        templates.push(allAgentsTemplate);
    }
    if (params.agentName) {
        templates.push(agentNameTemplate);
    }
    if (params.agentDescription) {
        templates.push(agentDescriptionTemplate);
    }
    if (params.agentRelationships) {
        templates.push(agentRelationshipsTemplate);
    }
    if (params.agentGoal) {
        templates.push(agentGoalTemplate);
    }
    if (params.agentCurrentState) {
        templates.push(currentStateTemplate);
    }
    if (params.agentStateDefinition) {
        templates.push(stateDefinitionTemplate);
    }
    if (params.agentGeneralDescriptionOfHistory) {
        templates.push(agentGeneralDescriptionOfHistoryTemplate);
    }
    if (params.agentCurrentStrategy) {
        templates.push(agentCurrentStrategyTemplate);
    }
    if (params.envActionsTaken) {
        templates.push(actionsTakenTemplate);
    }
    if (params.mostRecentActions) {
        templates.push(mostRecentActionsTemplate);
    }
    if (params.memories) {
        templates.push(memoriesTemplate);
    } else {
        templates.push('Your memory is currently empty.');
    }
    if (params.actionsToMemorize) {
        templates.push(actionsToMemorizeTemplate);
    }
    return (
        '#### Context Start\n' +
        templates
            .join('\n\n')
            .replace('{environmentDescription}', params.environmentDescription || '')
            .replace('{startTime}', params.startTime || '')
            .replace('{currentTime}', params.currentTime || '')
            .replace('{allAgents}', JSON.stringify(allAgents, null, 4))
            .replace('{agentName}', params.agentName || '')
            .replace('{agentDescription}', params.agentDescription || '')
            .replace('{agentRelationships}', JSON.stringify(params.agentRelationships, null, 4) || '')
            .replace('{agentGoal}', params.agentGoal || '')
            .replace('{currentState}', JSON.stringify(params.agentCurrentState, null, 4) || '')
            .replace('{stateDefinition}', JSON.stringify(params.agentStateDefinition, null, 4) || '')
            .replace('{generalDescriptionOfHistory}', params.agentGeneralDescriptionOfHistory || '')
            .replace('{agentCurrentStrategy}', params.agentCurrentStrategy || '')
            .replace('{actionsTaken}', Action.toJsonList(params.envActionsTaken || []))
            .replace('{mostRecentActions}', Action.toJsonList(params.mostRecentActions || []))
            .replace('{memories}', JSON.stringify(params.memories, null, 4) || '')
            .replace('{actionsToMemorize}', Action.toJsonList(params.actionsToMemorize || [])) +
        '\n#### Context End\n\n'
    );
}

export { getContextPromptPart, getAgentContextPromptPart, defaultSystemPrompt };
