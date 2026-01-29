export interface Skill {
  id: string;
  name: string;
  category: string;
  icon: string;
}

export const SKILLS: Skill[] = [
  // Programming
  { id: 'python', name: 'Python', category: 'Programming', icon: '🐍' },
  { id: 'javascript', name: 'JavaScript', category: 'Programming', icon: '⚡' },
  { id: 'react', name: 'React', category: 'Programming', icon: '⚛️' },
  { id: 'typescript', name: 'TypeScript', category: 'Programming', icon: '📘' },
  { id: 'java', name: 'Java', category: 'Programming', icon: '☕' },
  { id: 'cpp', name: 'C++', category: 'Programming', icon: '🔧' },
  { id: 'rust', name: 'Rust', category: 'Programming', icon: '🦀' },
  { id: 'go', name: 'Go', category: 'Programming', icon: '🐹' },
  
  // Design
  { id: 'ui-design', name: 'UI Design', category: 'Design', icon: '🎨' },
  { id: 'ux-research', name: 'UX Research', category: 'Design', icon: '🔍' },
  { id: 'figma', name: 'Figma', category: 'Design', icon: '🖼️' },
  { id: 'illustration', name: 'Illustration', category: 'Design', icon: '✏️' },
  { id: 'motion-design', name: 'Motion Design', category: 'Design', icon: '🎬' },
  
  // Music
  { id: 'guitar', name: 'Guitar', category: 'Music', icon: '🎸' },
  { id: 'piano', name: 'Piano', category: 'Music', icon: '🎹' },
  { id: 'drums', name: 'Drums', category: 'Music', icon: '🥁' },
  { id: 'music-production', name: 'Music Production', category: 'Music', icon: '🎧' },
  { id: 'singing', name: 'Singing', category: 'Music', icon: '🎤' },
  
  // Languages
  { id: 'spanish', name: 'Spanish', category: 'Languages', icon: '🇪🇸' },
  { id: 'french', name: 'French', category: 'Languages', icon: '🇫🇷' },
  { id: 'mandarin', name: 'Mandarin', category: 'Languages', icon: '🇨🇳' },
  { id: 'german', name: 'German', category: 'Languages', icon: '🇩🇪' },
  { id: 'japanese', name: 'Japanese', category: 'Languages', icon: '🇯🇵' },
  
  // Academic
  { id: 'math', name: 'Mathematics', category: 'Academic', icon: '📐' },
  { id: 'physics', name: 'Physics', category: 'Academic', icon: '🔬' },
  { id: 'chemistry', name: 'Chemistry', category: 'Academic', icon: '⚗️' },
  { id: 'economics', name: 'Economics', category: 'Academic', icon: '📊' },
  { id: 'writing', name: 'Writing', category: 'Academic', icon: '✍️' },
  
  // Lifestyle
  { id: 'cooking', name: 'Cooking', category: 'Lifestyle', icon: '👨‍🍳' },
  { id: 'photography', name: 'Photography', category: 'Lifestyle', icon: '📷' },
  { id: 'fitness', name: 'Fitness', category: 'Lifestyle', icon: '💪' },
  { id: 'yoga', name: 'Yoga', category: 'Lifestyle', icon: '🧘' },
  { id: 'meditation', name: 'Meditation', category: 'Lifestyle', icon: '🧠' },
];

export const SKILL_CATEGORIES = [...new Set(SKILLS.map(s => s.category))];

export const getSkillById = (id: string): Skill | undefined => 
  SKILLS.find(skill => skill.id === id);

export const getSkillsByCategory = (category: string): Skill[] =>
  SKILLS.filter(skill => skill.category === category);
