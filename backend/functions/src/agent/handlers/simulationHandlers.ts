import { ParamValidationError, ResourceNotFoundError } from 'civkit';
import Ajv, { JTDDataType } from 'ajv/dist/jtd';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import lodash from 'lodash';
import * as functions from 'firebase-functions';

import secretExposer from '../../postrefactor/shared/services/secrets';
import { onCall } from '../../lib/firebaseHttpsFunctions';

import {
    AgentCollection,
    EnvironmentCollection,
    SimulationCollection,
    deleteQueryBatch,
    getSimulationAgentsCollection,
    getSimulationEnvironmentsCollection,
    listRecords,
} from '../database';
import { SIMULATION_MAX_TURN_UPPER_BOUND } from '../constants';
import { Agent, Environment, Simulation } from '../models';
import { ActionDefinitionType, getActionDefinition } from '../models/action';
import { getStateDefinition } from '../models/state';

const firestore = getFirestore();

const simulationProperties = {
    name: { type: 'string' },
    environmentId: { type: 'string' },
    agentIds: { elements: { type: 'string' } },
    isPublic: { type: 'boolean' },
    maxTurns: { type: 'int32' },
} as const;

const ajv = new Ajv({ allErrors: true });

const createSimulationSchema = {
    additionalProperties: false,
    properties: {
        ...simulationProperties,
    },
    optionalProperties: {
        goal: { type: 'string' },
    },
} as const;

const updateSimulationSchema = {
    additionalProperties: false,
    properties: {
        id: { type: 'string' },
    },
    optionalProperties: {
        ...simulationProperties,
        goal: { type: 'string' },
    },
} as const;

type CreateSimulationData = JTDDataType<typeof createSimulationSchema>;
const validateCreateSimulationData = ajv.compile(createSimulationSchema);

type UpdateSimulationData = JTDDataType<typeof updateSimulationSchema>;
const validateUpdateSimulationData = ajv.compile(updateSimulationSchema);

const DEFAULT_LLM_NAME = 'gpt-3.5-turbo';

async function getEnvironment(id: string, userId: string) {
    const environment = await EnvironmentCollection.doc(id).get();
    const environmentData = environment.data();
    if (!environment.exists || !environmentData || (environmentData.userId !== userId && !environmentData.isPublic)) {
        throw new ResourceNotFoundError('Environment not found');
    }

    return { id, ...environmentData } as any; // TODO: add type
}

async function getAgents(ids: string[], userId: string) {
    const documentRefs = ids.map((docId) => AgentCollection.doc(docId));

    const agents = await firestore.getAll(...documentRefs);
    const agentsData = agents
        .map((doc) => {
            const d = doc.data();
            return d ? { id: doc.id, ...d } : undefined;
        })
        .filter((data) => data) as any[]; // TODO: add type
    const agentIds = agentsData.filter((data) => data.userId === userId || data.isPublic);
    if (agentIds.length !== ids.length) {
        throw new ResourceNotFoundError('Agent not found');
    }

    return agentsData;
}

const createSimulation = onCall<CreateSimulationData>(async (req) => {
    const { data } = req;

    const valid = validateCreateSimulationData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateCreateSimulationData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    if (data.maxTurns > SIMULATION_MAX_TURN_UPPER_BOUND) {
        throw new ParamValidationError(`Max turns must be less than or equal to ${SIMULATION_MAX_TURN_UPPER_BOUND}`);
    }

    const userId = req.auth!.uid;

    // validating environment and agents
    await getEnvironment(data.environmentId, userId);
    await getAgents(data.agentIds, userId);

    const docRef = await SimulationCollection.add({
        ...data,
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        status: 'not_started',
        userId,
        createdAt: FieldValue.serverTimestamp(),
        currentTurn: 0,
    });

    const newSimulation = await docRef.get();
    return { simulation: { ...newSimulation.data(), id: docRef.id } };
});

const getSimulation = onCall(async (req) => {
    const userId = req.auth!.uid;

    const simulationId = req.data.id;
    if (!simulationId) throw new ParamValidationError('Simulation ID is required');

    const simulation = await SimulationCollection.doc(simulationId).get();
    const simulationData = simulation.data();

    if (!simulation.exists || !simulationData) throw new ResourceNotFoundError('Simulation not found');
    if (simulationData.userId !== userId && !simulationData.isPublic)
        throw new ResourceNotFoundError('Simulation not found');

    return { simulation: simulationData };
});

