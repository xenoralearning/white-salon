import React from 'react';
import { motion } from 'motion/react';
import { ShopSettings } from '../types';

interface AboutProps {
  settings: ShopSettings | null;
}

export default function About({ settings }: AboutProps) {
  if (!settings) return null;

  return (
    <section id="about" className="section-light py-24 px-4 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl relative z-10">
              <img 
                src={settings.aboutImage} 
                alt={settings.aboutTitle}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            {/* Decorative elements */}
            <div className="absolute -top-8 -left-8 w-64 h-64 bg-accent-glow/10 rounded-full blur-3xl -z-0" />
            <div className="absolute -bottom-8 -right-8 w-64 h-64 bg-primary-gradient/10 rounded-full blur-3xl -z-0" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <h2 className="text-5xl font-bold text-heading-dark leading-tight">
                {settings.aboutTitle}
              </h2>
              <div className="w-20 h-1.5 bg-accent-glow rounded-full" />
            </div>
            
            <p className="text-xl text-gray-600 leading-relaxed font-medium">
              {settings.aboutDescription}
            </p>

            <div className="grid grid-cols-2 gap-8 pt-8">
              <div className="space-y-2">
                <h4 className="text-4xl font-black text-heading-dark">21+</h4>
                <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">Years Experience Across India</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-4xl font-black text-heading-dark">1000+</h4>
                <p className="text-sm text-gray-500 font-bold uppercase tracking-widest">Happy Customers</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
