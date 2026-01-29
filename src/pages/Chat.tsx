import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { chatService } from '@/services/chatService';
import { userService } from '@/services/userService';
import { requestService } from '@/services/requestService';
import { auth } from '@/config/firebase';
import { Conversation, Message } from '@/data/mockMessages';
import { User } from '@/data/mockUsers';
import { MessageCircle, Send, MoreVertical, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

// Component to render message text with clickable links and line breaks
const MessageText = ({ text, isMine }: { text: string; isMine: boolean }) => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  
  return (
    <>
      {parts.map((part, index) => {
        if (part.match(urlRegex)) {
          return (
            <a
              key={index}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 underline hover:no-underline ${
                isMine ? 'text-primary-foreground' : 'text-primary'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <span className="break-all">{part.length > 50 ? part.substring(0, 47) + '...' : part}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </a>
          );
        }
        return (
          <span key={index} className="whitespace-pre-wrap break-words">
            {part}
          </span>
        );
      })}
    </>
  );
};

const Chat = () => {
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!hasLoadedOnce) {
        setIsLoading(true);
      }
      
      try {
        const [convData, usersData, allRequests] = await Promise.all([
          chatService.getConversations(),
          userService.getUsers(),
          requestService.getAllRequests(),
        ]);
        
        // Filter conversations to only show ones with accepted requests
        const currentUserId = auth.currentUser?.uid;
        const acceptedUserIds = new Set(
          allRequests
            .filter(r => r.status === 'accepted')
            .flatMap(r => [r.requesterId, r.receiverId])
            .filter(id => id !== currentUserId)
        );
        
        const validConversations = convData.filter(conv => {
          const otherUserId = conv.participants.find(id => id !== currentUserId);
          return otherUserId && acceptedUserIds.has(otherUserId);
        });
        
        console.log('💬 Chat loaded:', { 
          totalConversations: convData.length, 
          validConversations: validConversations.length,
          users: usersData.length 
        });
        
        setConversations(validConversations);
        setUsers(new Map(usersData.map(u => [u.id, u])));
        setHasLoadedOnce(true);
        
        // Check if we need to open a specific conversation
        const targetUserId = searchParams.get('userId');
        console.log('🔍 Target user ID from URL:', targetUserId);
        
        if (targetUserId) {
          const currentUserId = auth.currentUser?.uid;
          console.log('👤 Current user ID:', currentUserId);
          
          // Find conversation with this user
          let targetConv = convData.find(conv => 
            conv.participants.includes(targetUserId) && 
            conv.participants.includes(currentUserId || '')
          );
          
          console.log('📊 Existing conversation found:', !!targetConv);
          
          // If conversation doesn't exist, create it
          if (!targetConv && currentUserId) {
            try {
              console.log('🆕 Creating new conversation...');
              const convId = await chatService.createConversation([currentUserId, targetUserId]);
              console.log('✅ Conversation created:', convId);
              
              // Small delay to ensure Firestore propagates the change
              await new Promise(resolve => setTimeout(resolve, 500));
              
              // Reload conversations to get the new one
              const updatedConvData = await chatService.getConversations();
              console.log('🔄 Reloaded conversations:', updatedConvData.length);
              setConversations(updatedConvData);
              
              targetConv = updatedConvData.find(c => c.id === convId);
              console.log('📝 Found created conversation:', !!targetConv, 'ID:', convId);
              
              // If still not found, construct it manually
              if (!targetConv && convId) {
                console.log('⚠️ Manually constructing conversation object');
                targetConv = {
                  id: convId,
                  participants: [currentUserId, targetUserId].sort(),
                  lastMessage: '',
                  lastMessageTime: new Date().toISOString(),
                  unreadCount: 0,
                };
                setConversations(prev => [...prev, targetConv!]);
              }
            } catch (error: any) {
              console.error('❌ Failed to create conversation:', error);
              toast.error('Failed to create conversation', {
                description: error.message || 'Please try again or check your connection'
              });
              return; // Exit early on error
            }
          }
          
          if (targetConv) {
            console.log('💬 Opening conversation:', targetConv.id);
            setActiveConv(targetConv.id);
            const msgs = await chatService.getMessages(targetConv.id);
            setMessages(msgs);
            console.log('✅ Loaded messages:', msgs.length);
          } else {
            console.warn('⚠️ No conversation found or created');
            toast.error('Could not open conversation', {
              description: 'The conversation may not exist yet'
            });
          }
        } else if (convData.length > 0) {
          // Default to first conversation
          setActiveConv(convData[0].id);
          const msgs = await chatService.getMessages(convData[0].id);
          setMessages(msgs);
        }
      } catch (error: any) {
        console.error('❌ Failed to load chat:', error);
        toast.error('Failed to load conversations', {
          description: error.message || 'Please try again'
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [searchParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!activeConv) return;
    
    const unsubscribe = chatService.subscribeToMessages(activeConv, (message) => {
      setMessages(prev => {
        // Prevent duplicate messages
        if (prev.some(m => m.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
    });

    return unsubscribe;
  }, [activeConv]);

  const handleSend = async () => {
    if (!newMessage.trim() || !activeConv) return;

    const text = newMessage;
    setNewMessage('');

    try {
      const sent = await chatService.sendMessage(activeConv, text);
      setMessages(prev => [...prev, sent]);
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const getOtherUser = (conv: Conversation): User | undefined => {
    const currentUserId = auth.currentUser?.uid || 'current-user';
    const otherId = conv.participants.find(id => id !== currentUserId);
    return otherId ? users.get(otherId) : undefined;
  };

  return (
    <PageWrapper>
      <div className="h-[calc(100vh-4rem)] bg-background flex">
        {/* Sidebar */}
        <div className="w-80 border-r border-border bg-card flex flex-col">
          <div className="p-4 border-b border-border">
            <h2 className="font-display text-lg font-semibold text-foreground">Messages</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {isLoading && !hasLoadedOnce ? (
              <div className="p-4 space-y-3">
                {[1, 2].map(i => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-12 h-12 rounded-full bg-muted" />
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded w-24 mb-2" />
                      <div className="h-3 bg-muted rounded w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center">
                <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No conversations yet. Accept a swap request to start chatting!
                </p>
              </div>
            ) : (
              conversations.map(conv => {
                const otherUser = getOtherUser(conv);
                const isActive = activeConv === conv.id;
                
                return (
                  <button
                    key={conv.id}
                    onClick={async () => {
                      setActiveConv(conv.id);
                      setMessages([]); // Clear messages while loading
                      const msgs = await chatService.getMessages(conv.id);
                      setMessages(msgs);
                    }}
                    className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                      isActive ? 'bg-accent/10' : 'hover:bg-muted/50'
                    }`}
                  >
                    <img
                      src={otherUser?.photo}
                      alt={otherUser?.name}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-border"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium text-foreground truncate">
                          {otherUser?.name}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: false })}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {conv.lastMessage}
                      </p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-accent text-accent-foreground text-xs font-medium flex items-center justify-center">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border bg-card flex items-center justify-between">
                {(() => {
                  const conv = conversations.find(c => c.id === activeConv);
                  const otherUser = conv ? getOtherUser(conv) : undefined;
                  return (
                    <div className="flex items-center gap-3">
                      <img
                        src={otherUser?.photo}
                        alt={otherUser?.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div>
                        <h3 className="font-medium text-foreground">{otherUser?.name}</h3>
                        <p className="text-xs text-muted-foreground">{otherUser?.university}</p>
                      </div>
                    </div>
                  );
                })()}
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <AnimatePresence>
                  {messages.map((msg) => {
                    const currentUserId = auth.currentUser?.uid || 'current-user';
                    const isMine = msg.senderId === currentUserId;
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] px-4 py-2.5 rounded-2xl ${
                            isMine
                              ? 'bg-primary text-primary-foreground rounded-br-md'
                              : 'bg-muted text-foreground rounded-bl-md'
                          }`}
                        >
                          <p className="text-sm leading-relaxed">
                            <MessageText text={msg.text} isMine={isMine} />
                          </p>
                          <p className={`text-[10px] mt-1 ${
                            isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'
                          }`}>
                            {formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-border bg-card">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex items-center gap-3"
                >
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1"
                  />
                  <Button type="submit" size="icon" disabled={!newMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                  Select a conversation
                </h3>
                <p className="text-muted-foreground">
                  Choose from your existing conversations or accept a request to start chatting
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

export default Chat;
