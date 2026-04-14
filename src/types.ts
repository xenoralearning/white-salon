export interface Service {
  id: string;
  name: string;
  malayalam: string;
  price: number | string;
  duration: number;
  category: 'Hair' | 'Beard' | 'Face';
  image?: string;
}

export interface Appointment {
  id: string;
  bookingId: string;
  name: string;
  phone: string;
  serviceIds: string[];
  serviceNames: string[];
  totalPrice: number;
  totalDuration: number;
  startTime: string;
  endTime: string;
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  createdAt: string;
  date: string;
  qrCodeData: string;
  isArrived: boolean;
}

export interface ShopSettings {
  shopOpen: boolean;
  openingTime: string;
  closingTime: string;
  pauseBookings: boolean;
  emergencyLeave: boolean;
  aboutTitle: string;
  aboutDescription: string;
  aboutImage: string;
}

export const DEFAULT_SERVICES: Service[] = [
  // Hair
  { id: 'h1', name: 'Cutting', malayalam: 'കട്ടിംഗ്', price: 120, duration: 15, category: 'Hair', image: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=800' },
  { id: 'h2', name: 'Oil Head Massage', malayalam: 'ഓയിൽ ഹെഡ് മസാജ്', price: 200, duration: 15, category: 'Hair', image: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&q=80&w=800' },
  { id: 'h3', name: 'Henna Treatment', malayalam: 'ഹെന ട്രീറ്റ്മെന്റ്', price: 300, duration: 15, category: 'Hair', image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&q=80&w=800' },
  { id: 'h4', name: 'Straightening', malayalam: 'സ്ട്രെയിറ്റനിംഗ്', price: 800, duration: 60, category: 'Hair', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800' },
  { id: 'h5', name: 'Hair Dye', malayalam: 'ഹെയർ ഡൈ', price: 300, duration: 15, category: 'Hair', image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=800' },
  { id: 'h6', name: 'Hair Colouring', malayalam: 'ഹെയർ കളറിംഗ്', price: 300, duration: 20, category: 'Hair', image: 'https://images.unsplash.com/photo-1634449507606-5704d7007ba4?auto=format&fit=crop&q=80&w=800' },
  { id: 'h7', name: 'Hair Spa', malayalam: 'ഹെയർ സ്പാ', price: 1000, duration: 40, category: 'Hair', image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&q=80&w=800' },
  
  // Beard
  { id: 'b1', name: 'Shaving', malayalam: 'ഷേവിംഗ്', price: 100, duration: 10, category: 'Beard', image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=800' },
  { id: 'b2', name: 'Beard Dressing', malayalam: 'താടി ഡ്രസ്സിംഗ്', price: 110, duration: 10, category: 'Beard', image: 'https://images.unsplash.com/photo-1621605815841-2dddb39742a3?auto=format&fit=crop&q=80&w=800' },
  { id: 'b3', name: 'Threading', malayalam: 'ത്രെഡിംഗ്', price: 80, duration: 10, category: 'Beard', image: 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&q=80&w=800' },
  { id: 'b4', name: 'Waxing', malayalam: 'വാക്സിംഗ്', price: 300, duration: 10, category: 'Beard', image: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&q=80&w=800' },
  
  // Face
  { id: 'f1', name: 'Bleaching', malayalam: 'ബ്ലീച്ചിംഗ്', price: 400, duration: 15, category: 'Face', image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&q=80&w=800' },
  { id: 'f2', name: 'Facial', malayalam: 'ഫേഷ്യൽ', price: 800, duration: 45, category: 'Face', image: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&q=80&w=800' },
  { id: 'f3', name: 'Mask', malayalam: 'മാസ്ക്', price: 200, duration: 15, category: 'Face', image: 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&q=80&w=800' },
  { id: 'f4', name: 'Scrubbing', malayalam: 'സ്ക്രബ്ബിംഗ്', price: 300, duration: 15, category: 'Face', image: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&q=80&w=800' },
  { id: 'f5', name: 'Face Massage', malayalam: 'ഫേസ് മസാജ്', price: 200, duration: 10, category: 'Face', image: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&q=80&w=800' },
  { id: 'f6', name: 'Clean Up', malayalam: 'ക്ലീൻ അപ്പ്', price: 300, duration: 15, category: 'Face', image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&q=80&w=800' },
];
