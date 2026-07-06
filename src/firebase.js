import { initializeApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged as fbOnAuthStateChanged,
  createUserWithEmailAndPassword as fbSignUp,
  signInWithEmailAndPassword as fbSignIn,
  signOut as fbSignOut,
  updateProfile,
} from "firebase/auth";

const app = initializeApp({
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
});

const fbAuth = getAuth(app);

// Local persistence keeps the session across reloads AND offline launches.
const ready = setPersistence(fbAuth, browserLocalPersistence).catch(() => {});

const shape = (u) =>
  u ? { uid: u.uid, email: u.email, displayName: u.displayName || u.email.split("@")[0] } : null;

// Drop-in replacement for the mock `auth` object in App.jsx.
export const auth = {
  async init() { await ready; },
  get currentUser() { return shape(fbAuth.currentUser); },
  onAuthStateChanged(cb) {
    return fbOnAuthStateChanged(fbAuth, (u) => cb(shape(u)));
  },
  async createUserWithEmailAndPassword(email, password) {
    const cred = await fbSignUp(fbAuth, email, password);
    await updateProfile(cred.user, { displayName: email.split("@")[0] });
    return shape(cred.user);
  },
  async signInWithEmailAndPassword(email, password) {
    const cred = await fbSignIn(fbAuth, email, password);
    return shape(cred.user);
  },
  async signOut() { await fbSignOut(fbAuth); },
};
