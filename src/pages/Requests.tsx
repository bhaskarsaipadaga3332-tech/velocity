import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SkillChip } from '@/components/SkillChip';
import { ScheduleSessionDialog } from '@/components/ScheduleSessionDialog';
import { requestService, SwapRequest } from '@/services/requestService';
import { chatService } from '@/services/chatService';
import { userService } from '@/services/userService';
import { auth } from '@/config/firebase';
import { Inbox, Send, Check, X, Clock, MessageCircle, Calendar, ArrowRightLeft, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

type TabType = 'pending' | 'accepted' | 'sent';

interface ScheduleDialogState {
  open: boolean;
  request: SwapRequest | null;
  otherUserId: string;
  otherUserName: string;
  otherUserEmail: string;
}

const Requests = () => {
  const navigate = useNavigate();
  const [receivedRequests, setReceivedRequests] = useState<SwapRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<SwapRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [scheduleDialog, setScheduleDialog] = useState<ScheduleDialogState>({
    open: false,
    request: null,
    otherUserId: '',
    otherUserName: '',
    otherUserEmail: '',
  });

  useEffect(() => {
    loadRequests();
    
    // Real-time listener for received requests
    const unsubscribe = requestService.onReceivedRequestsChange((requests) => {
      setReceivedRequests(requests);
    });

    return () => unsubscribe();
  }, []);

  const loadRequests = async () => {
    if (!hasLoadedOnce) {
      setIsLoading(true);
    }
    
    try {
      const [received, sent] = await Promise.all([
        requestService.getReceivedRequests(),
        requestService.getSentRequests(),
      ]);
      setReceivedRequests(received);
      setSentRequests(sent);
      setHasLoadedOnce(true);
    } catch (error) {
      toast.error('Failed to load requests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async (requestId: string) => {
    setProcessingIds(prev => new Set([...prev, requestId]));
    try {
      const request = receivedRequests.find(r => r.id === requestId);
      if (!request) throw new Error('Request not found');

      await requestService.acceptRequest(requestId);

      // Create a conversation between the two users
      const currentUserId = auth.currentUser?.uid;
      if (currentUserId && request.requesterId) {
        try {
          await chatService.createConversation([currentUserId, request.requesterId]);
        } catch (convError) {
          console.error('Failed to create conversation:', convError);
          // Don't fail the whole operation if conversation creation fails
        }
      }

      toast.success('Request accepted!', {
        description: 'You can now chat and schedule sessions',
      });
      await loadRequests();
    } catch (error: any) {
      toast.error(error.message || 'Failed to accept request');
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(requestId);
        return newSet;
      });
    }
  };

  const handleReject = async (requestId: string) => {
    setProcessingIds(prev => new Set([...prev, requestId]));
    try {
      await requestService.rejectRequest(requestId);
      toast.info('Request rejected');
      await loadRequests();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reject request');
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(requestId);
        return newSet;
      });
    }
  };

  const handleChat = (request: SwapRequest) => {
    // Navigate to chat with the other user
    const currentUserId = auth.currentUser?.uid;
    
    // If this is a received request, chat with the sender
    // If this is a sent request, chat with the receiver
    const otherUserId = request.requesterId === currentUserId 
      ? request.receiverId 
      : request.requesterId;
    
    console.log('💬 Opening chat:', { 
      currentUserId, 
      otherUserId, 
      requestId: request.id,
      isSender: request.requesterId === currentUserId 
    });
    
    if (otherUserId) {
      navigate(`/chat?userId=${otherUserId}`);
    } else {
      toast.error('Cannot open chat', {
        description: 'User information is missing'
      });
    }
  };

  const handleSchedule = async (request: SwapRequest) => {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) return;

    try {
      // Determine the other user
      const otherUserId = request.requesterId === currentUserId 
        ? request.receiverId 
        : request.requesterId;

      // Fetch other user's details
      const otherUser = await userService.getUserById(otherUserId);
      if (!otherUser) {
        toast.error('Could not load user information');
        return;
      }

      setScheduleDialog({
        open: true,
        request,
        otherUserId,
        otherUserName: otherUser.name,
        otherUserEmail: otherUser.email,
      });
    } catch (error) {
      toast.error('Failed to open schedule dialog');
    }
  };

  const pendingRequests = receivedRequests.filter(r => r.status === 'pending');
  
  // Deduplicate accepted requests - only if same partner AND same skills
  const acceptedRequestsRaw = [...receivedRequests, ...sentRequests].filter(r => r.status === 'accepted');
  const acceptedRequests = acceptedRequestsRaw.filter((request, index, self) => {
    const currentUserId = auth.currentUser?.uid;
    const isRequester = request.requesterId === currentUserId;
    const partnerId = isRequester ? request.receiverId : request.requesterId;
    
    // Get skills for this swap (from current user's perspective)
    const teachSkills = (isRequester ? request.skillsOffered : request.skillsRequested).sort().join(',');
    const learnSkills = (isRequester ? request.skillsRequested : request.skillsOffered).sort().join(',');
    const skillsKey = `${teachSkills}|${learnSkills}`;
    
    // Only keep first occurrence of same partner + same skills combo
    return self.findIndex(r => {
      const rIsRequester = r.requesterId === currentUserId;
      const rPartnerId = rIsRequester ? r.receiverId : r.requesterId;
      const rTeachSkills = (rIsRequester ? r.skillsOffered : r.skillsRequested).sort().join(',');
      const rLearnSkills = (rIsRequester ? r.skillsRequested : r.skillsOffered).sort().join(',');
      const rSkillsKey = `${rTeachSkills}|${rLearnSkills}`;
      
      return rPartnerId === partnerId && rSkillsKey === skillsKey;
    }) === index;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <>
    <PageWrapper>
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Header */}
            <div className="mb-8">
              <h1 className="font-display text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                <MessageCircle className="w-8 h-8 text-accent" />
                Swap Requests
              </h1>
              <p className="text-muted-foreground">
                Manage incoming and sent skill swap requests
              </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 overflow-x-auto">
              <Button
                variant={activeTab === 'pending' ? 'default' : 'outline'}
                onClick={() => setActiveTab('pending')}
                className="gap-2 whitespace-nowrap"
              >
                <Inbox className="w-4 h-4" />
                Pending ({pendingRequests.length})
              </Button>
              <Button
                variant={activeTab === 'accepted' ? 'default' : 'outline'}
                onClick={() => setActiveTab('accepted')}
                className="gap-2 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                Accepted ({acceptedRequests.length})
              </Button>
              <Button
                variant={activeTab === 'sent' ? 'default' : 'outline'}
                onClick={() => setActiveTab('sent')}
                className="gap-2 whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                Sent ({sentRequests.length})
              </Button>
            </div>

            {/* Request List */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map(i => (
                  <div key={i} className="bg-card rounded-xl border border-border p-6 animate-pulse">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-muted" />
                      <div className="flex-1">
                        <div className="h-5 bg-muted rounded w-32 mb-2" />
                        <div className="h-4 bg-muted rounded w-48 mb-4" />
                        <div className="h-20 bg-muted rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  {/* PENDING TAB */}
                  {activeTab === 'pending' && (
                    pendingRequests.length === 0 ? (
                      <div className="text-center py-16 bg-card rounded-xl border border-border">
                        <Inbox className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-display text-xl font-semibold text-foreground mb-2">No pending requests</h3>
                        <p className="text-muted-foreground">
                          When someone wants to swap skills with you, it'll show up here
                        </p>
                      </div>
                    ) : (
                      pendingRequests.map((request) => (
                        <motion.div
                          key={request.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-card rounded-xl border border-border p-6 hover:shadow-lg transition-shadow"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-4">
                              <img
                                src={request.requesterPhoto}
                                alt={request.requesterName}
                                className="w-16 h-16 rounded-full object-cover ring-2 ring-border"
                              />
                              <div>
                                <h3 className="font-semibold text-lg text-foreground">{request.requesterName}</h3>
                                <p className="text-sm text-muted-foreground">{formatDate(request.createdAt)}</p>
                              </div>
                            </div>
                            <Badge variant={request.matchType === 'two-way' ? 'default' : 'secondary'}>
                              {request.matchType === 'two-way' ? (
                                <><ArrowRightLeft className="w-3 h-3 mr-1" /> Two-Way</>
                              ) : (
                                <><ArrowRight className="w-3 h-3 mr-1" /> One-Way</>
                              )}
                            </Badge>
                          </div>

                          {/* Skills */}
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="p-3 bg-accent/5 border border-accent/20 rounded-lg">
                              <p className="text-xs font-medium text-muted-foreground mb-2">They can teach you:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {request.skillsOffered.map(skillId => (
                                  <SkillChip key={skillId} skillId={skillId} variant="teaches" size="sm" />
                                ))}
                              </div>
                            </div>
                            <div className="p-3 bg-secondary/5 border border-secondary/20 rounded-lg">
                              <p className="text-xs font-medium text-muted-foreground mb-2">They want to learn:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {request.skillsRequested.map(skillId => (
                                  <SkillChip key={skillId} skillId={skillId} variant="wants" size="sm" />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Message */}
                          <div className="p-4 bg-muted/50 rounded-lg mb-4">
                            <p className="text-sm text-foreground italic">"{request.message}"</p>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleReject(request.id)}
                              disabled={processingIds.has(request.id)}
                            >
                              <X className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => handleAccept(request.id)}
                              disabled={processingIds.has(request.id)}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Accept Swap
                            </Button>
                          </div>
                        </motion.div>
                      ))
                    )
                  )}

                  {/* ACCEPTED TAB */}
                  {activeTab === 'accepted' && (
                    acceptedRequests.length === 0 ? (
                      <div className="text-center py-16 bg-card rounded-xl border border-border">
                        <Check className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-display text-xl font-semibold text-foreground mb-2">No accepted requests</h3>
                        <p className="text-muted-foreground">
                          Accepted skill swaps will appear here
                        </p>
                      </div>
                    ) : (
                      acceptedRequests.map((request) => {
                        // Determine if current user is the requester or receiver
                        const currentUserId = auth.currentUser?.uid;
                        const isRequester = request.requesterId === currentUserId;
                        
                        // Show the OTHER person's info
                        const partnerName = isRequester ? request.receiverName : request.requesterName;
                        const partnerPhoto = isRequester ? request.receiverPhoto : request.requesterPhoto;

                        return (
                          <motion.div
                            key={request.id}
                            layout
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-card rounded-xl border border-accent/30 p-6"
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-start gap-4">
                                <img
                                  src={partnerPhoto}
                                  alt={partnerName}
                                  className="w-16 h-16 rounded-full object-cover ring-2 ring-accent"
                                />
                                <div className="flex-1">
                                  <h3 className="font-semibold text-lg text-foreground">{partnerName}</h3>
                                  <Badge variant="default" className="mt-1">
                                    <Check className="w-3 h-3 mr-1" />
                                    Swap Active
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            {/* Skills Exchange */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                              <div className="p-3 bg-accent/5 border border-accent/20 rounded-lg">
                                <p className="text-xs font-medium text-muted-foreground mb-2">You teach:</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(isRequester ? request.skillsOffered : request.skillsRequested).map(skillId => (
                                    <SkillChip key={skillId} skillId={skillId} variant="teaches" size="sm" />
                                  ))}
                                </div>
                              </div>
                              <div className="p-3 bg-secondary/5 border border-secondary/20 rounded-lg">
                                <p className="text-xs font-medium text-muted-foreground mb-2">You learn:</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(isRequester ? request.skillsRequested : request.skillsOffered).map(skillId => (
                                    <SkillChip key={skillId} skillId={skillId} variant="wants" size="sm" />
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={() => handleChat(request)}
                              >
                                <MessageCircle className="w-4 h-4 mr-1" />
                                Open Chat
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={() => handleSchedule(request)}
                              >
                                <Calendar className="w-4 h-4 mr-1" />
                                Schedule
                              </Button>
                            </div>
                          </motion.div>
                        );
                      })
                    )
                  )}

                  {/* SENT TAB */}
                  {activeTab === 'sent' && (
                    sentRequests.length === 0 ? (
                      <div className="text-center py-16 bg-card rounded-xl border border-border">
                        <Send className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-display text-xl font-semibold text-foreground mb-2">No sent requests</h3>
                        <p className="text-muted-foreground mb-4">
                          Requests you send to other users will appear here
                        </p>
                        <Button onClick={() => navigate('/matches')}>
                          Browse Matches
                        </Button>
                      </div>
                    ) : (
                      sentRequests.map((request) => (
                        <motion.div
                          key={request.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="bg-card rounded-xl border border-border p-6"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-4">
                              <img
                                src={request.receiverPhoto}
                                alt={request.receiverName}
                                className="w-16 h-16 rounded-full object-cover ring-2 ring-border"
                              />
                              <div>
                                <h3 className="font-semibold text-lg text-foreground">{request.receiverName}</h3>
                                <p className="text-sm text-muted-foreground">Sent {formatDate(request.createdAt)}</p>
                              </div>
                            </div>
                            <Badge variant={
                              request.status === 'pending' ? 'secondary' :
                              request.status === 'accepted' ? 'default' : 'destructive'
                            }>
                              {request.status === 'pending' && <><Clock className="w-3 h-3 mr-1" /> Pending</>}
                              {request.status === 'accepted' && <><Check className="w-3 h-3 mr-1" /> Accepted</>}
                              {request.status === 'rejected' && <><X className="w-3 h-3 mr-1" /> Rejected</>}
                            </Badge>
                          </div>

                          <div className="p-4 bg-muted/50 rounded-lg">
                            <p className="text-sm text-foreground italic">"{request.message}"</p>
                          </div>
                        </motion.div>
                      ))
                    )
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </motion.div>
        </div>
      </div>
    </PageWrapper>
    
    {/* Schedule Session Dialog */}
    {scheduleDialog.request && (
      <ScheduleSessionDialog
        open={scheduleDialog.open}
        onOpenChange={(open) => setScheduleDialog({ ...scheduleDialog, open })}
        requestId={scheduleDialog.request.id}
        requesterSkill={scheduleDialog.request.skillsOffered[0] || 'Skill'}
        receiverSkill={scheduleDialog.request.skillsRequested[0] || 'Skill'}
        participantId={scheduleDialog.otherUserId}
        participantName={scheduleDialog.otherUserName}
        participantEmail={scheduleDialog.otherUserEmail}
        currentUserId={auth.currentUser?.uid || ''}
      />
    )}
    </>
  );
};

export default Requests;
