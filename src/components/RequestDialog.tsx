import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { SkillChip } from '@/components/SkillChip';
import { Match } from '@/services/matchService';
import { Loader2, Send, ArrowRightLeft, ArrowRight } from 'lucide-react';

interface RequestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match | null;
  onSend: (message: string) => Promise<void>;
}

export const RequestDialog = ({ isOpen, onClose, match, onSend }: RequestDialogProps) => {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (!match) return null;

  const handleSend = async () => {
    if (!message.trim()) return;

    setIsSending(true);
    try {
      await onSend(message);
      setMessage('');
      onClose();
    } catch (error) {
      // Error handled by parent
    } finally {
      setIsSending(false);
    }
  };

  const handleClose = () => {
    if (!isSending) {
      setMessage('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {match.type === 'two-way' ? (
              <>
                <ArrowRightLeft className="w-5 h-5 text-accent" />
                Send Swap Request
              </>
            ) : (
              <>
                <ArrowRight className="w-5 h-5 text-secondary" />
                Send Learning Request
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            Send a personalized message to {match.user.name} about your skill swap
          </DialogDescription>
        </DialogHeader>

        {/* Match Details */}
        <div className="space-y-4">
          {/* User Info */}
          <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
            <img
              src={match.user.photo}
              alt={match.user.name}
              className="w-16 h-16 rounded-full object-cover ring-2 ring-border"
            />
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{match.user.name}</h3>
              <p className="text-sm text-muted-foreground">{match.user.university}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">
                  ⭐ {match.user.rating} • {match.user.sessionsCompleted} sessions
                </span>
              </div>
            </div>
            <Badge variant={match.type === 'two-way' ? 'default' : 'secondary'}>
              {match.type === 'two-way' ? 'Two-Way Match' : 'One-Way Match'}
            </Badge>
          </div>

          {/* Skills Exchange */}
          <div className="grid grid-cols-2 gap-4">
            {/* They Teach You */}
            <div className="p-4 bg-accent/5 border border-accent/20 rounded-lg">
              <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                They can teach you
              </h4>
              <div className="flex flex-wrap gap-2">
                {match.theyTeach.map(skillId => (
                  <SkillChip key={skillId} skillId={skillId} variant="wants" size="sm" />
                ))}
              </div>
            </div>

            {/* You Teach Them */}
            {match.type === 'two-way' && (
              <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-lg">
                <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  You can teach them
                </h4>
                <div className="flex flex-wrap gap-2">
                  {match.youTeach.map(skillId => (
                    <SkillChip key={skillId} skillId={skillId} variant="teaches" size="sm" />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Your Message <span className="text-destructive">*</span>
            </label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Hi ${match.user.name}! I'd love to learn ${match.theyTeach[0]} from you${match.type === 'two-way' ? ` and teach you ${match.youTeach[0]} in exchange` : ''}. What do you think?`}
              className="min-h-[120px] resize-none"
              disabled={isSending}
            />
            <p className="text-xs text-muted-foreground">
              {message.length}/500 characters
            </p>
          </div>

          {/* Preview */}
          {message.trim() && (
            <div className="p-4 bg-card border border-border rounded-lg">
              <p className="text-sm font-medium text-foreground mb-2">Preview:</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {message}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending || message.length > 500}
          >
            {isSending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
