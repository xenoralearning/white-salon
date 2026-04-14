import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Lock, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { loginWithGoogle } from '@/src/lib/firebase';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (username: string, pass: string) => boolean;
}

export default function LoginModal({ isOpen, onClose, onLogin }: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Artificial delay for feel
    setTimeout(() => {
      const success = onLogin(username, password);
      if (success) {
        toast.success('Admin session started');
        onClose();
      } else {
        toast.error('Invalid credentials');
      }
      setIsLoading(false);
    }, 800);
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Firebase authentication successful');
    } catch (error) {
      toast.error('Google login failed');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-card p-8 w-full max-w-md space-y-8 relative"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-text-secondary hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-accent-glow/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-accent-glow" />
          </div>
          <h2 className="text-3xl font-bold">Admin <span className="gradient-text">Login</span></h2>
          <p className="text-text-secondary font-medium">Access the command center and manage your salon.</p>
        </div>

        <div className="space-y-4">
          <Button 
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
            variant="outline"
            className="w-full h-12 border-white/10 hover:bg-white/5 font-bold flex items-center justify-center gap-3"
          >
            {isGoogleLoading ? <Loader2 className="animate-spin w-5 h-5" /> : (
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            )}
            Sign in with Google (Required for DB)
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/10"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-bg-dark px-2 text-text-secondary font-bold">Or use credentials</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-white font-bold text-sm">Username</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <Input 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 h-12 glass border-white/10 focus:border-accent-glow/50 font-bold" 
                  placeholder="admin@whitesalon"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-white font-bold text-sm">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <Input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-12 glass border-white/10 focus:border-accent-glow/50 font-bold" 
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={isLoading}
              className="w-full h-14 bg-heading-dark text-white text-lg font-bold shadow-xl rounded-[10px] hover:brightness-110 transition-all"
            >
              {isLoading ? <Loader2 className="animate-spin mr-2" /> : null}
              Access Dashboard
            </Button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