const updateSimulation = onCall<UpdateSimulationData>(async (req) => {
    const userId = req.auth!.uid;
    const { data } = req;

    const valid = validateUpdateSimulationData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateUpdateSimulationData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    if (data.maxTurns && data.maxTurns > SIMULATION_MAX_TURN_UPPER_BOUND) {
        throw new ParamValidationError(`Max turns must be less than or equal to ${SIMULATION_MAX_TURN_UPPER_BOUND}`);
    }

    const simulation = await SimulationCollection.doc(data.id).get();
    const simulationData = simulation.data();

    if (!simulation.exists || !simulationData || simulationData.userId !== userId)
        throw new ResourceNotFoundError('Simulation not found');

    if (simulationData.status !== 'not_started') {
        throw new ParamValidationError('Simulation is already started');
    }

    // validating environment and agents
    if (data.environmentId) {
        await getEnvironment(data.environmentId, userId);
    }
    if (data.agentIds) {
        await getAgents(data.agentIds, userId);
    }

    await SimulationCollection.doc(data.id).update({
        ...lodash.omit(data, 'id'),
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        updatedAt: FieldValue.serverTimestamp(),
    });

    const updatedSimulation = await SimulationCollection.doc(data.id).get();
    return { simulation: { ...updatedSimulation.data(), id: updatedSimulation.id } };
});

const deleteSimulation = onCall(async (req) => {
    const userId = req.auth!.uid;

    const simId = req.data.id;
    if (!simId) throw new ParamValidationError('Simulation ID is required');

    const simRef = SimulationCollection.doc(simId);
    const simulation = await simRef.get();
    const simulationData = simulation.data();

    if (!simulation.exists || !simulationData || simulationData.userId !== userId)
        throw new ResourceNotFoundError('Simulation not found');

    // Deleting all subcollections
    const subCollections = await simRef.listCollections();
    for (const subCollection of subCollections) {
        const query = subCollection.orderBy('__name__').limit(100);
        await deleteQueryBatch(query);
    }

    await simRef.delete();

    return { success: true };
});

const listMySimulations = onCall(async (req) => {
    const userId = req.auth!.uid;
    const query = SimulationCollection.where('userId', '==', userId);
    return listRecords(req.data, query);
});

const listPublicSimulations = onCall(async (req) => {
    const query = SimulationCollection.where('isPublic', '==', true);
    return listRecords(req.data, query);
});

const startSimulation = onCall(async (req) => {
    const userId = req.auth!.uid;

    const simId = req.data.id;
    if (!simId) throw new ParamValidationError('Simulation ID is required');

    const simRef = SimulationCollection.doc(simId);
    const simulation = await simRef.get();
    const simulationData = simulation.data();

    if (!simulation.exists || !simulationData || simulationData.userId !== userId) {
        throw new ResourceNotFoundError('Simulation not found');
    }

    if (simulationData.status !== 'not_started' && simulationData.status !== 'stopped') {
        throw new ParamValidationError('Simulation is already started or finished');
    }

    await firestore.runTransaction(async (transaction) => {
        const sim = await transaction.get(simRef);
        const simData = sim.data();

        if (!sim.exists || !simData || (simData.status !== 'not_started' && simData.status !== 'stopped')) {
            return;
        }

        const environmentData = await getEnvironment(simData.environmentId, simData.userId);
        const agentsData = await getAgents(simData.agentIds, simData.userId);

        const environment = new Environment(environmentData.id, environmentData.name, environmentData.description);
        const agents = agentsData.map(
            (data) =>
                new Agent({
                    id: data.id,
                    name: data.name,
                    icon: data.icon,
                    description: data.description,
                    goal: data.goal,
                    actionDefinitions: lodash.uniq([...data.actions, 'exit']).reduce((acc, actionName) => {
                        acc[actionName] = getActionDefinition(actionName);
                        return acc;
                    }, {} as { [actionName: string]: ActionDefinitionType }),
                    stateDefinitions: [getStateDefinition('success')],
                    stateHistory: [],
                })
        );

        const llmName = DEFAULT_LLM_NAME;

        // need to create simulation first, so that agents can register environment
        await Simulation.create({
            id: simId,
            environment,
            agents,
            llmName,
            maxTurns: simData.maxTurns,
            startTime: new Date(),
            deleteOldMemories: false,
            simulationDocRef: simRef,
        });

        // Save agents and environment as simulation's sub-collection
        const agentsSubCollection = getSimulationAgentsCollection(simId);
        const envsSubCollection = getSimulationEnvironmentsCollection(simId);

        for (const agent of agents) {
            transaction.set(agentsSubCollection.doc(agent.id), agent.toObject());
        }

        transaction.set(envsSubCollection.doc(environment.id), environment.toObject());

        transaction.update(simRef, {
            llmName,
            status: 'running',
            runningStatus: 'waiting_for_next_turn',
            startedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        });
    });

    return { success: true };
});

