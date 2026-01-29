import { motion } from 'framer-motion';
import { getSkillById } from '@/data/skills';
import { cn } from '@/lib/utils';

interface SkillChipProps {
  skillId: string;
  variant?: 'default' | 'teaches' | 'wants' | 'floating';
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

export const SkillChip = ({ 
  skillId, 
  variant = 'default', 
  size = 'md',
  animated = false,
  className 
}: SkillChipProps) => {
  const skill = getSkillById(skillId);
  
  if (!skill) return null;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const variantClasses = {
    default: 'bg-muted text-foreground',
    teaches: 'bg-accent/20 text-accent-foreground border border-accent/30',
    wants: 'bg-secondary/20 text-secondary-foreground border border-secondary/30',
    floating: 'bg-card/90 backdrop-blur-sm text-foreground shadow-lg border border-border/50',
  };

  const chipContent = (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full font-medium transition-all duration-200',
      sizeClasses[size],
      variantClasses[variant],
      animated && 'hover:scale-105',
      className
    )}>
      <span className="text-base">{skill.icon}</span>
      <span>{skill.name}</span>
    </span>
  );

  if (animated) {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      >
        {chipContent}
      </motion.div>
    );
  }

  return chipContent;
};
