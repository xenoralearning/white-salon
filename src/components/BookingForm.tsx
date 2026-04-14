import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, addMinutes, isAfter, parseISO } from 'date-fns';
import { Service, Appointment, ShopSettings, DEFAULT_SERVICES } from '@/src/types';
import { subscribeToTodayBookings, subscribeToServices, createAppointment, findAppointmentByCode, cancelAppointmentByCustomer } from '@/src/lib/db';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, User, Phone, CheckCircle2, Loader2, Calendar, IndianRupee, Users, AlertCircle, QrCode, Download, Search, XCircle, Scissors } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const bookingSchema = z.object({
  name: z.string().min(2, 'Name is too short'),
  phone: z.string().min(10, 'Invalid phone number').max(15),
});

interface BookingFormProps {
  settings: ShopSettings | null;
}

export default function BookingForm({ settings }: BookingFormProps) {
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [todayBookings, setTodayBookings] = useState<Appointment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<Appointment | null>(null);
  const [manageCode, setManageCode] = useState('');
  const [managedBooking, setManagedBooking] = useState<Appointment | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: '',
      phone: '',
    }
  });

  useEffect(() => {
    const unsubServices = subscribeToServices((s) => {
      setServices(s);
    });
    const unsubBookings = subscribeToTodayBookings((b) => {
      setTodayBookings(b);
    });
    return () => {
      unsubServices();
      unsubBookings();
    };
  }, []);

  const selectedServices = useMemo(() => 
    services.filter(s => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalDuration = selectedServices.reduce((acc, s) => acc + s.duration, 0);
  const totalPrice = selectedServices.reduce((acc, s) => acc + (typeof s.price === 'number' ? s.price : 0), 0);

  const nextAvailableTime = useMemo(() => {
    if (!settings) return null;
    
    const today = new Date();
    const [openH, openM] = settings.openingTime.split(':').map(Number);
    let startTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), openH, openM);

    // Filter out cancelled bookings
    const activeBookings = todayBookings.filter(b => b.status !== 'cancelled');

    if (activeBookings.length > 0) {
      const lastBooking = activeBookings[activeBookings.length - 1];
      const lastEndTime = parseISO(lastBooking.endTime);
      if (isAfter(lastEndTime, startTime)) {
        startTime = lastEndTime;
      }
    }

    // If current time is after the calculated start time, use current time (rounded to next 5 mins)
    const now = new Date();
    if (isAfter(now, startTime)) {
      startTime = new Date(Math.ceil(now.getTime() / (5 * 60 * 1000)) * (5 * 60 * 1000));
    }

    return startTime;
  }, [settings, todayBookings]);

  const toggleService = (id: string) => {
    setSelectedServiceIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const onSubmit = async (data: any) => {
    if (selectedServiceIds.length === 0) {
      toast.error('Please select at least one service');
      return;
    }
    if (!nextAvailableTime) return;
    if (!settings?.shopOpen || settings?.pauseBookings || settings?.emergencyLeave) {
      toast.error('Bookings are currently closed');
      return;
    }

    setIsSubmitting(true);
    try {
      const endTime = addMinutes(nextAvailableTime, totalDuration);
      const dateStr = format(new Date(), 'yyyyMMdd');
      const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
      const bookingId = `WS-${dateStr}-${randomPart}`;
      
      const appointment: Omit<Appointment, 'id'> = {
        ...data,
        bookingId,
        serviceIds: selectedServiceIds,
        serviceNames: selectedServices.map(s => s.name),
        totalPrice,
        totalDuration,
        startTime: nextAvailableTime.toISOString(),
        endTime: endTime.toISOString(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        date: format(new Date(), 'yyyy-MM-dd'),
        qrCodeData: bookingId,
        isArrived: false,
      };

      const docRef = await createAppointment(appointment);
      setBookingSuccess({ id: docRef.id, ...appointment });
      toast.success('Appointment booked successfully!');
      reset();
      setSelectedServiceIds([]);
    } catch (error) {
      toast.error('Failed to book appointment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearchBooking = async () => {
    if (!manageCode) return;
    setIsSearching(true);
    try {
      const booking = await findAppointmentByCode(manageCode);
      if (booking) {
        setManagedBooking(booking);
      } else {
        toast.error('Booking not found');
      }
    } catch (error) {
      toast.error('Error searching for booking');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!managedBooking) return;
    setIsCancelling(true);
    try {
      await cancelAppointmentByCustomer(managedBooking.id, managedBooking.phone);
      toast.success('Booking cancelled successfully');
      setManagedBooking(null);
      setManageCode('');
    } catch (error) {
      toast.error('Failed to cancel booking');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!bookingSuccess) return;
    const element = document.getElementById('token-card');
    if (!element) return;

    try {
      const canvas = await html2canvas(element, {
        backgroundColor: '#ffffff',
        scale: 2,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 150] // Receipt size
      });
      
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`WhiteSalon-Token-${bookingSuccess.bookingId}.pdf`);
      toast.success('PDF Token downloaded');
    } catch (error) {
      toast.error('Failed to generate PDF');
    }
  };

  if (bookingSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="space-y-6"
        >
          <div id="token-card" className="bg-white p-8 text-center space-y-6 border border-gray-100 rounded-3xl shadow-xl">
            <div className="flex flex-col items-center space-y-2 pb-6 border-b border-gray-100">
              <div className="w-12 h-12 bg-heading-dark rounded-xl flex items-center justify-center shadow-lg mb-2">
                <Scissors className="text-white w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-heading-dark tracking-tighter uppercase">White Salon</h1>
              <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">Premium Grooming Experience</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Booking ID</p>
              <h2 className="text-xl font-black text-heading-dark">{bookingSuccess.bookingId}</h2>
            </div>
            
            <div className="grid grid-cols-1 gap-4 py-6 border-y border-gray-100 border-dashed">
              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 font-bold uppercase">Customer Name</p>
                <p className="text-xl font-black text-heading-dark">{bookingSuccess.name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] text-gray-400 font-bold uppercase">Appointment Time</p>
                <p className="text-xl font-black text-heading-dark">
                  {format(parseISO(bookingSuccess.startTime), 'hh:mm a')}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-left">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 font-bold uppercase">Customer</span>
                <span className="text-sm font-bold text-heading-dark">{bookingSuccess.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 font-bold uppercase">Total Time</span>
                <span className="text-sm font-bold text-heading-dark">{bookingSuccess.totalDuration} mins</span>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] text-gray-400 font-bold uppercase">Services</p>
                <div className="flex flex-wrap gap-1">
                  {bookingSuccess.serviceNames.map((name, i) => (
                    <span key={i} className="text-[10px] font-bold bg-gray-50 text-heading-dark px-2 py-1 rounded-md border border-gray-100">{name}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center space-y-3 pt-6 border-t border-gray-100">
              <div className="p-2 bg-white border border-gray-100 rounded-xl">
                <QRCodeSVG value={bookingSuccess.qrCodeData} size={100} />
              </div>
              <p className="text-[10px] text-gray-400 font-bold max-w-[200px]">
                Scan this at the salon counter to confirm your arrival.
              </p>
            </div>

            <div className="pt-4">
              <p className="text-[10px] text-heading-dark font-black tracking-tighter">THANK YOU FOR CHOOSING WHITE SALON</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={handleDownloadPDF} className="flex-1 h-14 bg-heading-dark text-white font-bold text-lg rounded-[10px] shadow-xl hover:scale-[1.03] transition-all duration-200">
              <Download className="w-5 h-5 mr-2" /> Download PDF Token
            </Button>
            <Button onClick={() => setBookingSuccess(null)} variant="outline" className="flex-1 h-14 border-gray-200 text-heading-dark font-bold text-lg rounded-[10px] hover:bg-gray-50 transition-all duration-200">
              Book Another
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
      {/* Left: Form */}
      <div className="lg:col-span-2 space-y-8">
        <div className="space-y-4">
          <h2 className="text-4xl font-bold">Book Your <span className="gradient-text">Experience</span></h2>
          <p className="text-text-secondary font-medium">Fill in the details below to secure your spot in the queue.</p>
        </div>

        {settings?.emergencyLeave && (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 space-y-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6" />
              <h4 className="text-lg font-bold">Emergency Leave Active</h4>
            </div>
            <p className="text-sm font-medium">
              The salon is currently closed due to an emergency. All existing bookings for today have been cancelled. 
              Please check back tomorrow or contact us for rescheduling.
            </p>
          </div>
        )}

        {settings && (!settings.shopOpen || settings.pauseBookings) && !settings.emergencyLeave && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">Bookings are currently closed. Please check back later.</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white font-bold text-sm">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <Input 
                  id="name" 
                  {...register('name')} 
                  className="pl-10 h-12 bg-white border-black focus:border-accent-glow focus:ring-accent-glow/20 transition-all duration-200 font-bold text-black placeholder:text-gray-400" 
                  placeholder="John Doe"
                />
              </div>
              {errors.name && <p className="text-xs text-red-400 font-bold">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-white font-bold text-sm">Phone Number</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
                <Input 
                  id="phone" 
                  {...register('phone')} 
                  className="pl-10 h-12 bg-white border-black focus:border-accent-glow focus:ring-accent-glow/20 transition-all duration-200 font-bold text-black placeholder:text-gray-400" 
                  placeholder="98765 43210"
                />
              </div>
              {errors.phone && <p className="text-xs text-red-400 font-bold">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="space-y-8">
            {['Hair', 'Beard', 'Face'].map(category => (
              <div key={category} className="space-y-4">
                <Label className="text-black font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-glow" />
                  {category} Services
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {services.filter(s => s.category === category).map(service => (
                    <div 
                      key={service.id}
                      onClick={() => toggleService(service.id)}
                      className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer flex justify-between items-center ${
                        selectedServiceIds.includes(service.id) 
                          ? 'bg-accent-glow/20 border-accent-glow shadow-[0_0_15px_rgba(110,198,255,0.2)]' 
                          : 'bg-white border-black hover:bg-white/90'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-sm text-black">{service.name}</p>
                        <p className="text-[10px] text-black font-bold malayalam-text">{service.malayalam}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-heading-dark">₹{service.price}</p>
                        <p className="text-[10px] text-gray-600 font-bold">{service.duration}m</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <Button 
            type="submit" 
            disabled={isSubmitting || !settings || !settings.shopOpen || settings.pauseBookings}
            className="w-full h-14 bg-heading-dark text-white text-lg font-bold shadow-xl rounded-[10px] hover:brightness-110 transition-all duration-200"
          >
            {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <Calendar className="mr-2" />}
            Confirm Booking
          </Button>
        </form>
      </div>

      {/* Right: Summary & Queue */}
      <div className="space-y-8">
        <Card className="bg-white border-gray-100 overflow-hidden shadow-xl rounded-2xl">
          <CardHeader className="bg-gray-50 border-b border-gray-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2 text-heading-dark">
              <Clock className="w-5 h-5 text-heading-dark" />
              Booking Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-bold">Next Available Slot</span>
                <span className="font-black text-heading-dark">
                  {nextAvailableTime ? format(nextAvailableTime, 'hh:mm a') : '--:--'}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-bold">Estimated Duration</span>
                <span className="font-black text-heading-dark">{totalDuration} mins</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500 font-bold">Estimated End Time</span>
                <span className="font-black text-heading-dark">
                  {nextAvailableTime ? format(addMinutes(nextAvailableTime, totalDuration), 'hh:mm a') : '--:--'}
                </span>
              </div>
              <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                <span className="text-lg font-bold text-heading-dark">Total Price</span>
                <span className="text-2xl font-black text-heading-dark">₹{totalPrice}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-gray-100 overflow-hidden shadow-xl rounded-2xl">
          <CardHeader className="bg-gray-50 border-b border-gray-100">
            <CardTitle className="text-lg font-bold flex items-center gap-2 text-heading-dark">
              <Search className="w-5 h-5 text-heading-dark" />
              Manage Booking
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <p className="text-xs text-gray-500 font-medium">Enter your Phone Number to manage your appointment for today.</p>
            <div className="space-y-4">
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input 
                  value={manageCode}
                  onChange={(e) => setManageCode(e.target.value)}
                  placeholder="98765 43210"
                  className="pl-10 h-12 bg-gray-50 border-gray-200 font-bold text-heading-dark"
                />
              </div>
              <Button 
                onClick={handleSearchBooking}
                disabled={isSearching || !manageCode}
                className="w-full h-12 bg-heading-dark text-white font-bold rounded-xl hover:scale-[1.03] transition-all duration-200"
              >
                {isSearching ? <Loader2 className="animate-spin w-4 h-4" /> : 'Find My Booking'}
              </Button>
            </div>

            <AnimatePresence>
              {managedBooking && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="pt-4 border-t border-gray-100 space-y-4"
                >
                  <div className="p-4 bg-gray-50 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 font-bold uppercase">Status</span>
                      <Badge className={`${
                        managedBooking.status === 'pending' ? 'bg-yellow-500' : 
                        managedBooking.status === 'cancelled' ? 'bg-red-500' : 'bg-green-500'
                      } text-white font-bold`}>
                        {managedBooking.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 font-bold uppercase">Time</span>
                      <span className="text-xs font-bold text-heading-dark">{format(parseISO(managedBooking.startTime), 'hh:mm a')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 font-bold uppercase">Booking ID</span>
                      <span className="text-xs font-bold text-heading-dark">{managedBooking.bookingId}</span>
                    </div>
                  </div>

                  {managedBooking.status !== 'cancelled' && (
                    <div className="flex flex-col items-center justify-center space-y-3 p-6 bg-white border border-gray-100 rounded-xl shadow-inner">
                      <div className="p-2 bg-white border border-gray-100 rounded-lg">
                        <QRCodeSVG value={managedBooking.qrCodeData} size={140} />
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold text-center">
                        Scan this at the counter to confirm your arrival
                      </p>
                    </div>
                  )}
                  
                  {managedBooking.status === 'pending' && (
                    <Button 
                      onClick={handleCancelBooking}
                      disabled={isCancelling}
                      variant="destructive"
                      className="w-full h-12 font-bold rounded-xl hover:scale-[1.03] transition-all duration-200"
                    >
                      {isCancelling ? <Loader2 className="animate-spin w-4 h-4" /> : <XCircle className="w-4 h-4 mr-2" />}
                      Cancel Appointment
                    </Button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
