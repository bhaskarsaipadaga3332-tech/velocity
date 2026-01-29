import { auth } from '@/config/firebase';
import { userService } from './userService';

export interface BotMessage {
  id: string;
  text: string;
  isBot: boolean;
  timestamp: Date;
  actions?: BotAction[];
}

export interface BotAction {
  label: string;
  type: 'navigate' | 'message';
  value: string;
}

interface Intent {
  patterns: RegExp[];
  responses: string[];
  actions?: BotAction[];
}

// Bot intents with pattern matching
const intents: Intent[] = [
  // Greetings
  {
    patterns: [/^(hi|hello|hey|good morning|good afternoon|good evening)/i],
    responses: [
      "Hi there! I'm SkillBot 🤖 How can I help you today?",
      "Hello! Welcome to SkillSwap. What can I assist you with?",
      "Hey! Need help navigating SkillSwap? Just ask!"
    ]
  },
  
  // Finding matches
  {
    patterns: [
      /how (do|can) i find (matches|people|users|partners)/i,
      /find (skill|match|partner|people)/i,
      /who can (teach|help|show) me/i
    ],
    responses: [
      "To find skill swap matches:\n1. Go to the Matches page\n2. Browse users who can teach what you want to learn\n3. See if your skills match their needs\n4. Click 'Swap' to send a request!"
    ],
    actions: [
      { label: "Go to Matches", type: "navigate", value: "/matches" }
    ]
  },

  // Sending requests
  {
    patterns: [
      /how (do|can) i send (a )?request/i,
      /send (swap )?request/i,
      /request (a )?swap/i
    ],
    responses: [
      "To send a swap request:\n1. Find someone on the Matches page\n2. Click the 'Swap' button on their card\n3. Write a friendly message explaining what you'd like to learn\n4. Submit and wait for them to accept!"
    ],
    actions: [
      { label: "Find Matches", type: "navigate", value: "/matches" }
    ]
  },

  // Checking requests
  {
    patterns: [
      /where (are|is) my (request|requests)/i,
      /check (my )?requests/i,
      /pending requests/i,
      /swap requests/i
    ],
    responses: [
      "You can manage all your swap requests on the Requests page:\n• Pending: Requests you received\n• Accepted: Confirmed swaps ready to schedule\n• Sent: Requests you sent to others"
    ],
    actions: [
      { label: "View Requests", type: "navigate", value: "/requests" }
    ]
  },

  // Scheduling sessions
  {
    patterns: [
      /how (do|can) i schedule/i,
      /book (a )?session/i,
      /set up (a )?meeting/i,
      /when can we meet/i
    ],
    responses: [
      "To schedule a session:\n1. Go to Requests page\n2. Switch to 'Accepted' tab\n3. Click 'Schedule' on a confirmed swap\n4. Pick a date, time, and meeting type\n5. Find it on your Schedule page!"
    ],
    actions: [
      { label: "View Schedule", type: "navigate", value: "/schedule" }
    ]
  },

  // Chat/Messaging
  {
    patterns: [
      /how (do|can) i (chat|message|talk)/i,
      /send (a )?message/i,
      /where (is|are) (the )?chat/i
    ],
    responses: [
      "To chat with someone:\n1. Accept their swap request first\n2. Click the chat icon in your accepted requests\n3. Or go to the Chat page to see all conversations\n4. Send messages in real-time!"
    ],
    actions: [
      { label: "Open Chat", type: "navigate", value: "/chat" }
    ]
  },

  // Profile/Skills
  {
    patterns: [
      /(update|edit|change) (my )?profile/i,
      /(add|update) (my )?skills/i,
      /what skills (can|should) i (add|offer)/i
    ],
    responses: [
      "Update your profile to get better matches:\n1. Go to Profile page\n2. Add skills you can teach\n3. Add skills you want to learn\n4. Upload a nice photo\n5. Write a bio about yourself"
    ],
    actions: [
      { label: "Edit Profile", type: "navigate", value: "/profile" }
    ]
  },

  // How it works
  {
    patterns: [
      /how does (this|skillswap) work/i,
      /what is (this|skillswap)/i,
      /explain (skillswap|this platform)/i
    ],
    responses: [
      "SkillSwap is peer-to-peer learning! Here's how:\n\n1. Add your skills to your profile\n2. Find people who teach what you want to learn\n3. Send them a swap request\n4. When accepted, chat and schedule a session\n5. Meet up and teach each other!\n\nNo money involved - just knowledge sharing! 📚"
    ]
  },

  // Popular skills
  {
    patterns: [
      /what skills (are popular|can i learn)/i,
      /popular skills/i,
      /skill ideas/i,
      /what should i learn/i
    ],
    responses: [
      "Popular skills on SkillSwap:\n\n💻 Tech: React, Python, Web Design\n🎨 Creative: Photography, Illustration, Video Editing\n🎵 Music: Guitar, Piano, Music Production\n🗣️ Languages: Spanish, French, Japanese\n📊 Business: Marketing, Excel, Public Speaking\n🍳 Life: Cooking, Fitness, Yoga\n\nWhat interests you?"
    ]
  },

  // Help/Support
  {
    patterns: [
      /help/i,
      /support/i,
      /i need help/i,
      /what can you do/i
    ],
    responses: [
      "I can help you with:\n\n✅ Finding matches\n✅ Sending swap requests\n✅ Scheduling sessions\n✅ Using chat\n✅ Updating your profile\n✅ Understanding how SkillSwap works\n\nWhat would you like to know?"
    ]
  },

  // Thanks
  {
    patterns: [
      /^(thank|thanks|thx)/i,
      /appreciate (it|you)/i
    ],
    responses: [
      "You're welcome! Happy skill swapping! 🎉",
      "Glad I could help! Let me know if you need anything else.",
      "Anytime! Enjoy learning and teaching on SkillSwap!"
    ]
  },

  // Default fallback
  {
    patterns: [/.*/],
    responses: [
      "I'm not sure I understand. Try asking about:\n• Finding matches\n• Sending requests\n• Scheduling sessions\n• Using chat\n• Updating your profile",
      "Hmm, I didn't quite get that. I can help with matches, requests, scheduling, chat, and profile updates. What would you like to know?",
      "Sorry, I'm still learning! Ask me about finding matches, sending requests, or scheduling sessions and I'll do my best to help."
    ]
  }
];

