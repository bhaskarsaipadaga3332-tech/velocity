export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  timestamp: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    participants: ['current-user', 'user-2'],
    lastMessage: "Great! Let's schedule our first session",
    lastMessageTime: '2024-03-15T14:30:00Z',
    unreadCount: 1,
  },
];

export const MOCK_MESSAGES: Message[] = [
  {
    id: 'msg-1',
    conversationId: 'conv-1',
    senderId: 'user-2',
    text: "Hi! I'm excited to start our skill swap!",
    timestamp: '2024-03-15T14:00:00Z',
    read: true,
  },
  {
    id: 'msg-2',
    conversationId: 'conv-1',
    senderId: 'current-user',
    text: "Me too! When would you like to have our first session?",
    timestamp: '2024-03-15T14:15:00Z',
    read: true,
  },
  {
    id: 'msg-3',
    conversationId: 'conv-1',
    senderId: 'user-2',
    text: "Great! Let's schedule our first session",
    timestamp: '2024-03-15T14:30:00Z',
    read: false,
  },
];
