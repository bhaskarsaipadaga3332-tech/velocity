import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SkillChip } from '@/components/SkillChip';
import { SKILLS, SKILL_CATEGORIES, getSkillsByCategory } from '@/data/skills';
import { INDIAN_COLLEGES } from '@/constants/collegesList';
import { userService } from '@/services/userService';
import { User } from '@/data/mockUsers';
import { Save, X, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [university, setUniversity] = useState('');
  const [knows, setKnows] = useState<string[]>([]);
  const [wants, setWants] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState(SKILL_CATEGORIES[0]);
  const [selectingFor, setSelectingFor] = useState<'knows' | 'wants'>('knows');

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await userService.getCurrentUser();
        setUser(userData);
        setName(userData.name);
        setBio(userData.bio);
        setUniversity(userData.university);
        setKnows(userData.knows);
        setWants(userData.wants);
      } catch (error) {
        toast.error('Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };
    loadUser();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await userService.saveUserProfile({ name, bio, university });
      await userService.updateSkills(knows, wants);
      toast.success('Profile saved!');
      navigate('/matches');
    } catch (error) {
      toast.error('Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSkill = (skillId: string, type: 'knows' | 'wants') => {
    if (type === 'knows') {
      setKnows(prev => 
        prev.includes(skillId) 
          ? prev.filter(id => id !== skillId)
          : [...prev, skillId]
      );
    } else {
      setWants(prev => 
        prev.includes(skillId) 
          ? prev.filter(id => id !== skillId)
          : [...prev, skillId]
      );
    }
  };

  if (isLoading) {
    return (
      <PageWrapper showNavbar>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </PageWrapper>
    );
  }

  return (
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
              <h1 className="font-display text-3xl font-bold text-foreground mb-2">
                Your Profile
              </h1>
              <p className="text-muted-foreground">
                Set up your profile to start matching with skill swap partners
              </p>
            </div>

            {/* Profile Form */}
            <div className="bg-card rounded-2xl border border-border p-6 mb-6">
              <div className="flex items-start gap-6 mb-6">
                <img
                  src={user?.photo}
                  alt={user?.name}
                  className="w-24 h-24 rounded-2xl object-cover ring-4 ring-border"
                />
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      Display Name
                    </label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">
                      University
                    </label>
                    <Select value={university} onValueChange={setUniversity}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your university" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        <SelectGroup>
                          <SelectLabel>Indian Colleges & Universities</SelectLabel>
                          {INDIAN_COLLEGES.map((college) => (
                            <SelectItem key={college} value={college}>
                              {college}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">
                  Bio
                </label>
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others about yourself and what you're excited to learn or teach..."
                  className="resize-none"
                  rows={3}
                />
              </div>
            </div>

            {/* Skills Section */}
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              {/* Skills I Know */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent" />
                  Skills I Can Teach
                </h2>
                <div className="flex flex-wrap gap-2 mb-4 min-h-[48px]">
                  {knows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Select skills below</p>
                  ) : (
                    knows.map(skillId => (
                      <motion.div
                        key={skillId}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="relative group"
                      >
                        <SkillChip skillId={skillId} variant="teaches" size="sm" />
                        <button
                          onClick={() => toggleSkill(skillId, 'knows')}
                          className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectingFor('knows')}
                  className={selectingFor === 'knows' ? 'border-accent text-accent' : ''}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Skills
                </Button>
              </div>

              {/* Skills I Want */}
              <div className="bg-card rounded-2xl border border-border p-6">
                <h2 className="font-display text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  Skills I Want to Learn
                </h2>
                <div className="flex flex-wrap gap-2 mb-4 min-h-[48px]">
                  {wants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Select skills below</p>
                  ) : (
                    wants.map(skillId => (
                      <motion.div
                        key={skillId}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="relative group"
                      >
                        <SkillChip skillId={skillId} variant="wants" size="sm" />
                        <button
                          onClick={() => toggleSkill(skillId, 'wants')}
                          className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </motion.div>
                    ))
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectingFor('wants')}
                  className={selectingFor === 'wants' ? 'border-secondary text-secondary' : ''}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Skills
                </Button>
              </div>
            </div>

            {/* Skill Picker */}
            <div className="bg-card rounded-2xl border border-border p-6 mb-6">
              <h3 className="font-medium text-foreground mb-4">
                Select skills to {selectingFor === 'knows' ? 'teach' : 'learn'}:
              </h3>
              
              {/* Category Tabs */}
              <div className="flex flex-wrap gap-2 mb-4">
                {SKILL_CATEGORIES.map(category => (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      activeCategory === category
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {/* Skills Grid */}
              <div className="flex flex-wrap gap-2">
                {getSkillsByCategory(activeCategory).map(skill => {
                  const isSelected = selectingFor === 'knows' 
                    ? knows.includes(skill.id)
                    : wants.includes(skill.id);
                  const isOther = selectingFor === 'knows'
                    ? wants.includes(skill.id)
                    : knows.includes(skill.id);
                  
                  return (
                    <button
                      key={skill.id}
                      onClick={() => !isOther && toggleSkill(skill.id, selectingFor)}
                      disabled={isOther}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? selectingFor === 'knows'
                            ? 'bg-accent/20 text-accent-foreground ring-2 ring-accent'
                            : 'bg-secondary/20 text-secondary-foreground ring-2 ring-secondary'
                          : isOther
                            ? 'bg-muted/50 text-muted-foreground cursor-not-allowed opacity-50'
                            : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      <span>{skill.icon}</span>
                      <span>{skill.name}</span>
                      {isSelected && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                variant="hero"
                size="lg"
                onClick={handleSave}
                disabled={isSaving || knows.length === 0 || wants.length === 0}
                className="gap-2"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save & Find Matches
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Profile;
