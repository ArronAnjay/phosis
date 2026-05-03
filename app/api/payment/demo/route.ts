import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize Firebase Admin
if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

const db = getFirestore();

// Demo endpoint to simulate successful payment
// WARNING: Only use this in development/testing
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, transactionId } = body;

    if (!orderId && !transactionId) {
      return NextResponse.json(
        { success: false, message: "Order ID or Transaction ID required" },
        { status: 400 }
      );
    }

    // Find the transaction
    const transactionsRef = db.collection("transactions");
    let snapshot;

    if (transactionId) {
      snapshot = await transactionsRef
        .where("transactionId", "==", transactionId)
        .limit(1)
        .get();
    } else {
      snapshot = await transactionsRef
        .where("orderId", "==", orderId)
        .limit(1)
        .get();
    }

    if (snapshot.empty) {
      return NextResponse.json(
        { success: false, message: "Transaction not found" },
        { status: 404 }
      );
    }

    const doc = snapshot.docs[0];
    const transaction = doc.data();

    // Update transaction to paid status
    await doc.ref.update({
      status: "paid",
      paidAt: new Date(),
      demoPayment: true, // Mark as demo payment
    });

    // Add photos to user's purchased photos
    if (transaction.userId) {
      const userRef = db.collection("users").doc(transaction.userId);
      const userDoc = await userRef.get();

      if (userDoc.exists) {
        const userData = userDoc.data();
        const existingPhotos = userData?.purchasedPhotos || [];
        
        // Handle bundle purchases
        if (transaction.type === "bundle" && transaction.bundleId) {
          // For bundles, add bundle credits instead of specific photos
          const existingCredits = userData?.bundleCredits || 0;
          const bundlePhotoCount = transaction.bundlePhotoCount || 0;
          
          await userRef.update({
            bundleCredits: existingCredits + bundlePhotoCount,
            lastBundlePurchase: {
              bundleId: transaction.bundleId,
              photoCount: bundlePhotoCount,
              purchasedAt: new Date(),
            },
          });
        } else if (transaction.photoIds?.length > 0) {
          // For single photo purchases
          const newPhotos = [
            ...new Set([...existingPhotos, ...transaction.photoIds]),
          ];
          await userRef.update({ purchasedPhotos: newPhotos });
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Demo payment successful",
      status: "paid",
      paidAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error simulating payment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to simulate payment" },
      { status: 500 }
    );
  }
}
