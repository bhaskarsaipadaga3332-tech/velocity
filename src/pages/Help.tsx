import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { botService, BotMessage, quickSuggestions } from '@/services/botService';
import { HelpCircle, Send, Bot, User, Loader2 } from 'lucide-react';

const Help = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load welcome message on mount
    const loadWelcome = async () => {
      const welcome = await botService.getWelcomeMessage();
      setMessages([welcome]);
    };
    loadWelcome();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (messageText?: string) => {
    const textToSend = messageText || input.trim();
    if (!textToSend) return;

    const userMessage: BotMessage = {
      id: `user-${Date.now()}`,
      text: textToSend,
      isBot: false,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await botService.generateResponse(textToSend);
      setMessages(prev => [...prev, response]);
    } catch (error) {
      console.error('Bot error:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAction = (type: string, value: string) => {
    if (type === 'navigate') {
      navigate(value);
    } else if (type === 'message') {
      handleSend(value);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <PageWrapper>
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Header */}
            <div className="mb-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-secondary flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-8 h-8 text-primary-foreground" />
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground mb-2">
                Help Center
              </h1>
              <p className="text-muted-foreground">
                Ask SkillBot anything about how SkillSwap works
              </p>
            </div>

            {/* Chat Container */}
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              {/* Messages */}
              <div className="h-[400px] overflow-y-auto p-4 space-y-4">
                <AnimatePresence>
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`flex gap-3 ${msg.isBot ? '' : 'flex-row-reverse'}`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        msg.isBot 
                          ? 'bg-gradient-to-br from-accent to-secondary' 
                          : 'bg-primary'
                      }`}>
                        {msg.isBot ? (
                          <Bot className="w-4 h-4 text-primary-foreground" />
                        ) : (
                          <User className="w-4 h-4 text-primary-foreground" />
                        )}
                      </div>
                      <div className="flex flex-col gap-2 max-w-[80%]">
                        <div className={`px-4 py-3 rounded-2xl ${
                          msg.isBot
                            ? 'bg-muted text-foreground rounded-bl-md'
                            : 'bg-primary text-primary-foreground rounded-br-md'
                        }`}>
                          <p className="text-sm whitespace-pre-line">{msg.text}</p>
                        </div>
                        {msg.actions && msg.actions.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {msg.actions.map((action, idx) => (
                              <Button
                                key={idx}
                                size="sm"
                                variant="outline"
                                onClick={() => handleAction(action.type, action.value)}
                                className="text-xs"
                              >
                                {action.label}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Typing Indicator */}
                <AnimatePresence>
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex gap-3"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-secondary flex items-center justify-center">
                        <Bot className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Questions */}
              <div className="px-4 py-3 border-t border-border bg-muted/30">
                <div className="flex flex-wrap gap-2">
                  {quickSuggestions.map(suggestion => (
                    <button
                      key={suggestion.label}
                      onClick={() => handleSend(suggestion.label)}
                      className="px-3 py-1.5 text-xs font-medium bg-background border border-border rounded-full hover:bg-muted transition-colors inline-flex items-center gap-1"
                    >
                      <span>{suggestion.icon}</span>
                      <span>{suggestion.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex gap-3"
                >
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask a question..."
                    className="flex-1"
                    disabled={isTyping}
                  />
                  <Button type="submit" size="icon" disabled={!input.trim() || isTyping}>
                    {isTyping ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </form>
              </div>
            </div>

            {/* FAQ Links */}
            <div className="mt-8 grid md:grid-cols-2 gap-4">
              <div className="bg-card rounded-xl border border-border p-5 hover:shadow-md transition-shadow">
                <h3 className="font-medium text-foreground mb-2">Getting Started Guide</h3>
                <p className="text-sm text-muted-foreground">
                  New to SkillSwap? Learn how to set up your profile and find your first match.
                </p>
              </div>
              <div className="bg-card rounded-xl border border-border p-5 hover:shadow-md transition-shadow">
                <h3 className="font-medium text-foreground mb-2">Safety Guidelines</h3>
                <p className="text-sm text-muted-foreground">
                  Tips for staying safe while swapping skills with new people.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Help;
