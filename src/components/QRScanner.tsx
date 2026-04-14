import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { motion } from 'motion/react';
import { CheckCircle2, XCircle, Camera, Loader2 } from 'lucide-react';
import { Appointment } from '../types';
import { markArrived } from '../lib/db';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface QRScannerProps {
  bookings: Appointment[];
  onClose: () => void;
}

export default function QRScanner({ bookings, onClose }: QRScannerProps) {
  const [scanning, setScanning] = useState(true);
  const [result, setResult] = useState<{ success: boolean; message: string; appointment?: Appointment } | null>(null);

  const [scannerKey, setScannerKey] = useState(0);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );

    scanner.render(onScanSuccess, onScanFailure);

    function onScanSuccess(decodedText: string) {
      handleScan(decodedText);
      scanner.clear().catch(err => console.error(err));
      setScanning(false);
    }

    function onScanFailure(error: any) {
      // console.warn(`Code scan error = ${error}`);
    }

    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [scannerKey]);

  const handleScan = async (data: string) => {
    const appointment = bookings.find(b => b.qrCodeData === data && b.status !== 'cancelled');
    
    if (appointment) {
      try {
        await markArrived(appointment.id, true);
        setResult({
          success: true,
          message: `Welcome, ${appointment.name}! Arrival marked.`,
          appointment
        });
        toast.success(`Arrived: ${appointment.name}`);
      } catch (error) {
        setResult({ success: false, message: "Failed to update arrival status." });
      }
    } else {
      setResult({ success: false, message: "Invalid QR Code or Appointment not found for today." });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card p-8 space-y-6 max-w-md mx-auto"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-2xl font-bold flex items-center gap-2">
          <Camera className="text-accent-glow" />
          QR Scanner
        </h3>
        <button onClick={onClose} className="text-text-secondary hover:text-white font-bold">Close</button>
      </div>

      {scanning ? (
        <div key={scannerKey} id="qr-reader" className="overflow-hidden rounded-2xl border border-white/10" />
      ) : (
        <div className="space-y-6 text-center py-8">
          {result?.success ? (
            <div className="space-y-4">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold text-white">{result.message}</h4>
                {result.appointment && (
                  <p className="text-text-secondary font-medium">ID: {result.appointment.bookingId}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                <XCircle className="w-12 h-12 text-red-500" />
              </div>
              <h4 className="text-xl font-bold text-white">{result?.message}</h4>
            </div>
          )}
          
          <Button 
            onClick={() => {
              setScanning(true);
              setResult(null);
              setScannerKey(prev => prev + 1);
            }}
            className="w-full h-12 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl"
          >
            Scan Next
          </Button>
        </div>
      )}
    </motion.div>
  );
}
