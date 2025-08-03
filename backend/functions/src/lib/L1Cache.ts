import * as functions from 'firebase-functions';

// https://stackoverflow.com/a/72115223
function encodeKey(s: string) {
    return s.replace(/[.$[\]#/%]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

async function getCachedData(db: FirebaseFirestore.Firestore, key: string) {
    try {
        const cacheRef = db.collection('L1Cache').doc(encodeKey(key));
        const cacheDoc = await cacheRef.get();
        return cacheDoc.data();
    } catch (error) {
        functions.logger.error(error);
        return undefined;
    }
}

async function setCachedData(db: FirebaseFirestore.Firestore, key: string, data: any) {
    try {
        const cacheRef = db.collection('L1Cache').doc(encodeKey(key));
        await cacheRef.set(data);
    } catch (error) {
        functions.logger.error(error);
    }
}

export { getCachedData, setCachedData };
