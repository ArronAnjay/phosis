import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const db = getAdminFirestore();
    const docRef = db.collection("settings").doc("pricing");
    const doc = await docRef.get();

    if (doc.exists) {
      return NextResponse.json(doc.data());
    }

    // Default pricing
    return NextResponse.json({
      singlePhotoPrice: 25000,
      currency: "IDR",
    });
  } catch (error) {
    console.error("Error fetching pricing:", error);

    // Return default pricing if Firebase is not configured
    return NextResponse.json({
      singlePhotoPrice: 25000,
      currency: "IDR",
    });
  }
}