// Quick suggestions for users
export const quickSuggestions = [
  { label: "How do I find matches?", icon: "👥" },
  { label: "How do I send a request?", icon: "📨" },
  { label: "How do I schedule a session?", icon: "📅" },
  { label: "Where's my chat?", icon: "💬" },
  { label: "How does SkillSwap work?", icon: "❓" }
];

export const botService = {
  // Generate bot response based on user message
  generateResponse: async (userMessage: string): Promise<BotMessage> => {
    // Simulate typing delay
    await new Promise(resolve => setTimeout(resolve, 600));
    
    const normalizedMessage = userMessage.trim().toLowerCase();
    
    // Find matching intent
    let matchedIntent: Intent | null = null;
    
    for (const intent of intents) {
      for (const pattern of intent.patterns) {
        if (pattern.test(normalizedMessage)) {
          matchedIntent = intent;
          break;
        }
      }
      if (matchedIntent) break;
    }

    // Use default intent if no match
    if (!matchedIntent) {
      matchedIntent = intents[intents.length - 1];
    }

    // Pick random response from matched intent
    const randomResponse = matchedIntent.responses[
      Math.floor(Math.random() * matchedIntent.responses.length)
    ];

    // Create bot message
    const botMessage: BotMessage = {
      id: `bot-${Date.now()}`,
      text: randomResponse,
      isBot: true,
      timestamp: new Date(),
      actions: matchedIntent.actions
    };

    return botMessage;
  },

  // Get personalized greeting
  getGreeting: async (): Promise<string> => {
    const user = auth.currentUser;
    if (!user) return "Hi there! How can I help you today?";

    const userData = await userService.getUserById(user.uid);
    const userName = userData?.name.split(' ')[0] || 'there';
    
    const hour = new Date().getHours();
    let timeGreeting = 'Hello';
    if (hour < 12) timeGreeting = 'Good morning';
    else if (hour < 18) timeGreeting = 'Good afternoon';
    else timeGreeting = 'Good evening';

    return `${timeGreeting}, ${userName}! I'm SkillBot 🤖 How can I assist you with SkillSwap today?`;
  },

  // Get initial welcome message
  getWelcomeMessage: async (): Promise<BotMessage> => {
    const greeting = await botService.getGreeting();
    
    return {
      id: `bot-welcome-${Date.now()}`,
      text: greeting,
      isBot: true,
      timestamp: new Date()
    };
  }
};
