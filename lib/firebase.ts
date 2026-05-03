import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  orderBy,
  limit,
  serverTimestamp,
  arrayUnion,
  type Timestamp,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if Firebase is configured
const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && 
  firebaseConfig.authDomain && 
  firebaseConfig.projectId
);

// Initialize Firebase only if configured
let app: ReturnType<typeof initializeApp> | null = null;
let auth: ReturnType<typeof getAuth> | null = null;
let db: ReturnType<typeof getFirestore> | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export { isFirebaseConfigured };

// Types
export interface UserData {
  id: string;
  email: string;
  displayName: string;
  purchasedPhotos: string[];
  createdAt: Timestamp;
  isAdmin?: boolean;
}

export interface Photo {
  id: string;
  driveFileId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  originalUrl: string;
  createdAt: Timestamp;
  isActive: boolean;
}

export interface Bundle {
  id: string;
  name: string;
  photoCount: number;
  price: number;
  discount: number;
  isActive: boolean;
}

export interface PricingSettings {
  singlePhotoPrice: number;
  currency: string;
}

export interface Transaction {
  id: string;
  userId: string;
  transactionId: string;
  orderId: string;
  amount: number;
  type: "single" | "bundle";
  photoIds: string[];
  bundleId: string | null;
  status: "pending" | "paid" | "expired" | "failed";
  qrisUrl: string;
  createdAt: Timestamp;
  paidAt: Timestamp | null;
}

// Auth functions
export async function loginUser(email: string, password: string) {
  if (!auth) throw new Error("Firebase not configured");
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function registerUser(
  email: string,
  password: string,
  displayName: string
) {
  if (!auth || !db) throw new Error("Firebase not configured");
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
  const user = userCredential.user;

  // Create user document in Firestore
  await setDoc(doc(db, "users", user.uid), {
    id: user.uid,
    email: user.email,
    displayName,
    purchasedPhotos: [],
    createdAt: serverTimestamp(),
    isAdmin: false,
  });

  return user;
}

export async function logoutUser() {
  if (!auth) throw new Error("Firebase not configured");
  await signOut(auth);
}

export function onAuthChange(callback: (user: User | null) => void) {
  if (!auth) {
    // Return a no-op unsubscribe if Firebase is not configured
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

// User functions
export async function getUserData(userId: string): Promise<UserData | null> {
  if (!db) return null;
  try {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserData;
    }
    return null;
  } catch (error) {
    console.error("Error getting user data:", error);
    return null;
  }
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
  try {
    const userData = await getUserData(userId);
    if (!userData) return false;

    // Check if user email matches admin email
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
    return userData.email === adminEmail || userData.isAdmin === true;
  } catch (error) {
    console.error("Error checking admin status:", error);
    return false;
  }
}

export async function addPurchasedPhotos(userId: string, photoIds: string[]) {
  if (!db) throw new Error("Firebase not configured");
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    purchasedPhotos: arrayUnion(...photoIds),
  });
}

// Photo functions
export async function getPhotos(activeOnly = true): Promise<Photo[]> {
  if (!db) return [];
  try {
    const photosRef = collection(db, "photos");
    let q;

    if (activeOnly) {
      q = query(
        photosRef,
        where("isActive", "==", true),
        orderBy("createdAt", "desc")
      );
    } else {
      q = query(photosRef, orderBy("createdAt", "desc"));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Photo[];
  } catch (error) {
    console.error("Error getting photos:", error);
    return [];
  }
}

export async function getPhotoById(photoId: string): Promise<Photo | null> {
  if (!db) return null;
  const docRef = doc(db, "photos", photoId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as Photo;
  }
  return null;
}

export async function addPhoto(photoData: Omit<Photo, "id" | "createdAt">) {
  if (!db) throw new Error("Firebase not configured");
  const photosRef = collection(db, "photos");
  const docRef = await addDoc(photosRef, {
    ...photoData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updatePhoto(
  photoId: string,
  data: Partial<Omit<Photo, "id">>
) {
  if (!db) throw new Error("Firebase not configured");
  const photoRef = doc(db, "photos", photoId);
  await updateDoc(photoRef, data);
}

// Bundle functions
export async function getBundles(activeOnly = true): Promise<Bundle[]> {
  if (!db) return [];
  try {
    const bundlesRef = collection(db, "bundles");
    let q;

    if (activeOnly) {
      q = query(bundlesRef, where("isActive", "==", true));
    } else {
      q = query(bundlesRef);
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Bundle[];
  } catch (error) {
    console.error("Error getting bundles:", error);
    return [];
  }
}

export async function addBundle(bundleData: Omit<Bundle, "id">) {
  if (!db) throw new Error("Firebase not configured");
  const bundlesRef = collection(db, "bundles");
  const docRef = await addDoc(bundlesRef, bundleData);
  return docRef.id;
}

export async function updateBundle(
  bundleId: string,
  data: Partial<Omit<Bundle, "id">>
) {
  if (!db) throw new Error("Firebase not configured");
  const bundleRef = doc(db, "bundles", bundleId);
  await updateDoc(bundleRef, data);
}

// Pricing functions
export async function getPricing(): Promise<PricingSettings> {
  if (!db) return { singlePhotoPrice: 25000, currency: "IDR" };
  try {
    const docRef = doc(db, "settings", "pricing");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as PricingSettings;
    }
    // Default pricing
    return { singlePhotoPrice: 25000, currency: "IDR" };
  } catch (error) {
    console.error("Error getting pricing:", error);
    return { singlePhotoPrice: 25000, currency: "IDR" };
  }
}

export async function updatePricing(pricing: PricingSettings) {
  if (!db) throw new Error("Firebase not configured");
  const pricingRef = doc(db, "settings", "pricing");
  await setDoc(pricingRef, pricing);
}

// Transaction functions
export async function createTransaction(
  transactionData: Omit<Transaction, "id" | "createdAt" | "paidAt">
) {
  if (!db) throw new Error("Firebase not configured");
  const transactionsRef = collection(db, "transactions");
  const docRef = await addDoc(transactionsRef, {
    ...transactionData,
    createdAt: serverTimestamp(),
    paidAt: null,
  });
  return docRef.id;
}

export async function getTransactionByOrderId(
  orderId: string
): Promise<Transaction | null> {
  if (!db) return null;
  const transactionsRef = collection(db, "transactions");
  const q = query(transactionsRef, where("orderId", "==", orderId), limit(1));
  const querySnapshot = await getDocs(q);
  if (querySnapshot.empty) return null;
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as Transaction;
}

export async function updateTransactionStatus(
  transactionId: string,
  status: Transaction["status"]
) {
  if (!db) throw new Error("Firebase not configured");
  const transactionRef = doc(db, "transactions", transactionId);
  const updateData: Record<string, unknown> = { status };
  if (status === "paid") {
    updateData.paidAt = serverTimestamp();
  }
  await updateDoc(transactionRef, updateData);
}

export async function getUserTransactions(
  userId: string
): Promise<Transaction[]> {
  if (!db) return [];
  const transactionsRef = collection(db, "transactions");
  const q = query(
    transactionsRef,
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Transaction[];
}

export async function getAllTransactions(): Promise<Transaction[]> {
  if (!db) return [];
  const transactionsRef = collection(db, "transactions");
  const q = query(transactionsRef, orderBy("createdAt", "desc"));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Transaction[];
}

export { auth, db };
