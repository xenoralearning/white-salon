import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Service, DEFAULT_SERVICES } from '@/src/types';
import { subscribeToServices } from '@/src/lib/db';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, IndianRupee, Sparkles } from 'lucide-react';

export default function ServicesList() {
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);

  useEffect(() => {
    const unsubscribe = subscribeToServices((s) => {
      setServices(s);
    });
    return () => unsubscribe();
  }, []);

  const categories = ['Hair', 'Beard', 'Face'];

  return (
    <section className="section-light py-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">Our Services</h2>
          <p className="max-w-xl mx-auto font-medium">
            Tailored grooming solutions for every style. Experience the art of precision.
          </p>
        </div>

        <Tabs defaultValue="Hair" className="w-full">
          <div className="flex justify-center mb-12">
            <TabsList className="bg-gray-100 p-1 rounded-2xl h-14 border border-gray-200">
              {categories.map(cat => (
                <TabsTrigger 
                  key={cat} 
                  value={cat}
                  className="rounded-xl px-8 h-full data-[state=active]:bg-heading-dark data-[state=active]:text-white transition-all duration-200 font-bold"
                >
                  {cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {categories.map(cat => (
            <TabsContent key={cat} value={cat} className="mt-0 outline-none">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {services.filter(s => s.category === cat).map((service, i) => (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="light-card overflow-hidden group"
                  >
                    <div className="h-40 overflow-hidden relative">
                      <img 
                        src={service.image || `https://picsum.photos/seed/${service.id}/800/400`} 
                        alt={service.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 right-3">
                        <div className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm">
                          <Sparkles className="w-4 h-4 text-heading-dark" />
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h3 className="text-xl font-bold text-heading-dark group-hover:text-sky-blue transition-colors">{service.name}</h3>
                          <p className="text-sm text-gray-500 font-bold malayalam-text">{service.malayalam}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-heading-dark font-black text-xl">
                            <IndianRupee className="w-4 h-4" />
                            <span>{service.price}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 pt-4 border-t border-gray-50">
                        <div className="flex items-center gap-2 text-gray-400 font-bold">
                          <Clock className="w-4 h-4" />
                          <span className="text-xs">{service.duration} mins</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}
