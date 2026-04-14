import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO, isToday } from 'date-fns';
import { Appointment, Service, ShopSettings, DEFAULT_SERVICES } from '@/src/types';
import { auth } from '@/src/lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  subscribeToTodayBookings, 
  updateAppointmentStatus, 
  updateSettings, 
  clearAllDatabaseData, 
  subscribeToSettings,
  addService,
  updateService,
  deleteService,
  subscribeToServices,
  triggerEmergencyLeave,
  markArrived
} from '@/src/lib/db';
import { loginWithGoogle } from '@/src/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  Users, 
  Clock, 
  IndianRupee, 
  CheckCircle2, 
  Play, 
  XCircle, 
  RotateCcw, 
  Store, 
  Pause, 
  TrendingUp,
  Trash2,
  Phone,
  Calendar,
  Camera,
  Plus,
  Settings as SettingsIcon,
  AlertTriangle,
  LayoutDashboard,
  Scissors,
  Info,
  Loader2
} from 'lucide-react';
import QRScanner from './QRScanner';
import Analytics from './Analytics';

export default function AdminDashboard() {
  const [bookings, setBookings] = useState<Appointment[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [isResetting, setIsResetting] = useState(false);
  const [activeTab, setActiveTab] = useState('queue');
  const [showScanner, setShowScanner] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Form states
  const [newService, setNewService] = useState<Partial<Service>>({ name: '', price: 0, duration: 30, category: 'Hair' });

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
    });
    const unsubBookings = subscribeToTodayBookings(setBookings);
    const unsubSettings = subscribeToSettings(setSettings);
    const unsubServices = subscribeToServices(setServices);
    return () => {
      unsubAuth();
      unsubBookings();
      unsubSettings();
      unsubServices();
    };
  }, []);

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

  const stats = useMemo(() => {
    const active = bookings.filter(b => b.status !== 'cancelled');
    const completed = active.filter(b => b.status === 'completed');
    const revenue = completed.reduce((acc, b) => acc + b.totalPrice, 0);
    return {
      total: active.length,
      completed: completed.length,
      revenue,
      pending: active.filter(b => b.status === 'pending').length,
      inProgress: active.filter(b => b.status === 'in-progress').length,
    };
  }, [bookings]);

  const handleStatusChange = async (id: string, status: Appointment['status']) => {
    try {
      await updateAppointmentStatus(id, status);
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleToggleShop = async (val: boolean) => {
    try {
      await updateSettings({ shopOpen: val });
      toast.success(`Shop is now ${val ? 'Open' : 'Closed'}`);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const handleTogglePause = async (val: boolean) => {
    try {
      await updateSettings({ pauseBookings: val });
      toast.success(`Bookings ${val ? 'Paused' : 'Resumed'}`);
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  const handleEmergencyLeave = async (val: boolean) => {
    if (!val) {
      // If turning off emergency leave, just update settings
      try {
        await updateSettings({ emergencyLeave: false, shopOpen: true });
        toast.success('Emergency leave deactivated');
      } catch (error) {
        toast.error('Failed to update settings');
      }
      return;
    }

    if (!confirm('CRITICAL: This will cancel ALL today\'s bookings and close the shop. Proceed?')) return;
    try {
      await triggerEmergencyLeave(bookings);
      toast.success('Emergency leave triggered. All bookings cancelled.');
    } catch (error) {
      toast.error('Failed to trigger emergency leave');
    }
  };

  const handleReset = async () => {
    if (!confirm('CRITICAL: This will delete ALL bookings, ALL services, and reset settings to default. This cannot be undone. Proceed?')) return;
    setIsResetting(true);
    try {
      await clearAllDatabaseData();
      toast.success('All database data has been cleared and reset');
    } catch (error) {
      toast.error('Failed to clear database');
    } finally {
      setIsResetting(false);
    }
  };

  const handleAddService = async () => {
    if (!newService.name || !newService.price) return;
    try {
      await addService(newService as Omit<Service, 'id'>);
      setNewService({ name: '', price: 0, duration: 30, category: 'Hair' });
      toast.success('Service added');
    } catch (error) {
      toast.error('Failed to add service');
    }
  };

  const handleUpdateAbout = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updates = {
      aboutTitle: formData.get('aboutTitle') as string,
      aboutDescription: formData.get('aboutDescription') as string,
      aboutImage: formData.get('aboutImage') as string,
      openingTime: formData.get('openingTime') as string,
      closingTime: formData.get('closingTime') as string,
    };
    try {
      await updateSettings(updates);
      toast.success('Settings updated');
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  return (
    <div className="section-dark min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
          <div className="space-y-1">
            <h2 className="text-4xl font-bold">Admin <span className="gradient-text">Command Center</span></h2>
            <p className="text-text-secondary font-medium">Full control over White Salon operations.</p>
            {!fbUser && (
              <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center gap-3 text-yellow-500">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div className="text-xs font-bold">
                  <p>Firebase Auth Required for Database Updates.</p>
                  <button onClick={handleGoogleLogin} className="underline hover:text-yellow-400 mt-1">
                    Sign in with Google now
                  </button>
                </div>
              </div>
            )}
            {fbUser && fbUser.email !== "whitesalontirur@gmail.com" && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <div className="text-xs font-bold">
                  <p>Connected as {fbUser.email}. This account does not have admin permissions.</p>
                  <button onClick={handleGoogleLogin} className="underline hover:text-red-300 mt-1">
                    Switch to Admin Account
                  </button>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-4">
            <Button 
              onClick={() => setShowScanner(true)}
              className="h-14 rounded-xl px-6 bg-accent-glow/20 border border-accent-glow/30 text-accent-glow hover:bg-accent-glow/30 font-bold"
            >
              <Camera className="w-5 h-5 mr-2" />
              Scan QR
            </Button>
            <div className="glass p-4 rounded-2xl flex items-center gap-6 border-white/10">
              <div className="flex items-center gap-3">
                <Label htmlFor="shop-open" className="text-sm font-bold cursor-pointer text-white">Shop Open</Label>
                {settings ? (
                  <Switch 
                    id="shop-open" 
                    checked={settings.shopOpen} 
                    onCheckedChange={handleToggleShop}
                    className="data-[state=checked]:bg-green-500"
                  />
                ) : (
                  <Loader2 className="w-4 h-4 animate-spin text-white/50" />
                )}
              </div>
              <div className="w-px h-8 bg-white/10" />
              <div className="flex items-center gap-3">
                <Label htmlFor="pause-bookings" className="text-sm font-bold cursor-pointer text-white">Pause</Label>
                {settings ? (
                  <Switch 
                    id="pause-bookings" 
                    checked={settings.pauseBookings} 
                    onCheckedChange={handleTogglePause}
                    className="data-[state=checked]:bg-yellow-500"
                  />
                ) : (
                  <Loader2 className="w-4 h-4 animate-spin text-white/50" />
                )}
              </div>
            </div>
          </div>
        </div>

        <Tabs defaultValue="queue" className="space-y-8" onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 p-1 h-auto flex-wrap justify-start">
            <TabsTrigger value="queue" className="data-[state=active]:bg-accent-glow data-[state=active]:text-white text-white/70 font-bold py-3 px-6 rounded-lg">
              <LayoutDashboard className="w-4 h-4 mr-2" /> Live Queue
            </TabsTrigger>
            <TabsTrigger value="services" className="data-[state=active]:bg-accent-glow data-[state=active]:text-white text-white/70 font-bold py-3 px-6 rounded-lg">
              <Scissors className="w-4 h-4 mr-2" /> Services
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-accent-glow data-[state=active]:text-white text-white/70 font-bold py-3 px-6 rounded-lg">
              <TrendingUp className="w-4 h-4 mr-2" /> Analytics
            </TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-accent-glow data-[state=active]:text-white text-white/70 font-bold py-3 px-6 rounded-lg">
              <SettingsIcon className="w-4 h-4 mr-2" /> Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="queue" className="space-y-12">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Revenue', value: `₹${stats.revenue}`, icon: IndianRupee, color: 'text-green-400' },
                { label: 'Customers', value: stats.total, icon: Users, color: 'text-blue-400' },
                { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-emerald-400' },
                { label: 'Queue', value: stats.pending, icon: Clock, color: 'text-yellow-400' },
              ].map((stat, i) => (
                <Card key={i} className="glass border-white/10 overflow-hidden shadow-xl hover:scale-[1.03] transition-all duration-300">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center ${stat.color}`}>
                      <stat.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs text-text-secondary font-black uppercase tracking-widest">{stat.label}</p>
                      <p className="text-3xl font-black text-white">{stat.value}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <Clock className="text-accent-glow" />
                  Queue Monitor
                </h3>
                <Button variant="destructive" onClick={handleReset} disabled={isResetting} className="bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 font-bold">
                  <RotateCcw className={`w-4 h-4 mr-2 ${isResetting ? 'animate-spin' : ''}`} />
                  Clear All Data
                </Button>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {bookings.filter(b => b.status !== 'cancelled').length === 0 ? (
                  <div className="glass-card p-12 text-center space-y-4">
                    <Users className="w-12 h-12 text-text-secondary mx-auto opacity-20" />
                    <p className="text-text-secondary font-bold italic">No active bookings for today.</p>
                  </div>
                ) : (
                  bookings
                    .filter(b => b.status !== 'cancelled')
                    .map((booking, i) => (
                      <motion.div
                      key={booking.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`glass-card p-6 flex flex-col md:flex-row items-start md:items-center gap-6 border-l-4 shadow-xl ${
                        booking.status === 'in-progress' ? 'border-l-blue-500' : 
                        booking.status === 'completed' ? 'border-l-green-500' :
                        booking.status === 'cancelled' ? 'border-l-red-500' : 'border-l-yellow-500'
                      }`}
                    >
                      <div className="flex-grow space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-accent-glow font-black text-lg">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div className="space-y-0.5">
                            <h4 className="text-xl font-black text-white">{booking.name}</h4>
                            <p className="text-[10px] text-accent-glow font-bold tracking-widest uppercase">{booking.bookingId}</p>
                          </div>
                          {booking.isArrived && (
                            <Badge className="bg-green-500 text-white font-bold">Arrived</Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-text-secondary font-bold">
                          <span className="flex items-center gap-1"><Phone className="w-4 h-4 text-accent-glow" /> {booking.phone}</span>
                          <span className="flex items-center gap-1"><Clock className="w-4 h-4 text-accent-glow" /> {format(parseISO(booking.startTime), 'hh:mm a')}</span>
                          <span className="flex items-center gap-1"><IndianRupee className="w-4 h-4 text-accent-glow" /> ₹{booking.totalPrice}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        {booking.status === 'pending' && (
                          <Button size="sm" onClick={() => handleStatusChange(booking.id, 'in-progress')} className="bg-blue-600 hover:bg-blue-700 font-bold hover:scale-[1.05] transition-all">
                            <Play className="w-4 h-4 mr-2" /> Start
                          </Button>
                        )}
                        {booking.status === 'in-progress' && (
                          <Button size="sm" onClick={() => handleStatusChange(booking.id, 'completed')} className="bg-green-600 hover:bg-green-700 font-bold hover:scale-[1.05] transition-all">
                            <CheckCircle2 className="w-4 h-4 mr-2" /> Complete
                          </Button>
                        )}
                        {(booking.status === 'pending' || booking.status === 'in-progress') && (
                          <Button size="sm" variant="outline" onClick={() => handleStatusChange(booking.id, 'cancelled')} className="border-red-500/50 text-red-400 hover:bg-red-500/10 font-bold hover:scale-[1.05] transition-all">
                            <XCircle className="w-4 h-4 mr-2" /> Cancel
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="services" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card className="glass border-white/10 lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
                    <Plus className="text-accent-glow" /> Add Service
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="font-bold text-white">Service Name</Label>
                    <Input 
                      value={newService.name} 
                      onChange={e => setNewService({...newService, name: e.target.value})}
                      className="glass border-white/10 font-bold text-white placeholder:text-white/40"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-white">Category</Label>
                    <Select onValueChange={(val) => setNewService({...newService, category: val as any})} defaultValue="Hair">
                      <SelectTrigger className="glass border-white/10 font-bold text-white">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="glass border-white/10">
                        <SelectItem value="Hair" className="font-bold text-white">Hair</SelectItem>
                        <SelectItem value="Beard" className="font-bold text-white">Beard</SelectItem>
                        <SelectItem value="Face" className="font-bold text-white">Face</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="font-bold text-white">Price (₹)</Label>
                      <Input 
                        type="number"
                        value={newService.price} 
                        onChange={e => setNewService({...newService, price: Number(e.target.value)})}
                        className="glass border-white/10 font-bold text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold text-white">Duration (min)</Label>
                      <Input 
                        type="number"
                        value={newService.duration} 
                        onChange={e => setNewService({...newService, duration: Number(e.target.value)})}
                        className="glass border-white/10 font-bold text-white"
                      />
                    </div>
                  </div>
                  <Button onClick={handleAddService} className="w-full bg-accent-glow text-white font-bold h-12">
                    Add Service
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xl font-bold">Existing Services</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map(service => (
                    <div key={service.id} className="glass-card p-4 flex justify-between items-center border-white/5">
                      <div>
                        <p className="font-bold">{service.name}</p>
                        <p className="text-xs text-text-secondary font-bold">₹{service.price} • {service.duration}m</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => deleteService(service.id)} className="text-red-400 hover:bg-red-500/10">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <Analytics bookings={bookings} />
          </TabsContent>

          <TabsContent value="settings" className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="glass border-white/10">
                <CardHeader>
                  <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
                    <Info className="text-accent-glow" /> About Section
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleUpdateAbout} className="space-y-4">
                    <div className="space-y-2">
                      <Label className="font-bold text-white">Title</Label>
                      <Input name="aboutTitle" defaultValue={settings?.aboutTitle} className="glass border-white/10 font-bold text-white" />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold text-white">Description</Label>
                      <Textarea name="aboutDescription" defaultValue={settings?.aboutDescription} className="glass border-white/10 font-bold h-32 text-white" />
                    </div>
                    <div className="space-y-2">
                      <Label className="font-bold text-white">Profile Image URL</Label>
                      <Input name="aboutImage" defaultValue={settings?.aboutImage} className="glass border-white/10 font-bold text-white" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="font-bold text-white">Opening Time</Label>
                        <Input name="openingTime" type="time" defaultValue={settings?.openingTime} className="glass border-white/10 font-bold text-white" />
                      </div>
                      <div className="space-y-2">
                        <Label className="font-bold text-white">Closing Time</Label>
                        <Input name="closingTime" type="time" defaultValue={settings?.closingTime} className="glass border-white/10 font-bold text-white" />
                      </div>
                    </div>
                    <Button type="submit" className="w-full bg-accent-glow text-white font-bold h-12">
                      Save Settings
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="glass border-red-500/20 bg-red-500/5">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-red-400 flex items-center gap-2">
                    <AlertTriangle /> Danger Zone
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-bold text-red-400">Emergency Leave</p>
                        <p className="text-xs text-red-400/70">Cancel all bookings and close shop immediately.</p>
                      </div>
                      <Switch 
                        checked={settings?.emergencyLeave} 
                        onCheckedChange={handleEmergencyLeave}
                        className="data-[state=checked]:bg-red-500"
                      />
                    </div>
                  </div>
                  <Button variant="destructive" onClick={handleReset} className="w-full h-12 font-bold">
                    Clear All Database Data
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AnimatePresence>
        {showScanner && (
          <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
            <QRScanner bookings={bookings} onClose={() => setShowScanner(false)} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
