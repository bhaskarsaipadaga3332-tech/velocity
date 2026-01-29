import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PageWrapper } from '@/components/PageWrapper';
import { MatchCard } from '@/components/MatchCard';
import { RequestDialog } from '@/components/RequestDialog';
import { Button } from '@/components/ui/button';
import { matchService, Match } from '@/services/matchService';
import { requestService } from '@/services/requestService';
import { userService } from '@/services/userService';
import { ArrowRightLeft, ArrowRight, Filter, Users, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { auth } from '@/config/firebase';

type FilterType = 'all' | 'two-way' | 'one-way';
type CollegeFilter = 'all' | 'same' | 'different';

const Matches = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [collegeFilter, setCollegeFilter] = useState<CollegeFilter>('all');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sentRequestIds, setSentRequestIds] = useState<Set<string>>(new Set());
  const [currentUserUniversity, setCurrentUserUniversity] = useState<string>('');

  useEffect(() => {
    const loadMatches = async () => {
      if (!hasLoadedOnce) {
        setIsLoading(true);
      }
      
      try {
        const currentUserId = auth.currentUser?.uid;
        const [matchesData, sentRequests, currentUser] = await Promise.all([
          matchService.getAllMatches(),
          requestService.getSentRequests(),
          currentUserId ? userService.getUserById(currentUserId) : Promise.resolve(null),
        ]);
        setMatches(matchesData);
        
        // Set current user's university
        if (currentUser?.university) {
          setCurrentUserUniversity(currentUser.university);
        }
        
        // Track which users we've already sent requests to
        const sentIds = new Set(sentRequests.map(req => req.receiverId));
        setSentRequestIds(sentIds);
        setHasLoadedOnce(true);
      } catch (error: any) {
        console.error('❌ Matches page error:', error);
        toast.error('Failed to load matches', {
          description: error.message || 'Please try again later'
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadMatches();
  }, []);

  const filteredMatches = matches.filter(match => {
    // Apply match type filter
    if (filter !== 'all' && match.type !== filter) return false;
    
    // Apply college filter
    if (collegeFilter === 'same') {
      return match.user.university && currentUserUniversity && 
             match.user.university.toLowerCase() === currentUserUniversity.toLowerCase();
    }
    if (collegeFilter === 'different') {
      return !match.user.university || !currentUserUniversity || 
             match.user.university.toLowerCase() !== currentUserUniversity.toLowerCase();
    }
    
    return true;
  });

  const twoWayCount = matches.filter(m => m.type === 'two-way').length;
  const oneWayCount = matches.filter(m => m.type === 'one-way').length;
  const sameCollegeCount = matches.filter(m => 
    m.user.university && currentUserUniversity && 
    m.user.university.toLowerCase() === currentUserUniversity.toLowerCase()
  ).length;
  const differentCollegeCount = matches.filter(m => 
    !m.user.university || !currentUserUniversity || 
    m.user.university.toLowerCase() !== currentUserUniversity.toLowerCase()
  ).length;

  const handleSendRequest = (userId: string) => {
    const match = matches.find(m => m.user.id === userId);
    if (!match) return;
    
    setSelectedMatch(match);
    setIsDialogOpen(true);
  };

  const handleSendRequestSubmit = async (message: string) => {
    if (!selectedMatch) return;

    try {
      await requestService.sendRequest({
        receiverId: selectedMatch.user.id,
        receiverName: selectedMatch.user.name,
        receiverPhoto: selectedMatch.user.photo,
        message,
        matchType: selectedMatch.type,
        skillsOffered: selectedMatch.youTeach,
        skillsRequested: selectedMatch.theyTeach,
      });

      toast.success('Request sent!', {
        description: `${selectedMatch.user.name} will be notified of your swap request`,
      });

      // Add to sent list
      setSentRequestIds(prev => new Set([...prev, selectedMatch.user.id]));
      setIsDialogOpen(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to send request');
      throw error;
    }
  };

  const handleViewProfile = (userId: string) => {
    toast.info('Profile view coming soon!');
  };

  return (
    <PageWrapper>
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Header */}
            <div className="mb-8">
              <h1 className="font-display text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                <Users className="w-8 h-8 text-accent" />
                Your Matches
              </h1>
              <p className="text-muted-foreground">
                Students who match with your skill interests
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="space-y-4 mb-8">
              {/* Match Type Filter */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Match Type:
                </span>
                <div className="flex gap-2">
                  <Button
                    variant={filter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilter('all')}
                  >
                    All ({matches.length})
                  </Button>
                  <Button
                    variant={filter === 'two-way' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilter('two-way')}
                    className="gap-1.5"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Two-way ({twoWayCount})
                  </Button>
                  <Button
                    variant={filter === 'one-way' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilter('one-way')}
                    className="gap-1.5"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    One-way ({oneWayCount})
                  </Button>
                </div>
              </div>

              {/* College Filter */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  College:
                </span>
                <div className="flex gap-2">
                  <Button
                    variant={collegeFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCollegeFilter('all')}
                  >
                    All Colleges ({matches.length})
                  </Button>
                  <Button
                    variant={collegeFilter === 'same' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCollegeFilter('same')}
                    disabled={!currentUserUniversity}
                    className="gap-1.5"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Same College ({sameCollegeCount})
                  </Button>
                  <Button
                    variant={collegeFilter === 'different' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCollegeFilter('different')}
                    className="gap-1.5"
                  >
                    Different College ({differentCollegeCount})
                  </Button>
                </div>
              </div>
            </div>

            {/* Matches Grid */}
            {isLoading && !hasLoadedOnce ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-card rounded-xl border border-border p-5 animate-pulse">
                    <div className="h-6 bg-muted rounded w-24 mb-4" />
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-14 h-14 rounded-full bg-muted" />
                      <div className="flex-1">
                        <div className="h-5 bg-muted rounded w-32 mb-2" />
                        <div className="h-4 bg-muted rounded w-24" />
                      </div>
                    </div>
                    <div className="h-20 bg-muted rounded mb-4" />
                    <div className="flex gap-2">
                      <div className="h-9 bg-muted rounded flex-1" />
                      <div className="h-9 bg-muted rounded flex-1" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredMatches.length === 0 ? (
              <div className="text-center py-16 bg-card rounded-xl border border-dashed border-border">
                <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  No matches found
                </h3>
                <p className="text-muted-foreground mb-6">
                  {filter !== 'all' 
                    ? `No ${filter} matches available. Try a different filter.`
                    : 'Update your profile with more skills to find matches.'}
                </p>
                <Button variant="outline" onClick={() => setFilter('all')}>
                  Show all matches
                </Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMatches.map((match, index) => (
                  <motion.div
                    key={match.user.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.05 }}
                  >
                    <MatchCard
                      match={match}
                      onSendRequest={handleSendRequest}
                      onViewProfile={handleViewProfile}
                      alreadySent={sentRequestIds.has(match.user.id)}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Request Dialog */}
      <RequestDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        match={selectedMatch}
        onSend={handleSendRequestSubmit}
      />
    </PageWrapper>
  );
};

export default Matches;
