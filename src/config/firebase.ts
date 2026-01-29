import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Firebase configuration - Using direct values for now
// TODO: Switch to environment variables in production
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBPNNVGzwrFkXX1RqXQEe7JVWkvIImMsBc",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "skillshare-29d16.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "skillshare-29d16",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "skillshare-29d16.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1064326107382",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1064326107382:web:34820be8b89b3195281cd7",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-R1Y3N1082J"
};

// Log config to verify (remove in production)
console.log('🔥 Firebase Config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  hasApiKey: !!firebaseConfig.apiKey
});

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Analytics (optional, only in browser)
let analytics;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}
export { analytics };

// Minimal Google provider configuration - no extra scopes needed
// Only requests basic profile and email (default scopes)
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export default app;
