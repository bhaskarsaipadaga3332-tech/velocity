import { MOCK_MODE } from '@/config/appConfig';
import { MOCK_USERS, CURRENT_USER, User } from '@/data/mockUsers';
import { userService } from './userService';

export interface Match {
  user: User;
  type: 'two-way' | 'one-way';
  theyTeach: string[];
  youTeach: string[];
}

const findMatches = (currentUser: User, allUsers: User[]): Match[] => {
  const matches: Match[] = [];

  for (const user of allUsers) {
    if (user.id === currentUser.id) continue;

    // Skills they can teach you (what you want & they know)
    const theyTeach = currentUser.wants.filter(skill => user.knows.includes(skill));
    
    // Skills you can teach them (what they want & you know)
    const youTeach = user.wants.filter(skill => currentUser.knows.includes(skill));

    if (theyTeach.length > 0 && youTeach.length > 0) {
      matches.push({
        user,
        type: 'two-way',
        theyTeach,
        youTeach,
      });
    } else if (theyTeach.length > 0) {
      matches.push({
        user,
        type: 'one-way',
        theyTeach,
        youTeach: [],
      });
    }
  }

  // Sort: two-way matches first, then by rating
  return matches.sort((a, b) => {
    if (a.type === 'two-way' && b.type === 'one-way') return -1;
    if (a.type === 'one-way' && b.type === 'two-way') return 1;
    return b.user.rating - a.user.rating;
  });
};

export const matchService = {
  getAllMatches: async (): Promise<Match[]> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    if (MOCK_MODE) {
      return findMatches(CURRENT_USER, MOCK_USERS);
    }
    
    try {
      // Get current user and all users from Firestore
      const currentUser = await userService.getCurrentUser();
      const allUsers = await userService.getUsers();
      
      console.log(`🔍 Finding matches for ${currentUser.name} from ${allUsers.length} users`);
      const matches = findMatches(currentUser, allUsers);
      console.log(`✅ Found ${matches.length} matches`);
      
      return matches;
    } catch (error) {
      console.error('❌ Failed to get matches:', error);
      throw new Error('Failed to load matches');
    }
  },

  getTwoWayMatches: async (): Promise<Match[]> => {
    const matches = await matchService.getAllMatches();
    return matches.filter(m => m.type === 'two-way');
  },

  getOneWayMatches: async (): Promise<Match[]> => {
    const matches = await matchService.getAllMatches();
    return matches.filter(m => m.type === 'one-way');
  },
};
