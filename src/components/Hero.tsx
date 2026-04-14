import React, { useState, useEffect } from 'react';
import { motion, useSpring, useTransform, animate } from 'motion/react';
import { Button } from '@/components/ui/button';
import { ChevronRight, Play } from 'lucide-react';

function Counter({ value, duration = 2 }: { value: string, duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  const numericValue = parseInt(value.replace(/\D/g, ''));
  const suffix = value.replace(/[0-9]/g, '');

  useEffect(() => {
    const controls = animate(0, numericValue, {
      duration,
      onUpdate(value) {
        setDisplayValue(Math.floor(value));
      },
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [numericValue, duration]);

  return <span>{displayValue}{suffix}</span>;
}

interface HeroProps {
  onBook: () => void;
  onServices: () => void;
}

export default function Hero({ onBook, onServices }: HeroProps) {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden px-4">
      {/* Video Background Placeholder / Cinematic Visuals */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-bg-dark/40 z-10" />
        <img 
          src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=2000" 
          alt="Barber Shop" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        {/* Minimal Overlays */}
        <div className="absolute inset-0 bg-linear-to-b from-bg-dark/60 via-transparent to-bg-dark/60" />
        <div className="absolute inset-0 bg-linear-to-r from-bg-dark/40 via-transparent to-bg-dark/40" />
      </div>

      <div className="relative z-20 max-w-5xl mx-auto text-center space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="space-y-6"
        >
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-sky-blue/30 blur-3xl rounded-full scale-150" />
            <h1 className="relative text-6xl md:text-8xl font-bold tracking-tight leading-none text-heading-dark px-8 py-6 bg-white/40 backdrop-blur-md rounded-3xl border border-white/30 shadow-2xl">
              White Salon
            </h1>
          </div>

          <p className="text-xl md:text-2xl text-white font-bold tracking-wide max-w-2xl mx-auto drop-shadow-lg">
            Sharp Looks. Smooth Experience.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <Button 
            size="lg" 
            onClick={onBook}
            className="h-14 px-8 bg-heading-dark text-white font-bold text-lg rounded-[10px] shadow-xl hover:scale-[1.03] hover:-translate-y-1 transition-all duration-200 group"
          >
            Book Appointment
            <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Button>
          <Button 
            size="lg" 
            onClick={onServices}
            className="h-14 px-8 bg-white text-heading-dark font-bold text-lg rounded-[10px] shadow-xl hover:bg-gray-50 hover:scale-[1.03] hover:-translate-y-1 transition-all duration-200"
          >
            View Services
          </Button>
        </motion.div>

        {/* Floating Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="pt-16 grid grid-cols-2 gap-8 md:gap-12 max-w-2xl mx-auto"
        >
          {[
            { label: 'Happy Customers', value: '1000+' },
            { label: 'Years Experience Across India', value: '21+' },
          ].map((stat, i) => (
            <div key={i} className="space-y-1">
              <div className="text-3xl md:text-4xl font-bold gradient-text">
                <Counter value={stat.value} />
              </div>
              <div className="text-[10px] md:text-xs text-text-secondary uppercase tracking-widest font-bold">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 text-white/30"
      >
        <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center p-1">
          <div className="w-1.5 h-1.5 bg-white/40 rounded-full" />
        </div>
      </motion.div>
    </section>
  );
}
