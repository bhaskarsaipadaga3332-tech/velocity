import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from '@/config/firebase';
import { MOCK_MODE } from '@/config/appConfig';
import { CURRENT_USER } from '@/data/mockUsers';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  photo: string;
}

const mockSignIn = async (): Promise<AuthUser> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  return {
    id: CURRENT_USER.id,
    name: CURRENT_USER.name,
    email: CURRENT_USER.email,
    photo: CURRENT_USER.photo,
  };
};

const liveSignIn = async (): Promise<AuthUser> => {
  try {
    console.log('🔐 Starting Google Sign-In...');
    
    // Sign in with Google popup
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    console.log('✅ Google Sign-In successful:', user.email);
    
    // Check if user exists in Firestore
    const userDocRef = doc(db, 'users', user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      // Create new user document
      console.log('📝 Creating new user profile...');
      await setDoc(userDocRef, {
        name: user.displayName || 'User',
        email: user.email || '',
        photo: user.photoURL || 'https://via.placeholder.com/200',
        bio: 'New to SkillSwap',
        university: '',
        knows: [],
        wants: [],
        rating: 0,
        sessionsCompleted: 0,
        joinedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    
    return {
      id: user.uid,
      name: user.displayName || 'User',
      email: user.email || '',
      photo: user.photoURL || 'https://via.placeholder.com/200',
    };
  } catch (error: any) {
    console.error('❌ Sign-in failed:', error);
    
    if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('Sign-in cancelled. Please try again.');
    } else if (error.code === 'auth/popup-blocked') {
      throw new Error('Popup blocked. Please allow popups for this site.');
    } else {
      throw new Error(`Sign-in failed: ${error.message}`);
    }
  }
};

export const authService = {
  signInWithGoogle: async (): Promise<AuthUser> => {
    if (MOCK_MODE) {
      return mockSignIn();
    }
    return liveSignIn();
  },

  signOut: async (): Promise<void> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 300));
    } else {
      await firebaseSignOut(auth);
      console.log('👋 Signed out successfully');
    }
  },

  getCurrentUser: (): AuthUser | null => {
    if (MOCK_MODE) {
      return {
        id: CURRENT_USER.id,
        name: CURRENT_USER.name,
        email: CURRENT_USER.email,
        photo: CURRENT_USER.photo,
      };
    }
    
    const user = auth.currentUser;
    if (!user) return null;
    
    return {
      id: user.uid,
      name: user.displayName || 'User',
      email: user.email || '',
      photo: user.photoURL || 'https://via.placeholder.com/200',
    };
  },

  onAuthStateChange: (callback: (user: AuthUser | null) => void) => {
    if (MOCK_MODE) {
      callback(authService.getCurrentUser());
      return () => {};
    }
    
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        callback({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || 'User',
          email: firebaseUser.email || '',
          photo: firebaseUser.photoURL || 'https://via.placeholder.com/200',
        });
      } else {
        callback(null);
      }
    });
  },
};
