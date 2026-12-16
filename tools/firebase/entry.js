// Firebase para Turnito: lo justo para cuentas (Auth + Firestore).
export { initializeApp } from "firebase/app";
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithCredential, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
export { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
