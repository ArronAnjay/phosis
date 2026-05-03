import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createPayment, generateOrderId } from "@/lib/qris";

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
    const body = await request.json();
    const {
      amount,
      type,
      photoIds,
      bundleId,
      customerName,
      customerEmail,
      userId,
    } = body;

    if (!amount || !customerName || !customerEmail) {
      return NextResponse.json(
        { success: false, message: "Missing required fields" },
        { status: 400 }
      );
    }

    const orderId = generateOrderId();

    // Create payment via QRIS.pw
    // Note: customerPhone should be actual phone number, customerEmail is separate
    const paymentResponse = await createPayment({
      amount,
      orderId,
      customerName,
      customerPhone: body.customerPhone || "", // Use actual phone if provided
      customerEmail: customerEmail, // Pass email as separate field
    });

    if (!paymentResponse.success || !paymentResponse.data) {
      return NextResponse.json(
        { 
          success: false, 
          message: paymentResponse.message || "Failed to create QRIS payment" 
        },
        { status: 400 }
      );
    }

    // Save transaction to Firestore
    await db.collection("transactions").add({
      userId: userId || "anonymous",
      transactionId: paymentResponse.data.transaction_id,
      orderId,
      amount,
      type,
      photoIds: photoIds || [],
      bundleId: bundleId || null,
      status: "pending",
      qrisUrl: paymentResponse.data.qris_url,
      createdAt: new Date(),
      paidAt: null,
    });

    return NextResponse.json({
      success: true,
      orderId,
      transactionId: paymentResponse.data.transaction_id,
      amount: paymentResponse.data.amount,
      qrisUrl: paymentResponse.data.qris_url,
      expiredAt: paymentResponse.data.expires_at,
    });
  } catch (error) {
    console.error("Error creating payment:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create payment" },
      { status: 500 }
    );
  }
}
