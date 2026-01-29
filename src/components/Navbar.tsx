import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { APP_CONFIG } from '@/config/appConfig';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { requestService } from '@/services/requestService';
import { useAuth } from '@/contexts/AuthContext';
import { Users, MessageSquare, Calendar, HelpCircle, User, ArrowRight, Bell, LogOut } from 'lucide-react';
import { toast } from 'sonner';

const navLinks = [
  { path: '/matches', label: 'Matches', icon: Users },
  { path: '/requests', label: 'Requests', icon: MessageSquare, showBadge: true },
  { path: '/chat', label: 'Chat', icon: MessageSquare },
  { path: '/schedule', label: 'Schedule', icon: Calendar },
  { path: '/help', label: 'Help', icon: HelpCircle },
];

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  const handleLogout = async () => {
    try {
      logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error: any) {
      console.error('Logout error:', error);
      toast.error('Failed to logout', {
        description: error.message
      });
    }
  };

  useEffect(() => {
    if (!user) return;

    // Real-time listener for pending requests
    const unsubscribe = requestService.onReceivedRequestsChange((requests) => {
      const pending = requests.filter(r => r.status === 'pending').length;
      setPendingCount(pending);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50"
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <ArrowRight className="w-5 h-5 text-white group-hover:translate-x-0.5 transition-transform" />
          </div>
          <span className="font-display text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            {APP_CONFIG.appName}
          </span>
        </Link>

        {/* Nav Links */}
        {user && (
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              const showNotification = link.showBadge && pendingCount > 0;
              
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    'relative px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                    isActive
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                >
                  <span className="flex items-center gap-2 relative">
                    <Icon className="w-4 h-4" />
                    {link.label}
                    {showNotification && (
                      <Badge 
                        variant="destructive" 
                        className="ml-1 h-5 w-5 flex items-center justify-center p-0 text-xs animate-pulse"
                      >
                        {pendingCount}
                      </Badge>
                    )}
                  </span>
                  {isActive && (
                    <motion.div
                      layoutId="navbar-indicator"
                      className="absolute inset-0 bg-primary/10 rounded-lg"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {/* Auth Actions */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link to="/profile">
                <Button variant="ghost" size="sm" className="gap-2">
                  <User className="w-4 h-4" />
                  Profile
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                className="gap-2 text-muted-foreground hover:text-destructive"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90">
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </motion.nav>
  );
};
