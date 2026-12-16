// Firebase para Turnito: lo justo para cuentas (Auth + Firestore).
export { initializeApp } from "firebase/app";
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithCredential, signInWithPopup, signOut, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, deleteUser } from "firebase/auth";
export { initializeFirestore, persistentLocalCache, memoryLocalCache, doc, collection, getDoc, getDocs,
  setDoc, updateDoc, deleteDoc, deleteField, writeBatch, onSnapshot, serverTimestamp, waitForPendingWrites,
  query, where, orderBy, limit } from "firebase/firestore";
