export type RequestStatus = 'pending' | 'accepted' | 'declined';

export interface SkillRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  skillOffered: string;
  skillWanted: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
}

export const MOCK_REQUESTS: SkillRequest[] = [
  {
    id: 'req-1',
    fromUserId: 'user-2',
    toUserId: 'current-user',
    skillOffered: 'guitar',
    skillWanted: 'react',
    message: "Hey! I'd love to learn React from you. I can teach you guitar in exchange - been playing for 8 years!",
    status: 'pending',
    createdAt: '2024-03-15T10:30:00Z',
  },
  {
    id: 'req-2',
    fromUserId: 'user-6',
    toUserId: 'current-user',
    skillOffered: 'cooking',
    skillWanted: 'react',
    message: "I'm a culinary arts student and would love to swap skills! I can teach you cooking basics.",
    status: 'pending',
    createdAt: '2024-03-14T15:45:00Z',
  },
];

export const MOCK_SENT_REQUESTS: SkillRequest[] = [
  {
    id: 'sent-1',
    fromUserId: 'current-user',
    toUserId: 'user-2',
    skillOffered: 'typescript',
    skillWanted: 'spanish',
    message: "Would love to practice Spanish with you! I can help with TypeScript in return.",
    status: 'accepted',
    createdAt: '2024-03-10T09:00:00Z',
  },
];
