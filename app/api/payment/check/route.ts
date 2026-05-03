import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { checkPayment } from "@/lib/qris";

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const transactionId = searchParams.get("transactionId");
    const orderId = searchParams.get("orderId");

    if (!transactionId && !orderId) {
      return NextResponse.json(
        { success: false, message: "Transaction ID or Order ID required" },
        { status: 400 }
      );
    }

    let txnId = transactionId;

    // If only orderId provided, get transactionId from database
    if (!txnId && orderId) {
      const transactionsRef = db.collection("transactions");
      const snapshot = await transactionsRef
        .where("orderId", "==", orderId)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const transaction = snapshot.docs[0].data();
        txnId = transaction.transactionId;
      }
    }

    // Check payment status from QRIS.pw API
    if (txnId) {
      const paymentStatus = await checkPayment(txnId);
      
      if (paymentStatus.success && paymentStatus.data) {
        // Update transaction status in Firestore if paid
        if (paymentStatus.data.status === "paid") {
          try {
            const transactionsRef = db.collection("transactions");
            const snapshot = await transactionsRef
              .where("transactionId", "==", txnId)
              .limit(1)
              .get();

            if (!snapshot.empty) {
              const doc = snapshot.docs[0];
              const currentStatus = doc.data().status;

              if (currentStatus !== "paid") {
                // Update transaction
                await doc.ref.update({
                  status: "paid",
                  paidAt: new Date(),
                });

                // Add photos to user's purchased photos
                const transaction = doc.data();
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
            }
          } catch (dbError) {
            console.error("Error updating Firestore:", dbError);
          }
        }

        return NextResponse.json({
          success: true,
          status: paymentStatus.data.status,
          paidAt: paymentStatus.data.paid_at,
        });
      }
    }

    // Fallback: check local database status
    if (orderId) {
      const transactionsRef = db.collection("transactions");
      const snapshot = await transactionsRef
        .where("orderId", "==", orderId)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const transaction = snapshot.docs[0].data();
        return NextResponse.json({
          success: true,
          status: transaction.status,
          paidAt: transaction.paidAt?.toDate?.() || transaction.paidAt,
        });
      }
    }

    return NextResponse.json({
      success: true,
      status: "pending",
    });
  } catch (error) {
    console.error("Error checking payment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to check payment" },
      { status: 500 }
    );
  }
}
