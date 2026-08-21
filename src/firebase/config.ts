import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, disableNetwork } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBxNrprMOTCqHIpxqZ482SZE09YkrY8CXE",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "iv-goa.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "iv-goa",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://iv-goa-default-rtdb.asia-southeast1.firebasedatabase.app",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "iv-goa.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "1081563430042",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:1081563430042:web:6431c38b5058f295063323",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-314PZY3GBW"
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const rtdb = getDatabase(app);

// If running with placeholder credentials, disable network to operate instantly in offline cache mode
if (typeof window !== "undefined" && firebaseConfig.projectId === "placeholder-project-id") {
  disableNetwork(db).catch((err) => {
    console.error("Failed to disable Firestore network:", err);
  });
}

export { app, db, rtdb };
