/**
 * Data Migration Script
 * This script pushes mock user data to Firestore
 * Run once to populate the database with initial data
 */

import { collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { MOCK_USERS, CURRENT_USER } from '../data/mockUsers';

const migrateUsers = async () => {
  console.log('🚀 Starting data migration to Firestore...');
  console.log('📊 Database instance:', db ? 'Connected' : 'Not connected');
  
  try {
    const usersCollection = collection(db, 'users');
    console.log('📁 Collection reference created');
    
    // Add all mock users
    const allUsers = [...MOCK_USERS, CURRENT_USER];
    
    for (const user of allUsers) {
      console.log(`📝 Migrating: ${user.name}...`);
      const userRef = doc(usersCollection, user.id);
      
      const userData = {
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
      };
      
      await setDoc(userRef, userData);
      console.log(`✅ Migrated user: ${user.name} (${user.id})`);
    }
    
    // Verify migration
    const snapshot = await getDocs(usersCollection);
    console.log(`\n✨ Migration complete! ${snapshot.size} users in Firestore.`);
    
    // List all migrated users
    console.log('\n📋 Migrated users:');
    snapshot.forEach((doc) => {
      const data = doc.data();
      console.log(`  - ${data.name} | Knows: ${data.knows.join(', ')} | Wants: ${data.wants.join(', ')}`);
    });
    
    return { success: true, count: snapshot.size };
  } catch (error) {
    console.error('❌ Migration failed:', error);
    return { success: false, error };
  }
};

export { migrateUsers };
