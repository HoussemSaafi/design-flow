import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: 'AIzaSyD8ts1fEl_7ubrhwa2oeQUGxhYS12xgQb8',
  authDomain: window.location.hostname.startsWith('localhost') ? 'prompt-ops.firebaseapp.com' : window.location.hostname,
  projectId: 'prompt-ops',
  storageBucket: 'prompt-ops.appspot.com',
  messagingSenderId: '638671243057',
  appId: '1:638671243057:web:4a9a2439e6cf10238c5210',
  measurementId: 'G-EXFL7DCBKN',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const functions = getFunctions(app);
const db = getFirestore(app);
const analytics = getAnalytics(app);


const EMULATE = Boolean(globalThis.process.env.FIREBASE_EMULATE);

let apiBaseUrl = 'https://us-central1-prompt-ops.cloudfunctions.net';

if (EMULATE) {
  connectFunctionsEmulator(functions, 'localhost', 5001);
  connectFirestoreEmulator(db, 'localhost', 9098);
  connectAuthEmulator(auth, 'http://localhost:9099');

  apiBaseUrl = 'http://localhost:5001/prompt-ops/us-central1';
}

export { auth, functions, db, analytics, apiBaseUrl };
