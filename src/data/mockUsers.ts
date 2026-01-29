export interface User {
  id: string;
  name: string;
  email: string;
  photo: string;
  bio: string;
  university: string;
  knows: string[];
  wants: string[];
  rating: number;
  sessionsCompleted: number;
  joinedAt: string;
}

export const MOCK_USERS: User[] = [
  {
    id: 'user-1',
    name: 'Alex Chen',
    email: 'alex@university.edu',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
    bio: 'CS major passionate about teaching Python and learning guitar',
    university: 'Stanford University',
    knows: ['python', 'javascript', 'react'],
    wants: ['guitar', 'spanish'],
    rating: 4.8,
    sessionsCompleted: 12,
    joinedAt: '2024-01-15',
  },
  {
    id: 'user-2',
    name: 'Maya Patel',
    email: 'maya@university.edu',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face',
    bio: 'Music major and fluent Spanish speaker looking to learn coding',
    university: 'MIT',
    knows: ['guitar', 'piano', 'spanish'],
    wants: ['python', 'javascript'],
    rating: 4.9,
    sessionsCompleted: 24,
    joinedAt: '2023-11-20',
  },
  {
    id: 'user-3',
    name: 'Jordan Smith',
    email: 'jordan@university.edu',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
    bio: 'Design student with a love for French culture',
    university: 'Parsons School of Design',
    knows: ['ui-design', 'figma', 'illustration'],
    wants: ['french', 'photography'],
    rating: 4.7,
    sessionsCompleted: 8,
    joinedAt: '2024-02-01',
  },
  {
    id: 'user-4',
    name: 'Sam Lee',
    email: 'sam@university.edu',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face',
    bio: 'Math tutor interested in music production',
    university: 'UC Berkeley',
    knows: ['math', 'physics', 'economics'],
    wants: ['music-production', 'drums'],
    rating: 4.6,
    sessionsCompleted: 18,
    joinedAt: '2023-10-05',
  },
  {
    id: 'user-5',
    name: 'Taylor Morgan',
    email: 'taylor@university.edu',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
    bio: 'Full-stack developer who wants to improve cooking skills',
    university: 'Georgia Tech',
    knows: ['javascript', 'typescript', 'react', 'python'],
    wants: ['cooking', 'photography'],
    rating: 4.9,
    sessionsCompleted: 31,
    joinedAt: '2023-08-12',
  },
  {
    id: 'user-6',
    name: 'Riley Johnson',
    email: 'riley@university.edu',
    photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=face',
    bio: 'Culinary arts student learning to code',
    university: 'Culinary Institute of America',
    knows: ['cooking', 'photography'],
    wants: ['python', 'react', 'ui-design'],
    rating: 4.5,
    sessionsCompleted: 6,
    joinedAt: '2024-03-01',
  },
];

export const CURRENT_USER: User = {
  id: 'current-user',
  name: 'You',
  email: 'you@university.edu',
  photo: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face',
  bio: 'Excited to swap skills and learn new things!',
  university: 'Your University',
  knows: ['react', 'typescript'],
  wants: ['guitar', 'spanish', 'cooking'],
  rating: 5.0,
  sessionsCompleted: 0,
  joinedAt: new Date().toISOString().split('T')[0],
};
