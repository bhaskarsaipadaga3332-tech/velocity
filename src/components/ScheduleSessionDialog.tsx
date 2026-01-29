import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader2, Calendar as CalendarIcon, Clock, MapPin, Video } from 'lucide-react';
import { sessionService } from '@/services/sessionService';
import { userService } from '@/services/userService';
import { toast } from 'sonner';

interface ScheduleSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: string;
  requesterSkill: string;
  receiverSkill: string;
  participantId: string;
  participantName: string;
  participantEmail: string;
  currentUserId: string;
}

export const ScheduleSessionDialog = ({
  open,
  onOpenChange,
  requestId,
  requesterSkill,
  receiverSkill,
  participantId,
  participantName,
  participantEmail,
  currentUserId,
}: ScheduleSessionDialogProps) => {
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState('60');
  const [meetingType, setMeetingType] = useState<'video' | 'in-person'>('video');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSchedule = async () => {
    if (!date) {
      toast.error('Please select a date');
      return;
    }

    if (meetingType === 'in-person' && !location.trim()) {
      toast.error('Please enter a location for in-person meeting');
      return;
    }

    setIsSubmitting(true);

    try {
      // Combine date and time
      const [hours, minutes] = time.split(':').map(Number);
      const scheduledDate = new Date(date);
      scheduledDate.setHours(hours, minutes, 0, 0);

      const durationNum = parseInt(duration);

      // Schedule session with Google Calendar prefilled link
      await sessionService.scheduleWithGoogleCalendar({
        requestId,
        participants: [currentUserId, participantId],
        requesterSkill,
        receiverSkill,
        scheduledDate,
        duration: durationNum,
        meetingType,
        location: meetingType === 'in-person' ? location : undefined,
        title: `SkillSwap: ${requesterSkill} ↔ ${receiverSkill}`,
        description: `Skill swap session with ${participantName}.\n\nYou'll learn: ${receiverSkill}\nYou'll teach: ${requesterSkill}\n\nThis session will be saved in your SkillSwap schedule.`,
        otherUserName: participantName,
        otherUserEmail: participantEmail,
      });

      toast.success('Session scheduled!', {
        description: 'Session saved. Add to Google Calendar to create Meet link.',
      });

      onOpenChange(false);
      
      // Reset form
      setDate(undefined);
      setTime('10:00');
      setDuration('60');
      setMeetingType('video');
      setLocation('');
    } catch (error: any) {
      console.error('Error scheduling session:', error);
      toast.error('Failed to schedule session', {
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate time options (9 AM to 9 PM)
  const timeOptions = [];
  for (let hour = 9; hour <= 21; hour++) {
    for (let min = 0; min < 60; min += 30) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      const displayStr = `${hour > 12 ? hour - 12 : hour}:${min.toString().padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
      timeOptions.push({ value: timeStr, label: displayStr });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schedule Session with {participantName}</DialogTitle>
          <DialogDescription>
            Set up your skill swap session. Both participants will receive a calendar invite.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Skills Display */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">You'll teach:</span>
              <span className="text-primary">{requesterSkill}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">You'll learn:</span>
              <span className="text-secondary">{receiverSkill}</span>
            </div>
          </div>

          {/* Date Picker */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              Select Date
            </Label>
            <div className="flex justify-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) => date < new Date() || date > new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)}
                className="rounded-md border"
              />
            </div>
          </div>

          {/* Time Picker */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Time
            </Label>
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                {timeOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label>Duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">1 hour</SelectItem>
                <SelectItem value="90">1.5 hours</SelectItem>
                <SelectItem value="120">2 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Meeting Type */}
          <div className="space-y-3">
            <Label>Meeting Type</Label>
            <RadioGroup value={meetingType} onValueChange={(v) => setMeetingType(v as 'video' | 'in-person')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="video" id="video" />
                <Label htmlFor="video" className="flex items-center gap-2 cursor-pointer font-normal">
                  <Video className="w-4 h-4" />
                  Video Call (Google Meet link will be auto-generated)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="in-person" id="in-person" />
                <Label htmlFor="in-person" className="flex items-center gap-2 cursor-pointer font-normal">
                  <MapPin className="w-4 h-4" />
                  In-Person Meeting
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Location (only for in-person) */}
          {meetingType === 'in-person' && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Location
              </Label>
              <Input
                placeholder="Enter meeting location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSchedule} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              'Schedule Session'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
