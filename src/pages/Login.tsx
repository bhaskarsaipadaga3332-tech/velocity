import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PageWrapper } from '@/components/PageWrapper';
import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/config/appConfig';
import { authService } from '@/services/authService';
import { useAuth } from '@/contexts/AuthContext';
import { Chrome, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const user = await authService.signInWithGoogle();
      login(user);
      toast.success(`Welcome, ${user.name}!`);
      navigate('/profile');
    } catch (error) {
      toast.error('Sign in failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageWrapper>
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero p-4">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div className="bg-card rounded-2xl border border-border shadow-lg p-8">
            {/* Logo */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-4">
                <span className="text-primary-foreground font-bold text-2xl">SS</span>
              </div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Welcome to {APP_CONFIG.name}
              </h1>
              <p className="text-muted-foreground mt-2">
                Sign in to start swapping skills with peers
              </p>
            </div>

            {/* Google Sign In Button */}
            <Button
              variant="outline"
              size="lg"
              className="w-full gap-3 h-14 text-base"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Chrome className="w-5 h-5" />
              )}
              Continue with Google
            </Button>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-card px-4 text-sm text-muted-foreground">
                  or
                </span>
              </div>
            </div>

            {/* Skip to Demo */}
            <Button
              variant="ghost"
              className="w-full gap-2"
              onClick={() => {
                toast.success('Welcome to the demo!');
                navigate('/profile');
              }}
            >
              Try Demo Mode
              <ArrowRight className="w-4 h-4" />
            </Button>

            {/* Terms */}
            <p className="text-xs text-muted-foreground text-center mt-8">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </motion.div>
      </div>
    </PageWrapper>
  );
};

export default Login;
