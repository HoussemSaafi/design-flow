import { ParamValidationError, ResourceNotFoundError } from 'civkit';
import Ajv, { JTDDataType } from 'ajv/dist/jtd';
import { FieldValue } from 'firebase-admin/firestore';
import lodash from 'lodash';

import { onCall } from '../../lib/firebaseHttpsFunctions';
import { EnvironmentCollection, listRecords } from '../database';

const environmentProperties = {
    name: { type: 'string' },
    icon: { type: 'string' },
    description: { type: 'string' },
    isPublic: { type: 'boolean' },
} as const;

const ajv = new Ajv({ allErrors: true });

const createEnvironmentSchema = {
    additionalProperties: false,
    properties: {
        ...environmentProperties,
    },
    optionalProperties: {},
} as const;

const updateEnvironmentSchema = {
    additionalProperties: false,
    properties: {
        id: { type: 'string' },
    },
    optionalProperties: {
        ...environmentProperties,
    },
} as const;

type CreateEnvironmentData = JTDDataType<typeof createEnvironmentSchema>;
const validateCreateEnvironmentData = ajv.compile(createEnvironmentSchema);

type UpdateEnvironmentData = JTDDataType<typeof updateEnvironmentSchema>;
const validateUpdateEnvironmentData = ajv.compile(updateEnvironmentSchema);

const createEnvironment = onCall<CreateEnvironmentData>(async (req) => {
    const { data } = req;

    const valid = validateCreateEnvironmentData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateCreateEnvironmentData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    const userId = req.auth!.uid;

    const docRef = await EnvironmentCollection.add({
        ...data,
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        userId,
        createdAt: FieldValue.serverTimestamp(),
    });

    const newEnvironment = await docRef.get();
    return { environment: { ...newEnvironment.data(), id: docRef.id } };
});

const getEnvironment = onCall(async (req) => {
    const userId = req.auth!.uid;

    const environmentId = req.data.id;
    if (!environmentId) throw new ParamValidationError('Environment ID is required');

    const environment = await EnvironmentCollection.doc(environmentId).get();
    const environmentData = environment.data();

    if (!environment.exists || !environmentData) throw new ResourceNotFoundError('Environment not found');
    if (environmentData.userId !== userId && !environmentData.isPublic)
        throw new ResourceNotFoundError('Environment not found');

    return { environment: { ...environmentData, id: environmentId } };
});

const updateEnvironment = onCall<UpdateEnvironmentData>(async (req) => {
    const userId = req.auth!.uid;
    const { data } = req;

    const valid = validateUpdateEnvironmentData(data);
    if (!valid) {
        const errors = ajv.errorsText(validateUpdateEnvironmentData.errors, { dataVar: 'data' });
        throw new ParamValidationError(errors);
    }

    const environment = await EnvironmentCollection.doc(data.id).get();
    const environmentData = environment.data();

    if (!environment.exists || !environmentData || environmentData.userId !== userId)
        throw new ResourceNotFoundError('Environment not found');

    await EnvironmentCollection.doc(data.id).update({
        ...lodash.omit(data, 'id'),
        isPublic: true, // TODO: in the future, allow only paid user to choose whether to make agent public or not
        updatedAt: FieldValue.serverTimestamp(),
    });

    const updatedEnvironment = await EnvironmentCollection.doc(data.id).get();
    return { environment: { ...updatedEnvironment.data(), id: updatedEnvironment.id } };
});

const deleteEnvironment = onCall(async (req) => {
    const userId = req.auth!.uid;

    const environmentId = req.data.id;
    if (!environmentId) throw new ParamValidationError('Environment ID is required');

    const environment = await EnvironmentCollection.doc(environmentId).get();
    const environmentData = environment.data();

    if (!environment.exists || !environmentData || environmentData.userId !== userId)
        throw new ResourceNotFoundError('Environment not found');

    await EnvironmentCollection.doc(environmentId).delete();

    return { success: true };
});

const listMyEnvironments = onCall(async (req) => {
    const userId = req.auth!.uid;
    const query = EnvironmentCollection.where('userId', '==', userId);
    return listRecords(req.data, query);
});

const listPublicEnvironments = onCall(async (req) => {
    const query = EnvironmentCollection.where('isPublic', '==', true);
    return listRecords(req.data, query);
});

export {
    createEnvironment,
    getEnvironment,
    updateEnvironment,
    deleteEnvironment,
    listMyEnvironments,
    listPublicEnvironments,
};
