import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { MOCK_MODE } from '@/config/appConfig';
import { MOCK_USERS, CURRENT_USER, User } from '@/data/mockUsers';

let mockUsersState = [...MOCK_USERS];
let currentUserState = { ...CURRENT_USER };

export const userService = {
  getUsers: async (): Promise<User[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    if (MOCK_MODE) {
      return mockUsersState;
    }
    
    try {
      const usersCollection = collection(db, 'users');
      const snapshot = await getDocs(usersCollection);
      const users: User[] = [];
      
      snapshot.forEach((doc) => {
        users.push({ id: doc.id, ...doc.data() } as User);
      });
      
      console.log(`📊 Loaded ${users.length} users from Firestore`);
      return users;
    } catch (error) {
      console.error('❌ Failed to load users:', error);
      throw new Error('Failed to load users from database');
    }
  },

  getUserById: async (id: string): Promise<User | null> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    if (MOCK_MODE) {
      if (id === 'current-user') return currentUserState;
      return mockUsersState.find(u => u.id === id) || null;
    }
    
    try {
      const userRef = doc(db, 'users', id);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        console.log(`❌ User ${id} not found`);
        return null;
      }
      
      return { id: userDoc.id, ...userDoc.data() } as User;
    } catch (error) {
      console.error('❌ Failed to load user:', error);
      throw new Error('Failed to load user from database');
    }
  },

  getCurrentUser: async (): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    if (MOCK_MODE) {
      return currentUserState;
    }
    
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No user logged in');
    }
    
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        // Create new user document if it doesn't exist
        const newUser: User = {
          id: currentUser.uid,
          name: currentUser.displayName || 'User',
          email: currentUser.email || '',
          photo: currentUser.photoURL || 'https://via.placeholder.com/200',
          bio: '',
          university: '',
          knows: [],
          wants: [],
          rating: 0,
          sessionsCompleted: 0,
          joinedAt: new Date().toISOString(),
        };
        
        await setDoc(userRef, newUser);
        console.log('✅ Created new user profile');
        return newUser;
      }
      
      return { id: userDoc.id, ...userDoc.data() } as User;
    } catch (error) {
      console.error('❌ Failed to load current user:', error);
      throw new Error('Failed to load user profile');
    }
  },

  saveUserProfile: async (profile: Partial<User>): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 400));
    
    if (MOCK_MODE) {
      currentUserState = { ...currentUserState, ...profile };
      return currentUserState;
    }
    
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No user logged in');
    }
    
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      
      // Update only provided fields
      await updateDoc(userRef, {
        ...profile,
        updatedAt: new Date().toISOString(),
      });
      
      console.log('✅ Profile saved successfully');
      
      // Return updated user
      const updatedDoc = await getDoc(userRef);
      return { id: updatedDoc.id, ...updatedDoc.data() } as User;
    } catch (error) {
      console.error('❌ Failed to save profile:', error);
      throw new Error('Failed to save profile to database');
    }
  },

  updateSkills: async (knows: string[], wants: string[]): Promise<User> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    if (MOCK_MODE) {
      currentUserState = { ...currentUserState, knows, wants };
      return currentUserState;
    }
    
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No user logged in');
    }
    
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      
      await updateDoc(userRef, {
        knows,
        wants,
        updatedAt: new Date().toISOString(),
      });
      
      console.log('✅ Skills updated successfully');
      
      // Return updated user
      const updatedDoc = await getDoc(userRef);
      return { id: updatedDoc.id, ...updatedDoc.data() } as User;
    } catch (error) {
      console.error('❌ Failed to update skills:', error);
      throw new Error('Failed to update skills in database');
    }
  },
};
