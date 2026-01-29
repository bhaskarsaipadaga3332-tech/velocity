/**
 * Auto-migration utility
 * Automatically migrates mock data to Firestore on first app load
 */

import { collection, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { MOCK_USERS, CURRENT_USER } from '@/data/mockUsers';

const MIGRATION_KEY = 'skillswap_data_migrated';

export const autoMigrateData = async (): Promise<boolean> => {
  // Check if migration already done
  const alreadyMigrated = localStorage.getItem(MIGRATION_KEY);
  if (alreadyMigrated === 'true') {
    console.log('✅ Data already migrated');
    return true;
  }

  try {
    console.log('🚀 Auto-migration started...');
    
    // Check if users collection is empty
    const usersCollection = collection(db, 'users');
    const snapshot = await getDocs(usersCollection);
    
    if (snapshot.size > 0) {
      console.log(`📊 Database already has ${snapshot.size} users`);
      localStorage.setItem(MIGRATION_KEY, 'true');
      return true;
    }

    // Migrate all users
    const allUsers = [...MOCK_USERS, CURRENT_USER];
    console.log(`📝 Migrating ${allUsers.length} users...`);
    
    for (const user of allUsers) {
      const userRef = doc(usersCollection, user.id);
      await setDoc(userRef, {
        name: user.name,
        email: user.email,
        photo: user.photo,
        bio: user.bio,
        university: user.university,
        knows: user.knows,
        wants: user.wants,
        rating: user.rating,
        sessionsCompleted: user.sessionsCompleted,
        joinedAt: user.joinedAt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    localStorage.setItem(MIGRATION_KEY, 'true');
    console.log('✨ Auto-migration completed successfully!');
    return true;
  } catch (error) {
    console.error('❌ Auto-migration failed:', error);
    return false;
  }
};
