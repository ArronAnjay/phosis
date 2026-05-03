import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const db = getAdminFirestore();
    const bundlesRef = db.collection("bundles");
    const snapshot = await bundlesRef.where("isActive", "==", true).get();

    const bundles = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({ bundles });
  } catch (error) {
    console.error("Error fetching bundles:", error);

    // Return demo bundles if Firebase is not configured
    const demoBundles = [
      {
        id: "bundle-3",
        name: "Starter Pack",
        photoCount: 3,
        price: 60000,
        discount: 20,
        isActive: true,
      },
      {
        id: "bundle-5",
        name: "Pro Pack",
        photoCount: 5,
        price: 100000,
        discount: 30,
        isActive: true,
      },
      {
        id: "bundle-10",
        name: "Ultimate Pack",
        photoCount: 10,
        price: 175000,
        discount: 40,
        isActive: true,
      },
    ];

    return NextResponse.json({ bundles: demoBundles });
  }
}
