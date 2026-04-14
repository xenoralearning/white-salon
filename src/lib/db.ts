import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, deleteDoc, getDocs, setDoc, getDoc, orderBy, writeBatch } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Appointment, Service, ShopSettings, DEFAULT_SERVICES } from '../types';
import { format } from 'date-fns';

const APPOINTMENTS_COL = 'appointments';
const SERVICES_COL = 'services';
const SETTINGS_COL = 'settings';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const subscribeToTodayBookings = (callback: (appointments: Appointment[]) => void) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const q = query(
    collection(db, APPOINTMENTS_COL),
    where('date', '==', today)
  );

  return onSnapshot(q, (snapshot) => {
    const appointments = snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as Appointment))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    callback(appointments);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, APPOINTMENTS_COL);
  });
};

export const subscribeToServices = (callback: (services: Service[]) => void) => {
  return onSnapshot(collection(db, SERVICES_COL), (snapshot) => {
    if (snapshot.empty) {
      callback(DEFAULT_SERVICES);
      return;
    }
    const servicesMap = new Map<string, Service>();
    snapshot.docs.forEach(doc => {
      const data = doc.data() as Service;
      const id = data.id || doc.id; // Use data.id if it exists, otherwise doc.id
      servicesMap.set(id, { ...data, id });
    });
    callback(Array.from(servicesMap.values()));
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, SERVICES_COL);
  });
};

export const subscribeToSettings = (callback: (settings: ShopSettings) => void) => {
  return onSnapshot(doc(db, SETTINGS_COL, 'shop'), (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as ShopSettings);
    } else {
      // Provide default settings if document doesn't exist yet
      callback({
        shopOpen: true,
        openingTime: '08:00',
        closingTime: '22:00',
        pauseBookings: false,
        emergencyLeave: false,
        aboutTitle: 'About the Barber',
        aboutDescription: 'Passionate professional delivering precision grooming and style. Dedicated to quality and customer satisfaction.',
        aboutImage: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=800'
      });
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, `${SETTINGS_COL}/shop`);
  });
};

export const createAppointment = async (appointment: Omit<Appointment, 'id'>) => {
  try {
    return await addDoc(collection(db, APPOINTMENTS_COL), appointment);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, APPOINTMENTS_COL);
  }
};

export const findAppointmentByCode = async (phone: string) => {
  try {
    const today = format(new Date(), 'yyyy-MM-dd');
    const q = query(
      collection(db, APPOINTMENTS_COL), 
      where('phone', '==', phone),
      where('date', '==', today)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Appointment;

    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, APPOINTMENTS_COL);
  }
};

export const cancelAppointmentByCustomer = async (id: string, phone: string) => {
  try {
    const docRef = doc(db, APPOINTMENTS_COL, id);
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) throw new Error('Appointment not found');
    
    const data = snapshot.data() as Appointment;
    if (data.phone !== phone) throw new Error('Invalid phone number');
    
    // Delete instead of updating status
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${APPOINTMENTS_COL}/${id}`);
  }
};

export const updateAppointmentStatus = async (id: string, status: Appointment['status']) => {
  const isDeletion = status === 'cancelled';
  try {
    const docRef = doc(db, APPOINTMENTS_COL, id);
    if (isDeletion) {
      await deleteDoc(docRef);
    } else {
      await updateDoc(docRef, { status });
    }
  } catch (error) {
    handleFirestoreError(error, isDeletion ? OperationType.DELETE : OperationType.UPDATE, `${APPOINTMENTS_COL}/${id}`);
  }
};

export const markArrived = async (id: string, arrived: boolean) => {
  try {
    const docRef = doc(db, APPOINTMENTS_COL, id);
    await updateDoc(docRef, { isArrived: arrived });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${APPOINTMENTS_COL}/${id}`);
  }
};

