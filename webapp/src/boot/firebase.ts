import {boot} from 'quasar/wrappers';
import {auth} from 'src/fb';
import {onAuthStateChanged, User as FirebaseUser} from 'firebase/auth';
import {useUserStore} from 'src/stores/user-store';

export default boot(async ({router, urlPath, redirect, store}) => {
  // Get the Firebase user
  const checkAuthStatus = () => {
    return new Promise<FirebaseUser | boolean>((resolve, reject) => {
      try {
        onAuthStateChanged(auth, (userInfo) => {
          const userStore = useUserStore(store);
          if ((userInfo && userInfo.providerData[0].providerId !== 'password') || (userInfo && userInfo.emailVerified && userInfo.providerData[0].providerId === 'password')) {
            userStore.setUser(userInfo)
            resolve(userInfo)
          } else {
            auth.signOut();
            // Clear the Pinia user state
            userStore.$reset();
            // Resolve with false
            resolve(false);
          }
        });
      } catch (err) {
        reject('Firebase Auth api failed');
      }
    });
  };
  // Navigate based on user status
  router.beforeEach(async(to, from, next) => {
    const firebaseUser = await checkAuthStatus();
    if (!firebaseUser && to.meta.requiresAuth) {
      next({name: 'landing'});
    }
    next();
  });
});
