import { Query, getFirestore } from 'firebase-admin/firestore';

import { Pagination } from '../../postrefactor/shared';

const firestore = getFirestore();

// TODO: add schema and type

const SimulationCollection = firestore.collection('agent_simulations');
const EnvironmentCollection = firestore.collection('agent_environments');
const AgentCollection = firestore.collection('agent_agents');

function getSimulationAgentsCollection(simulationId: string) {
    return SimulationCollection.doc(simulationId).collection('simulation_agents');
}

function getSimulationEnvironmentsCollection(simulationId: string) {
    return SimulationCollection.doc(simulationId).collection('simulation_environments');
}

async function listRecords(data: Pagination, query: Query) {
    const pagination = Pagination.from(data);

    const totalPromise = query.count().get();

    for (const [key, direction] of pagination.getSort() || []) {
        query = query.orderBy(key, direction);
    }

    const snapshot = await query.offset(pagination.getOffset()).limit(pagination.getLimit()).get();

    const records = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));

    return {
        data: records,
        meta: {
            pageSize: pagination.pageSize,
            pageIndex: pagination.pageIndex,
            total: (await totalPromise).data().count,
        },
    };
}

async function deleteQueryBatch(query: Query) {
    const snapshot = await query.get();

    if (snapshot.size === 0) {
        // When there are no documents left, we are done
        return;
    }

    // Delete documents in a batch
    const batch = firestore.batch();
    snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });
    await batch.commit();

    // Recurse on the next process tick, to avoid exploding the stack.
    process.nextTick(async () => {
        await deleteQueryBatch(query);
    });
}

export {
    SimulationCollection,
    EnvironmentCollection,
    AgentCollection,
    listRecords,
    deleteQueryBatch,
    getSimulationAgentsCollection,
    getSimulationEnvironmentsCollection,
};
