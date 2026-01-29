import { motion } from 'framer-motion';
import { User } from '@/data/mockUsers';
import { Match } from '@/services/matchService';
import { SkillChip } from './SkillChip';
import { Button } from '@/components/ui/button';
import { Star, ArrowRightLeft, ArrowRight, MessageCircle, Check } from 'lucide-react';

interface MatchCardProps {
  match: Match;
  onSendRequest: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  alreadySent?: boolean;
}

export const MatchCard = ({ match, onSendRequest, onViewProfile, alreadySent = false }: MatchCardProps) => {
  const { user, type, theyTeach, youTeach } = match;
  const isTwoWay = type === 'two-way';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="group bg-card rounded-xl border border-border p-5 shadow-sm hover:shadow-card-hover transition-all duration-300"
    >
      {/* Match Type Badge */}
      <div className="flex items-center justify-between mb-4">
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
          isTwoWay 
            ? 'bg-accent/20 text-accent-foreground' 
            : 'bg-muted text-muted-foreground'
        }`}>
          {isTwoWay ? (
            <>
              <ArrowRightLeft className="w-3 h-3" />
              Two-way Match
            </>
          ) : (
            <>
              <ArrowRight className="w-3 h-3" />
              One-way Match
            </>
          )}
        </div>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
          <span>{user.rating.toFixed(1)}</span>
        </div>
      </div>

      {/* User Info */}
      <div className="flex items-start gap-4 mb-4">
        <img
          src={user.photo}
          alt={user.name}
          className="w-14 h-14 rounded-full object-cover ring-2 ring-border"
        />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{user.name}</h3>
          <p className="text-sm text-muted-foreground">{user.university}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {user.sessionsCompleted} sessions completed
          </p>
        </div>
      </div>

      {/* Skills Exchange */}
      <div className="space-y-3 mb-5">
        {theyTeach.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">They can teach you:</p>
            <div className="flex flex-wrap gap-1.5">
              {theyTeach.map(skillId => (
                <SkillChip key={skillId} skillId={skillId} variant="teaches" size="sm" />
              ))}
            </div>
          </div>
        )}
        
        {isTwoWay && youTeach.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">You can teach them:</p>
            <div className="flex flex-wrap gap-1.5">
              {youTeach.map(skillId => (
                <SkillChip key={skillId} skillId={skillId} variant="wants" size="sm" />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onViewProfile(user.id)}
        >
          View Profile
        </Button>
        <Button
          size="sm"
          className="flex-1 gap-1.5"
          onClick={() => onSendRequest(user.id)}
          disabled={alreadySent}
          variant={alreadySent ? 'secondary' : 'default'}
        >
          {alreadySent ? (
            <>
              <Check className="w-4 h-4" />
              Request Sent
            </>
          ) : (
            <>
              <MessageCircle className="w-4 h-4" />
              Request Swap
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
};