export const updateSettings = async (settings: Partial<ShopSettings>) => {
  try {
    const docRef = doc(db, SETTINGS_COL, 'shop');
    await setDoc(docRef, settings, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SETTINGS_COL}/shop`);
  }
};

export const triggerEmergencyLeave = async (activeBookings: Appointment[]) => {
  try {
    const batch = writeBatch(db);
    
    // Update settings
    const settingsRef = doc(db, SETTINGS_COL, 'shop');
    batch.update(settingsRef, { emergencyLeave: true, shopOpen: false });

    // Delete all pending/in-progress bookings for today
    activeBookings.forEach(apt => {
      if (apt.status === 'pending' || apt.status === 'in-progress') {
        const aptRef = doc(db, APPOINTMENTS_COL, apt.id);
        batch.delete(aptRef);
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'emergency-leave');
  }
};

export const clearAllDatabaseData = async () => {
  try {
    // 1. Delete all appointments
    const appointmentsSnapshot = await getDocs(collection(db, APPOINTMENTS_COL));
    const aptPromises = appointmentsSnapshot.docs.map(d => deleteDoc(d.ref));
    
    // 2. Delete all services
    const servicesSnapshot = await getDocs(collection(db, SERVICES_COL));
    const svcPromises = servicesSnapshot.docs.map(d => deleteDoc(d.ref));

    // 3. Reset settings to default
    const settingsRef = doc(db, SETTINGS_COL, 'shop');
    const settingsPromise = setDoc(settingsRef, {
      shopOpen: true,
      openingTime: '08:00',
      closingTime: '22:00',
      pauseBookings: false,
      emergencyLeave: false,
      aboutTitle: 'About the Barber',
      aboutDescription: 'Passionate professional delivering precision grooming and style. Dedicated to quality and customer satisfaction.',
      aboutImage: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=800'
    });

    await Promise.all([...aptPromises, ...svcPromises, settingsPromise]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'all-data');
  }
};

export const addService = async (service: Omit<Service, 'id'>) => {
  try {
    return await addDoc(collection(db, SERVICES_COL), service);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, SERVICES_COL);
  }
};

export const updateService = async (id: string, service: Partial<Service>) => {
  try {
    const docRef = doc(db, SERVICES_COL, id);
    await updateDoc(docRef, service);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SERVICES_COL}/${id}`);
  }
};

export const deleteService = async (id: string) => {
  try {
    await deleteDoc(doc(db, SERVICES_COL, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${SERVICES_COL}/${id}`);
  }
};

export const initializeServices = async (services: Service[]) => {
  try {
    // Only admin can initialize services
    if (!auth.currentUser || auth.currentUser.email !== "whitesalontirur@gmail.com") {
      return;
    }
    const snapshot = await getDocs(collection(db, SERVICES_COL));
    const existingIds = new Set(snapshot.docs.map(doc => {
      const data = doc.data() as Service;
      return data.id || doc.id;
    }));

    // Add missing default services
    const missingServices = services.filter(s => !existingIds.has(s.id));
    if (missingServices.length > 0) {
      const promises = missingServices.map(s => setDoc(doc(db, SERVICES_COL, s.id), s));
      await Promise.all(promises);
    }

    // Ensure all existing services have a valid category (for backward compatibility)
    const updatePromises = snapshot.docs.map(async (docSnap) => {
      const data = docSnap.data() as Service;
      if (!data.category || !['Hair', 'Beard', 'Face'].includes(data.category)) {
        // Default to 'Hair' if category is missing or invalid
        await updateDoc(doc(db, SERVICES_COL, docSnap.id), { category: 'Hair' });
      }
    });
    await Promise.all(updatePromises);
  } catch (error) {
    console.warn("Service initialization skipped or failed:", error);
  }
};

export const initializeSettings = async () => {
  try {
    // Only admin can initialize settings
    if (!auth.currentUser || auth.currentUser.email !== "whitesalontirur@gmail.com") {
      return;
    }
    const docRef = doc(db, SETTINGS_COL, 'shop');
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      await setDoc(docRef, {
        shopOpen: true,
        openingTime: '08:00',
        closingTime: '22:00',
        pauseBookings: false,
        emergencyLeave: false,
        aboutTitle: 'About the Barber',
        aboutDescription: 'Passionate professional delivering precision grooming and style. Dedicated to quality and customer satisfaction.',
        aboutImage: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&q=80&w=800'
      });
    }
  } catch (error) {
    console.warn("Settings initialization skipped or failed:", error);
  }
};