const stopSimulation = onCall(async (req) => {
    const userId = req.auth!.uid;
    const simId = req.data.id;
    if (!simId) throw new ParamValidationError('Simulation ID is required');

    const simulation = await SimulationCollection.doc(simId).get();
    const simulationData = simulation.data();

    if (!simulation.exists || !simulationData || simulationData.userId !== userId) {
        throw new ResourceNotFoundError('Simulation not found');
    }

    if (simulationData.status !== 'running') {
        throw new ParamValidationError('Simulation is not running');
    }

    await firestore.runTransaction(async (transaction) => {
        const sim = await transaction.get(SimulationCollection.doc(simId));
        const simData = sim.data();

        if (!sim.exists || !simData || simData.status !== 'running') {
            return;
        }

        transaction.update(SimulationCollection.doc(simId), {
            status: 'stopped',
            updatedAt: FieldValue.serverTimestamp(),
        });
    });

    return { success: true };
});

const runOneSimulationTurn = functions
    .runWith({
        secrets: [...secretExposer.bundle],
        memory: '512MB',
        timeoutSeconds: 540,
    })
    .firestore.document(`${SimulationCollection.path}/{simId}`)
    .onUpdate(async (change, context) => {
        const simId = context.params.simId;
        // const updatedData = event.data?.after.data();

        let toRun = false;

        const simRef = SimulationCollection.doc(simId);

        await firestore.runTransaction(async (transaction) => {
            const sim = await transaction.get(simRef);
            const simData = sim.data();
            if (
                !sim.exists ||
                !simData ||
                simData.status !== 'running' ||
                simData.runningStatus !== 'waiting_for_next_turn'
            ) {
                return;
            }

            const maxTurns = simData.maxTurns;
            const nextTurn = (simData.currentTurn || 0) + 1;

            if (!maxTurns || nextTurn > maxTurns) {
                return;
            }

            transaction.update(simRef, {
                runningStatus: 'running_turn',
                currentTurn: nextTurn,
                updatedAt: FieldValue.serverTimestamp(),
            });

            toRun = true;
        });

        const sim = await simRef.get();
        const simData = sim.data();

        if (
            !toRun ||
            !sim.exists ||
            !simData ||
            simData.status !== 'running' ||
            simData.runningStatus !== 'running_turn'
        ) {
            return;
        }

        const maxTurns = simData.maxTurns;
        const currentTurn = simData.currentTurn;

        // Load agents and environment from simulation's sub-collection
        const agentsSubCollection = getSimulationAgentsCollection(simId);
        const envsSubCollection = getSimulationEnvironmentsCollection(simId);

        const environmentDoc = await envsSubCollection.doc(simData.environmentId).get();
        const environmentData = environmentDoc.data();

        const agentsQuery = await agentsSubCollection.get();
        const agentsData = agentsQuery.docs.map((doc) => doc.data()).filter((data) => data);

        if (!environmentData || agentsData.length === 0) {
            return;
        }

        const environment = Environment.fromObject(environmentData as any); // TODO: add type
        const agents = agentsData.map((data) => Agent.fromObject(data as any)); // TODO: add type

        const simulation = await Simulation.create({
            id: simId,
            llmName: simData.llmName,
            environment,
            agents,
            maxTurns,
            startTime: new Date(environment.startTime),
            deleteOldMemories: false,
            simulationDocRef: simRef,
        });

        await simulation.runOneTurn(currentTurn);

        await firestore.runTransaction(async (transaction) => {
            for (const agent of agents) {
                transaction.set(agentsSubCollection.doc(agent.id), agent.toObject());
            }

            transaction.set(envsSubCollection.doc(environment.id), environment.toObject());

            if (currentTurn >= maxTurns) {
                transaction.update(simRef, {
                    status: 'finished',
                    runningStatus: 'finished',
                    updatedAt: FieldValue.serverTimestamp(),
                    finishedAt: FieldValue.serverTimestamp(),
                });
            } else {
                transaction.update(simRef, {
                    runningStatus: 'waiting_for_next_turn',
                    updatedAt: FieldValue.serverTimestamp(),
                });
            }
        });
    });

export {
    createSimulation,
    getSimulation,
    updateSimulation,
    deleteSimulation,
    listMySimulations,
    listPublicSimulations,
    startSimulation,
    stopSimulation,
    runOneSimulationTurn,
};
