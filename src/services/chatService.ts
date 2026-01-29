import { db, auth } from '@/config/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  getDocs,
  onSnapshot,
  Timestamp,
  doc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import { MOCK_MODE } from '@/config/appConfig';
import { MOCK_MESSAGES, MOCK_CONVERSATIONS, Message, Conversation } from '@/data/mockMessages';

let messagesState = [...MOCK_MESSAGES];
let conversationsState = [...MOCK_CONVERSATIONS];

export const chatService = {
  getConversations: async (): Promise<Conversation[]> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    if (MOCK_MODE) {
      return conversationsState;
    }

    try {
      const currentUserId = auth.currentUser?.uid;
      if (!currentUserId) throw new Error('Not authenticated');

      console.log('📥 Fetching conversations for user:', currentUserId);

      // Get all conversations where current user is a participant
      const conversationsRef = collection(db, 'conversations');
      const q = query(
        conversationsRef,
        where('participants', 'array-contains', currentUserId)
      );

      const snapshot = await getDocs(q);
      console.log('📊 Found conversations:', snapshot.size);
      
      const conversations = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          participants: data.participants || [],
          lastMessage: data.lastMessage || '',
          lastMessageTime: data.lastMessageTime?.toDate?.()?.toISOString() || data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          unreadCount: data.unreadCount?.[currentUserId] || 0,
        } as Conversation;
      });
      
      // Sort by lastMessageTime descending (newest first)
      conversations.sort((a, b) => 
        new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
      );
      
      console.log('✅ Returning', conversations.length, 'conversations');
      return conversations;
    } catch (error) {
      console.error('Failed to get conversations:', error);
      return [];
    }
  },

  getMessages: async (conversationId: string): Promise<Message[]> => {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    if (MOCK_MODE) {
      return messagesState.filter(m => m.conversationId === conversationId);
    }

    try {
      const messagesRef = collection(db, 'conversations', conversationId, 'messages');
      const q = query(messagesRef, orderBy('timestamp', 'asc'));
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          conversationId,
          senderId: data.senderId,
          text: data.text,
          timestamp: data.timestamp?.toDate?.()?.toISOString() || new Date().toISOString(),
          read: data.read || false,
        } as Message;
      });
    } catch (error) {
      console.error('Failed to get messages:', error);
      return [];
    }
  },

  sendMessage: async (conversationId: string, text: string): Promise<Message> => {
    await new Promise(resolve => setTimeout(resolve, 300));
    
    if (MOCK_MODE) {
      const newMessage: Message = {
        id: `msg-${Date.now()}`,
        conversationId,
        senderId: 'current-user',
        text,
        timestamp: new Date().toISOString(),
        read: true,
      };
      messagesState.push(newMessage);
      
      // Update conversation
      const conv = conversationsState.find(c => c.id === conversationId);
      if (conv) {
        conv.lastMessage = text;
        conv.lastMessageTime = newMessage.timestamp;
      }
      
      return newMessage;
    }

    try {
      const currentUserId = auth.currentUser?.uid;
      if (!currentUserId) throw new Error('Not authenticated');

      // Add message to subcollection
      const messagesRef = collection(db, 'conversations', conversationId, 'messages');
      const messageData = {
        senderId: currentUserId,
        text,
        timestamp: serverTimestamp(),
        read: false,
      };
      
      const docRef = await addDoc(messagesRef, messageData);

      // Update conversation last message
      const convRef = doc(db, 'conversations', conversationId);
      await updateDoc(convRef, {
        lastMessage: text,
        lastMessageTime: serverTimestamp(),
      });

      return {
        id: docRef.id,
        conversationId,
        senderId: currentUserId,
        text,
        timestamp: new Date().toISOString(),
        read: false,
      };
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

  subscribeToMessages: (conversationId: string, callback: (message: Message) => void): (() => void) => {
    if (MOCK_MODE) {
      // Simulate receiving a message after 3 seconds
      const timeout = setTimeout(() => {
        const mockReply: Message = {
          id: `msg-${Date.now()}`,
          conversationId,
          senderId: 'user-2',
          text: 'Sounds good! Looking forward to it 🎸',
          timestamp: new Date().toISOString(),
          read: false,
        };
        callback(mockReply);
      }, 3000);
      
      return () => clearTimeout(timeout);
    }

    try {
      const messagesRef = collection(db, 'conversations', conversationId, 'messages');
      const q = query(messagesRef, orderBy('timestamp', 'desc'));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data();
            const message: Message = {
              id: change.doc.id,
              conversationId,
              senderId: data.senderId,
              text: data.text,
              timestamp: data.timestamp?.toDate?.()?.toISOString() || new Date().toISOString(),
              read: data.read || false,
            };
            
            // Only notify about messages from others
            if (data.senderId !== auth.currentUser?.uid) {
              callback(message);
            }
          }
        });
      });

      return unsubscribe;
    } catch (error) {
      console.error('Failed to subscribe to messages:', error);
      return () => {};
    }
  },

  // Create a new conversation (called when a swap request is accepted)
  createConversation: async (participantIds: string[]): Promise<string> => {
    if (MOCK_MODE) {
      const newConv: Conversation = {
        id: `conv-${Date.now()}`,
        participants: participantIds,
        lastMessage: '',
        lastMessageTime: new Date().toISOString(),
        unreadCount: 0,
      };
      conversationsState.push(newConv);
      return newConv.id;
    }

    try {
      const conversationsRef = collection(db, 'conversations');
      const sortedIds = participantIds.sort();
      
      console.log('🔍 Looking for existing conversation between:', sortedIds);
      
      // Check if conversation already exists by querying all conversations
      // and filtering manually (Firestore doesn't support array equality well)
      const allConversations = await getDocs(conversationsRef);
      
      for (const doc of allConversations.docs) {
        const data = doc.data();
        const docParticipants = (data.participants || []).sort();
        
        // Check if the participants match
        if (docParticipants.length === sortedIds.length && 
            docParticipants.every((val: string, idx: number) => val === sortedIds[idx])) {
          console.log('✅ Found existing conversation:', doc.id);
          return doc.id;
        }
      }

      console.log('🆕 Creating new conversation...');
      
      // Create new conversation
      const docRef = await addDoc(conversationsRef, {
        participants: sortedIds,
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
        unreadCount: {},
        createdAt: serverTimestamp(),
      });

      console.log('✅ Conversation created:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.error('❌ Failed to create conversation:', error);
      throw error;
    }
  },
};
