import { motion } from 'framer-motion';
import { SKILLS } from '@/data/skills';

const floatingSkills = [
  { skill: SKILLS[0], x: '10%', y: '20%', delay: 0, duration: 6 },
  { skill: SKILLS[2], x: '85%', y: '15%', delay: 0.5, duration: 7 },
  { skill: SKILLS[13], x: '75%', y: '70%', delay: 1, duration: 5.5 },
  { skill: SKILLS[8], x: '15%', y: '75%', delay: 1.5, duration: 6.5 },
  { skill: SKILLS[20], x: '50%', y: '10%', delay: 2, duration: 7.5 },
  { skill: SKILLS[25], x: '25%', y: '45%', delay: 0.3, duration: 6 },
  { skill: SKILLS[14], x: '80%', y: '45%', delay: 0.8, duration: 5 },
  { skill: SKILLS[4], x: '60%', y: '80%', delay: 1.2, duration: 6.8 },
];

export const FloatingSkills = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Gradient glow effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-secondary/10 rounded-full blur-3xl" />
      
      {floatingSkills.map((item, index) => (
        <motion.div
          key={index}
          className="absolute"
          style={{ left: item.x, top: item.y }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ 
            opacity: [0.4, 0.8, 0.4],
            y: [0, -25, 0],
            x: [0, 10, 0],
            rotate: [-2, 2, -2],
          }}
          transition={{
            delay: item.delay,
            duration: item.duration,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="px-4 py-2 bg-card/80 backdrop-blur-md rounded-full shadow-lg border border-border/50 flex items-center gap-2">
            <span className="text-xl">{item.skill.icon}</span>
            <span className="text-sm font-medium text-foreground">{item.skill.name}</span>
          </div>
        </motion.div>
      ))}
      
      {/* Connection lines */}
      <svg className="absolute inset-0 w-full h-full opacity-20">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity="0.3" />
            <stop offset="50%" stopColor="hsl(var(--secondary))" stopOpacity="0.5" />
            <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <motion.path
          d="M100,200 Q300,100 500,250 T800,200"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 3, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        />
        <motion.path
          d="M150,400 Q400,300 600,450 T900,350"
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="1"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 4, delay: 1, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
};
