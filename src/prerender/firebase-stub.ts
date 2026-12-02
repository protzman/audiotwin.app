/** Stand-in for @/lib/firebase during the prerender build: no Firebase in Node. */
export const firebaseApp = {};
export const useEmulators = false;
export const auth = { currentUser: null };
