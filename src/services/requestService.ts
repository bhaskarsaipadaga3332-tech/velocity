import { collection, doc, addDoc, getDocs, updateDoc, query, where, onSnapshot, Timestamp, getDoc } from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { MOCK_MODE } from '@/config/appConfig';
import { MOCK_REQUESTS, MOCK_SENT_REQUESTS, SkillRequest, RequestStatus } from '@/data/mockRequests';

let requestsState = [...MOCK_REQUESTS];
let sentRequestsState = [...MOCK_SENT_REQUESTS];

export interface SwapRequest {
  id: string;
  requesterId: string;
  receiverId: string;
  requesterName: string;
  receiverName: string;
  requesterPhoto: string;
  receiverPhoto: string;
  message: string;
  matchType: 'two-way' | 'one-way';
  skillsOffered: string[];
  skillsRequested: string[];
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  updatedAt: string;
  respondedAt: string | null;
}

export const requestService = {
  // Send a new swap request
  sendRequest: async (data: {
    receiverId: string;
    receiverName: string;
    receiverPhoto: string;
    message: string;
    matchType: 'two-way' | 'one-way';
    skillsOffered: string[];
    skillsRequested: string[];
  }): Promise<SwapRequest> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const newRequest: any = {
        id: `req-${Date.now()}`,
        fromUserId: 'current-user',
        toUserId: data.receiverId,
        message: data.message,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      sentRequestsState.push(newRequest);
      return newRequest;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      // Check for duplicate request
      const requestsRef = collection(db, 'swapRequests');
      const duplicateQuery = query(
        requestsRef,
        where('requesterId', '==', currentUser.uid),
        where('receiverId', '==', data.receiverId),
        where('status', 'in', ['pending', 'accepted'])
      );
      const duplicates = await getDocs(duplicateQuery);
      
      if (!duplicates.empty) {
        throw new Error('You already have a pending or accepted request with this user');
      }

      const now = new Date().toISOString();
      const requestData = {
        requesterId: currentUser.uid,
        receiverId: data.receiverId,
        requesterName: currentUser.displayName || 'User',
        receiverName: data.receiverName,
        requesterPhoto: currentUser.photoURL || '',
        receiverPhoto: data.receiverPhoto,
        message: data.message,
        matchType: data.matchType,
        skillsOffered: data.skillsOffered,
        skillsRequested: data.skillsRequested,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        respondedAt: null,
      };

      const docRef = await addDoc(requestsRef, requestData);
      console.log('✅ Request sent:', docRef.id);

      return { id: docRef.id, ...requestData } as SwapRequest;
    } catch (error: any) {
      console.error('❌ Failed to send request:', error);
      throw error;
    }
  },

  // Get requests I've received (incoming)
  getReceivedRequests: async (): Promise<SwapRequest[]> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 300));
      return requestsState as any;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      const requestsRef = collection(db, 'swapRequests');
      const q = query(requestsRef, where('receiverId', '==', currentUser.uid));
      const snapshot = await getDocs(q);

      const requests: SwapRequest[] = [];
      snapshot.forEach((doc) => {
        requests.push({ id: doc.id, ...doc.data() } as SwapRequest);
      });

      // Sort by createdAt descending
      requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      console.log(`📥 Loaded ${requests.length} received requests`);
      return requests;
    } catch (error) {
      console.error('❌ Failed to load received requests:', error);
      throw new Error('Failed to load requests');
    }
  },

  // Get requests I've sent
  getSentRequests: async (): Promise<SwapRequest[]> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 300));
      return sentRequestsState as any;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      const requestsRef = collection(db, 'swapRequests');
      const q = query(requestsRef, where('requesterId', '==', currentUser.uid));
      const snapshot = await getDocs(q);

      const requests: SwapRequest[] = [];
      snapshot.forEach((doc) => {
        requests.push({ id: doc.id, ...doc.data() } as SwapRequest);
      });

      requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      console.log(`📤 Loaded ${requests.length} sent requests`);
      return requests;
    } catch (error) {
      console.error('❌ Failed to load sent requests:', error);
      throw new Error('Failed to load sent requests');
    }
  },

  // Get all my requests (sent + received)
  getAllRequests: async (): Promise<SwapRequest[]> => {
    const [received, sent] = await Promise.all([
      requestService.getReceivedRequests(),
      requestService.getSentRequests(),
    ]);
    return [...received, ...sent];
  },

  // Accept a request
  acceptRequest: async (requestId: string): Promise<void> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 400));
      const request = requestsState.find(r => r.id === requestId);
      if (request) request.status = 'accepted';
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      const requestRef = doc(db, 'swapRequests', requestId);
      const requestDoc = await getDoc(requestRef);
      
      if (!requestDoc.exists()) {
        throw new Error('Request not found');
      }

      const requestData = requestDoc.data();
      if (requestData.receiverId !== currentUser.uid) {
        throw new Error('You are not authorized to accept this request');
      }

      await updateDoc(requestRef, {
        status: 'accepted',
        updatedAt: new Date().toISOString(),
        respondedAt: new Date().toISOString(),
      });

      console.log('✅ Request accepted:', requestId);
    } catch (error) {
      console.error('❌ Failed to accept request:', error);
      throw new Error('Failed to accept request');
    }
  },

  // Reject a request
  rejectRequest: async (requestId: string): Promise<void> => {
    if (MOCK_MODE) {
      await new Promise(resolve => setTimeout(resolve, 400));
      const request = requestsState.find(r => r.id === requestId);
      if (request) request.status = 'rejected';
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not authenticated');

    try {
      const requestRef = doc(db, 'swapRequests', requestId);
      const requestDoc = await getDoc(requestRef);
      
      if (!requestDoc.exists()) {
        throw new Error('Request not found');
      }

      const requestData = requestDoc.data();
      if (requestData.receiverId !== currentUser.uid) {
        throw new Error('You are not authorized to reject this request');
      }

      await updateDoc(requestRef, {
        status: 'rejected',
        updatedAt: new Date().toISOString(),
        respondedAt: new Date().toISOString(),
      });

      console.log('✅ Request rejected:', requestId);
    } catch (error) {
      console.error('❌ Failed to reject request:', error);
      throw new Error('Failed to reject request');
    }
  },

  // Real-time listener for received requests
  onReceivedRequestsChange: (callback: (requests: SwapRequest[]) => void) => {
    if (MOCK_MODE) {
      callback(requestsState as any);
      return () => {};
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.warn('⚠️ Not authenticated, cannot listen to requests');
      return () => {};
    }

    const requestsRef = collection(db, 'swapRequests');
    const q = query(requestsRef, where('receiverId', '==', currentUser.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const requests: SwapRequest[] = [];
      snapshot.forEach((doc) => {
        requests.push({ id: doc.id, ...doc.data() } as SwapRequest);
      });

      requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      console.log('🔔 Requests updated:', requests.length);
      callback(requests);
    });

    return unsubscribe;
  },

  // Get pending received requests count (for notifications)
  getPendingCount: async (): Promise<number> => {
    if (MOCK_MODE) {
      return requestsState.filter(r => r.status === 'pending').length;
    }

    const requests = await requestService.getReceivedRequests();
    return requests.filter(r => r.status === 'pending').length;
  },

  // Legacy methods for backward compatibility
  getIncomingRequests: async (): Promise<SkillRequest[]> => {
    const requests = await requestService.getReceivedRequests();
    return requests as any;
  },

  updateRequestStatus: async (requestId: string, status: RequestStatus): Promise<SkillRequest> => {
    if (status === 'accepted') {
      await requestService.acceptRequest(requestId);
    } else if (status === 'rejected') {
      await requestService.rejectRequest(requestId);
    }
    return {} as any;
  },
};
