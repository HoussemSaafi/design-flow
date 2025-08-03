import { ParamValidationError, ResourceNotFoundError } from 'civkit';
import Ajv, { JTDDataType } from 'ajv/dist/jtd';
import { FieldValue } from 'firebase-admin/firestore';
import lodash from 'lodash';

import { onCall } from '../../lib/firebaseHttpsFunctions';
import { AgentCollection, listRecords } from '../database';

const properties = {
    name: { type: 'string' },
    icon: { type: 'string' },
    description: { type: 'string' },
    actions: { elements: { type: 'string' } },
    goal: { type: 'string' },
    isPublic: { type: 'boolean' },
} as const;

const ajv = new Ajv({ allErrors: true });

const createAgentSchema = {
    additionalProperties: false,
    properties: {
        ...properties,
    },
    optionalProperties: {},
} as const;

const updateAgentSchema = {
    additionalProperties: false,
    properties: {
        id: { type: 'string' },
    },
    optionalProperties: {
        ...properties,
    },
} as const;

type CreateAgentData = JTDDataType<typeof createAgentSchema>;
const validateCreateAgentData = ajv.compile(createAgentSchema);

type UpdateAgentData = JTDDataType<typeof updateAgentSchema>;
const validateUpdateAgentData = ajv.compile(updateAgentSchema);

const createAgent = onCall<CreateAgentData>(async (req) => {
    const { data } = req;

    const valid = validateCreateAgentData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateCreateAgentData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    const userId = req.auth!.uid;

    const docRef = await AgentCollection.add({
        ...data,
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        userId,
        createdAt: FieldValue.serverTimestamp(),
    });

    const newAgent = await docRef.get();
    return { agent: { ...newAgent.data(), id: docRef.id } };
});

const getAgent = onCall(async (req) => {
    const userId = req.auth!.uid;

    const agentId = req.data.id;
    if (!agentId) throw new ParamValidationError('Agent ID is required');

    const agent = await AgentCollection.doc(agentId).get();
    const agentData = agent.data();

    if (!agent.exists || !agentData) throw new ResourceNotFoundError('Agent not found');
    if (agentData.userId !== userId && !agentData.isPublic) throw new ResourceNotFoundError('Agent not found');

    // TODO: convert agent to JSON/plain object. Where to put this logic?

    return { agent: agentData };
});

const updateAgent = onCall<UpdateAgentData>(async (req) => {
    const userId = req.auth!.uid;
    const { data } = req;

    const valid = validateUpdateAgentData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateUpdateAgentData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    const agent = await AgentCollection.doc(data.id).get();
    const agentData = agent.data();

    if (!agent.exists || !agentData || agentData.userId !== userId) throw new ResourceNotFoundError('Agent not found');

    await AgentCollection.doc(data.id).update({
        ...lodash.omit(data, 'id'),
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        updatedAt: FieldValue.serverTimestamp(),
    });

    const updatedAgent = await AgentCollection.doc(data.id).get();
    return { agent: { ...updatedAgent.data(), id: updatedAgent.id } };
});

const deleteAgent = onCall(async (req) => {
    const userId = req.auth!.uid;

    const agentId = req.data.id;
    if (!agentId) throw new ParamValidationError('Agent ID is required');

    const agent = await AgentCollection.doc(agentId).get();
    const agentData = agent.data();

    if (!agent.exists || !agentData || agentData.userId !== userId) throw new ResourceNotFoundError('Agent not found');

    await AgentCollection.doc(agentId).delete();

    return { success: true };
});

const listMyAgents = onCall(async (req) => {
    const userId = req.auth!.uid;
    const query = AgentCollection.where('userId', '==', userId);
    return listRecords(req.data, query);
});

const listPublicAgents = onCall(async (req) => {
    const query = AgentCollection.where('isPublic', '==', true);
    return listRecords(req.data, query);
});

export { createAgent, getAgent, updateAgent, deleteAgent, listMyAgents, listPublicAgents };
