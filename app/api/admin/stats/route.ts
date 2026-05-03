import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize Firebase Admin
if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      privateKey: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = getFirestore();

export async function GET() {
  try {
    // Get total photos
    const photosSnapshot = await db.collection("photos").get();
    const totalPhotos = photosSnapshot.size;

    // Get total bundles
    const bundlesSnapshot = await db.collection("bundles").get();
    const totalBundles = bundlesSnapshot.size;

    // Get transactions
    const transactionsSnapshot = await db
      .collection("transactions")
      .orderBy("createdAt", "desc")
      .get();

    const transactions = transactionsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // Calculate total revenue from paid transactions
    const paidTransactions = transactions.filter(
      (tx: { status?: string }) => tx.status === "paid"
    );
    const totalRevenue = paidTransactions.reduce(
      (sum: number, tx: { amount?: number }) => sum + (tx.amount || 0),
      0
    );

    // Get recent transactions (last 5)
    const recentTransactions = transactions.slice(0, 5);

    return NextResponse.json({
      totalPhotos,
      totalBundles,
      totalTransactions: transactions.length,
      totalRevenue,
      recentTransactions,
    });
  } catch (error) {
    console.error("Error fetching admin stats:", error);

    // Return demo data if Firebase is not configured
    return NextResponse.json({
      totalPhotos: 6,
      totalBundles: 3,
      totalTransactions: 0,
      totalRevenue: 0,
      recentTransactions: [],
    });
  }
}
