import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Scissors, Calendar, Clock, Settings as SettingsIcon, LogOut, Menu, X, ChevronRight, User, Phone, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { auth, logout as firebaseLogout } from '@/src/lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { subscribeToSettings, initializeSettings, initializeServices } from '@/src/lib/db';
import { ShopSettings, DEFAULT_SERVICES } from '@/src/types';
import { useAdminAuth } from '@/src/lib/adminAuth';
import LoginModal from './components/LoginModal';

// Sections
import Hero from './components/Hero';
import ServicesList from './components/ServicesList';
import BookingForm from './components/BookingForm';
import AdminDashboard from './components/AdminDashboard';
import About from './components/About';

export default function App() {
  const [activeSection, setActiveSection] = useState<'home' | 'services' | 'booking' | 'admin' | 'about'>('home');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const { isAdmin, login, logout: adminLogout } = useAdminAuth();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });

    const unsubscribeSettings = subscribeToSettings((s) => {
      setSettings(s);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSettings();
    };
  }, []);

  useEffect(() => {
    // Only initialize data if user is logged in and is the admin
    // This prevents "permission denied" errors for regular users or unauthenticated sessions
    if (user && user.email === "whitesalontirur@gmail.com") {
      initializeSettings();
      initializeServices(DEFAULT_SERVICES);
    }
  }, [user]);

  const navItems = [
    { id: 'home', label: 'Home', icon: Scissors },
    { id: 'services', label: 'Services', icon: Menu },
    { id: 'about', label: 'About', icon: Info },
    { id: 'booking', label: 'Book Now', icon: Calendar },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: SettingsIcon }] : []),
  ];

  const handleNavClick = (id: any) => {
    setActiveSection(id);
    setIsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    adminLogout();
    setActiveSection('home');
    toast.info('Logged out from admin panel');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Toaster position="top-center" richColors />
      
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-4 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="glass-sky rounded-2xl px-6 py-3 flex items-center justify-between shadow-lg">
            <div 
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => setActiveSection('home')}
            >
              <div className="w-10 h-10 bg-heading-dark rounded-xl flex items-center justify-center shadow-lg">
                <Scissors className="text-white w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight text-heading-dark">White Salon</span>
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`nav-link flex items-center gap-2 ${
                    activeSection === item.id ? 'nav-link-active' : 'text-text-dark'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}
              {isAdmin ? (
                <div className="flex items-center gap-4 pl-4 border-l border-black/10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-heading-dark flex items-center justify-center text-white font-bold text-xs">
                      AD
                    </div>
                    <span className="text-xs text-text-dark font-bold hidden lg:block">Admin</span>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleLogout} className="text-text-dark hover:text-red-600">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setIsLoginModalOpen(true)} className="border-heading-dark text-heading-dark hover:bg-black/5 font-bold">
                  Admin Login
                </Button>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button className="md:hidden text-heading-dark" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-20 left-4 right-4 glass-sky rounded-2xl p-6 md:hidden shadow-2xl"
            >
              <div className="flex flex-col gap-4">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                      activeSection === item.id ? 'bg-black/10 text-heading-dark' : 'text-text-dark'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="font-bold">{item.label}</span>
                  </button>
                ))}
                {!isAdmin ? (
                  <Button onClick={() => setIsLoginModalOpen(true)} className="w-full bg-heading-dark text-white font-bold">
                    Admin Login
                  </Button>
                ) : (
                  <div className="pt-4 border-t border-black/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-heading-dark flex items-center justify-center text-white font-bold">
                        AD
                      </div>
                      <span className="text-sm font-bold text-text-dark">Admin</span>
                    </div>
                    <Button variant="ghost" size="icon" onClick={handleLogout} className="text-red-600">
                      <LogOut className="w-5 h-5" />
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
        onLogin={login} 
      />

      {/* Main Content */}
      <main className="flex-grow pt-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {activeSection === 'home' && (
              <>
                <Hero onBook={() => setActiveSection('booking')} onServices={() => setActiveSection('services')} />
                <About settings={settings} />
              </>
            )}
            {activeSection === 'services' && <ServicesList />}
            {activeSection === 'about' && <About settings={settings} />}
            {activeSection === 'booking' && <BookingForm settings={settings} />}
            {activeSection === 'admin' && isAdmin && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-16 px-4 bg-sky-blue text-text-dark mt-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Scissors className="text-heading-dark w-6 h-6" />
              <span className="text-2xl font-bold tracking-tight text-heading-dark">White Salon</span>
            </div>
            <p className="text-text-muted-dark text-sm font-medium leading-relaxed max-w-xs">
              Premium grooming experience for the modern gentleman. Sharp looks, smooth experience, and minimal professional vibes.
            </p>
          </div>
          <div className="space-y-4">
            <h4 className="text-lg font-bold text-heading-dark">Quick Links</h4>
            <div className="flex flex-col gap-2">
              {navItems.map(item => (
                <button key={item.id} onClick={() => handleNavClick(item.id)} className="text-text-muted-dark hover:text-heading-dark text-sm font-bold text-left transition-colors">
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-lg font-bold text-heading-dark">Contact</h4>
            <div className="space-y-2 text-sm font-bold text-text-muted-dark">
              <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-heading-dark" /> +91 98765 43210</p>
              <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-heading-dark" /> 10:00 AM - 10:00 PM</p>
              <p className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-heading-dark" /> Closed on Sundays</p>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-black/10 text-center text-xs font-bold text-text-muted-dark">
          © {new Date().getFullYear()} White Salon. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
