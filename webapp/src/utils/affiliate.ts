import { httpsCallable, connectFunctionsEmulator } from 'firebase/functions';
// connectFunctionsEmulator(functions, 'localhost', 5001);

import { functions } from '../fb';

async function affiliateLinkAccess(affiliateId: string) {
  const fn = httpsCallable(functions, 'affiliateLinkAccess');
  try {
    await fn({ affiliateId });
  } catch (err) {
    console.error(err);
  }
}

export { affiliateLinkAccess };
