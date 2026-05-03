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

export async function POST(request: Request) {
  try {
    const body = await request.text();
    
    // Parse the webhook payload
    const data = JSON.parse(body);
    
    // Log the webhook for debugging
    console.log("QRIS Webhook received:", data);
    const { order_id, status, transaction_id } = data;

    if (!order_id || !status) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    // Find and update transaction
    const transactionsRef = db.collection("transactions");
    const snapshot = await transactionsRef
      .where("orderId", "==", order_id)
      .limit(1)
      .get();

    if (snapshot.empty) {
      console.error("Transaction not found:", order_id);
      return NextResponse.json(
        { success: false, message: "Transaction not found" },
        { status: 404 }
      );
    }

    const doc = snapshot.docs[0];
    const transaction = doc.data();

    // Update transaction status
    const updateData: Record<string, unknown> = {
      status,
      transactionId: transaction_id || transaction.transactionId,
    };

    if (status === "paid") {
      updateData.paidAt = new Date();

      // Add photos to user's purchased photos
      if (transaction.userId && transaction.photoIds?.length > 0) {
        const userRef = db.collection("users").doc(transaction.userId);
        const userDoc = await userRef.get();

        if (userDoc.exists) {
          const userData = userDoc.data();
          const existingPhotos = userData?.purchasedPhotos || [];
          const newPhotos = [
            ...new Set([...existingPhotos, ...transaction.photoIds]),
          ];
          await userRef.update({ purchasedPhotos: newPhotos });
        }
      }
    }

    await doc.ref.update(updateData);

    console.log("Webhook processed successfully:", order_id, status);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
