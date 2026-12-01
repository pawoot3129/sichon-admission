// ไฟล์: lib/firebase.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQO3WqIhyTphSGUnEZYM0J5_76L62yVn4",
  authDomain: "sichon-admission.firebaseapp.com",
  projectId: "sichon-admission",
  storageBucket: "sichon-admission.firebasestorage.app",
  messagingSenderId: "1034989974112",
  appId: "1:1034989974112:web:fe7d5375741a04cc29c905",
  measurementId: "G-TXT6ZWW3J7"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { db };