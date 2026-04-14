import React from 'react';
import { motion } from 'motion/react';
import { IndianRupee, Users, Star, TrendingUp } from 'lucide-react';
import { Appointment } from '../types';
import { format, parseISO } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AnalyticsProps {
  bookings: Appointment[];
}

export default function Analytics({ bookings }: AnalyticsProps) {
  const completed = bookings.filter(b => b.status === 'completed');
  const totalRevenue = completed.reduce((acc, b) => acc + b.totalPrice, 0);
  const totalCustomers = completed.length;

  // Calculate revenue over time (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return format(d, 'yyyy-MM-dd');
  }).reverse();

  const revenueData = last7Days.map(date => {
    const dayBookings = completed.filter(b => b.date === date);
    const revenue = dayBookings.reduce((acc, b) => acc + b.totalPrice, 0);
    return {
      date: format(parseISO(date), 'MMM dd'),
      revenue
    };
  });

  // Calculate popular services
  const serviceCounts: Record<string, number> = {};
  completed.forEach(b => {
    b.serviceNames.forEach(name => {
      serviceCounts[name] = (serviceCounts[name] || 0) + 1;
    });
  });

  const popularServicesData = Object.entries(serviceCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const stats = [
    { label: 'Total Revenue', value: `₹${totalRevenue}`, icon: IndianRupee, color: 'text-green-400' },
    { label: 'Customers Served', value: totalCustomers, icon: Users, color: 'text-blue-400' },
    { label: 'Avg. Ticket Size', value: `₹${totalCustomers ? Math.round(totalRevenue / totalCustomers) : 0}`, icon: TrendingUp, color: 'text-purple-400' },
    { label: 'Popular Service', value: popularServicesData[0]?.name || 'N/A', icon: Star, color: 'text-yellow-400' },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-6 space-y-4"
          >
            <div className="flex justify-between items-start">
              <div className={`p-3 rounded-xl bg-white/5 ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-text-secondary uppercase tracking-widest">{stat.label}</span>
            </div>
            <h4 className="text-2xl font-black text-white truncate">{stat.value}</h4>
          </motion.div>
        ))}
      </div>

      <div className="glass-card p-8 space-y-6">
        <h3 className="text-xl font-bold flex items-center gap-2 text-white">
          <TrendingUp className="text-accent-glow" />
          Revenue Trends (Last 7 Days)
        </h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenueData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#9BBCE0" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
                dy={10}
              />
              <YAxis 
                stroke="#9BBCE0" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(6, 11, 31, 0.9)', 
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)',
                  color: '#fff'
                }}
                itemStyle={{ color: '#6EC6FF' }}
              />
              <Line 
                type="monotone" 
                dataKey="revenue" 
                stroke="#6EC6FF" 
                strokeWidth={3} 
                dot={{ fill: '#6EC6FF', strokeWidth: 2, r: 4, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
