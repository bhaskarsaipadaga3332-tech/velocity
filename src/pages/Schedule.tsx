import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { sessionService, Session } from '@/services/sessionService';
import { userService } from '@/services/userService';
import { auth } from '@/config/firebase';
import { Calendar as CalendarIcon, Clock, MapPin, Video, CheckCircle, XCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

type TabType = 'upcoming' | 'past';
type ViewMode = 'list' | 'google';

interface SessionWithUser extends Session {
  otherUserName: string;
  otherUserPhoto: string;
}

const Schedule = () => {
  const [sessions, setSessions] = useState<SessionWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  useEffect(() => {
    loadSessions();

    // Real-time listener
    const unsubscribe = sessionService.onSessionsChange(async (updatedSessions) => {
      const sessionsWithUsers = await enrichSessionsWithUserData(updatedSessions);
      setSessions(sessionsWithUsers);
    });

    return () => unsubscribe();
  }, []);

  const enrichSessionsWithUserData = async (sessions: Session[]): Promise<SessionWithUser[]> => {
    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) return [];

    const enrichedPromises = sessions.map(async (session) => {
      const otherUserId = session.participants.find(id => id !== currentUserId) || '';
      const otherUser = await userService.getUserById(otherUserId);
      
      return {
        ...session,
        otherUserName: otherUser?.name || 'Unknown User',
        otherUserPhoto: otherUser?.photo || '',
      };
    });

    return Promise.all(enrichedPromises);
  };

  const loadSessions = async () => {
    try {
      setIsLoading(true);
      const fetchedSessions = await sessionService.getSessions();
      // Auto-update session statuses based on time
      const updatedSessions = sessionService.autoUpdateSessionStatuses(fetchedSessions);
      const sessionsWithUsers = await enrichSessionsWithUserData(updatedSessions);
      setSessions(sessionsWithUsers);
    } catch (error) {
      toast.error('Failed to load sessions');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelSession = async (session: Session) => {
    if (!confirm('Are you sure you want to cancel this session?\n\nNote: You will need to delete it from Google Calendar separately.')) return;

    try {
      await sessionService.cancelSession(session.id);
      toast.info('Session cancelled in app', {
        description: 'Please delete the event from Google Calendar to fully cancel the meeting.',
        duration: 5000,
      });
    } catch (error) {
      console.error('Error cancelling session:', error);
    }
  };

  const handleCompleteSession = async (session: Session) => {
    try {
      await sessionService.completeSession(session.id);
    } catch (error) {
      console.error('Error completing session:', error);
    }
  };

  const now = new Date();
  const upcomingSessions = sessions
    .filter(s => s.status === 'scheduled' && s.scheduledDate >= now)
    .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
  
  const pastSessions = sessions
    .filter(s => s.status === 'completed' || s.status === 'cancelled' || (s.status === 'scheduled' && s.scheduledDate < now))
    .sort((a, b) => b.scheduledDate.getTime() - a.scheduledDate.getTime());

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  };

  const renderSession = (session: SessionWithUser) => {
    const currentUserId = auth.currentUser?.uid;
    const isRequester = session.createdBy === currentUserId;
    const mySkill = isRequester ? session.requesterSkill : session.receiverSkill;
    const theirSkill = isRequester ? session.receiverSkill : session.requesterSkill;

    return (
      <motion.div
        key={session.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        layout
      >
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={session.otherUserPhoto}
                  alt={session.otherUserName}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <CardTitle className="text-lg">{session.otherUserName}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-1">
                    <CalendarIcon className="w-4 h-4" />
                    {formatDateTime(session.scheduledDate)}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={
                session.status === 'completed' ? 'default' :
                session.status === 'cancelled' ? 'destructive' :
                'secondary'
              }>
                {session.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                {session.status === 'cancelled' && <XCircle className="w-3 h-3 mr-1" />}
                {session.status === 'scheduled' && <Clock className="w-3 h-3 mr-1" />}
                {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Skills */}
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">You teach:</span>
                <Badge variant="outline" className="bg-primary/10 text-primary">
                  {mySkill}
                </Badge>
                <span className="mx-1">↔</span>
                <span className="text-muted-foreground">You learn:</span>
                <Badge variant="outline" className="bg-secondary/10 text-secondary">
                  {theirSkill}
                </Badge>
              </div>

              {/* Details */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {formatDuration(session.duration)}
                </div>
                {session.meetingType === 'video' ? (
                  <div className="flex items-center gap-1">
                    <Video className="w-4 h-4" />
                    Video Call
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {session.location || 'In-Person'}
                  </div>
                )}
              </div>

              {/* Actions */}
              {session.status === 'scheduled' && session.scheduledDate >= now && (
                <div className="flex gap-2 pt-2">
                  {session.meetingLink && (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => window.open(session.meetingLink, '_blank')}
                    >
                      <Video className="w-4 h-4 mr-1" />
                      Join Meeting
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCompleteSession(session)}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Mark Complete
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancelSession(session)}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              )}

              {session.status === 'scheduled' && session.scheduledDate < now && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCompleteSession(session)}
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Mark Complete
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <PageWrapper>
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-display font-bold text-foreground">
                  My Schedule
                </h1>
                <p className="text-muted-foreground mt-1">
                  Manage your skill swap sessions
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                >
                  <CalendarIcon className="w-4 h-4 mr-1" />
                  My Sessions
                </Button>
                <Button
                  variant={viewMode === 'google' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('google')}
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  Google Calendar
                </Button>
              </div>
            </div>

            {/* Info Card */}
            <Card className="mb-6 border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900">
              <CardContent className="p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                    How Scheduling Works
                  </p>
                  <p className="text-blue-800 dark:text-blue-200">
                    When scheduling sessions, Google Calendar will open in a new tab. Save the event there to automatically generate a Google Meet link for your video calls.
                  </p>
                </div>
              </CardContent>
            </Card>

            {viewMode === 'google' ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ExternalLink className="w-5 h-5" />
                    Google Calendar
                  </CardTitle>
                  <CardDescription>
                    Open Google Calendar to view and manage all your events
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <CalendarIcon className="w-20 h-20 text-muted-foreground mb-2" />
                    <p className="text-lg font-medium text-foreground text-center">
                      Access Your Google Calendar
                    </p>
                    <p className="text-sm text-muted-foreground text-center max-w-md">
                      View all your events, including SkillSwap sessions you've added, in your personal Google Calendar.
                    </p>
                    <Button
                      size="lg"
                      onClick={() => window.open('https://calendar.google.com', '_blank')}
                      className="mt-4"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open Google Calendar
                    </Button>
                  </div>
                  <div className="mt-4 p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      <strong>Tip:</strong> When you schedule a session, click the calendar link in chat or save the event that opens automatically to add it to your Google Calendar with a Meet link.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="upcoming" className="gap-2">
                  <Clock className="w-4 h-4" />
                  Upcoming ({upcomingSessions.length})
                </TabsTrigger>
                <TabsTrigger value="past" className="gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Past ({pastSessions.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming" className="space-y-4 mt-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-pulse text-muted-foreground">Loading sessions...</div>
                  </div>
                ) : upcomingSessions.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                    <CalendarIcon className="w-16 h-16 text-muted-foreground mb-4" />
                      <p className="text-lg font-medium text-foreground">No upcoming sessions</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Schedule a session from your accepted requests
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <AnimatePresence>
                    {upcomingSessions.map(renderSession)}
                  </AnimatePresence>
                )}
              </TabsContent>

              <TabsContent value="past" className="space-y-4 mt-6">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-pulse text-muted-foreground">Loading sessions...</div>
                  </div>
                ) : pastSessions.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <CheckCircle className="w-16 h-16 text-muted-foreground mb-4" />
                      <p className="text-lg font-medium text-foreground">No past sessions</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Your completed sessions will appear here
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <AnimatePresence>
                    {pastSessions.map(renderSession)}
                  </AnimatePresence>
                )}
              </TabsContent>
            </Tabs>
            )}
          </motion.div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Schedule;
