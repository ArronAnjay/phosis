import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const db = getAdminFirestore();
    const photosRef = db.collection("photos");
    const snapshot = await photosRef.orderBy("createdAt", "desc").get();

    const photos = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({ photos });
  } catch (error) {
    console.error("Error fetching photos:", error);

    // Return demo photos
    const demoPhotos = [
      {
        id: "demo-1",
        driveFileId: "demo",
        title: "Urban Shadows",
        description: "Pedestrians walking through the city streets at dusk",
        thumbnailUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
      {
        id: "demo-2",
        driveFileId: "demo",
        title: "Rainy Day",
        description: "Umbrellas and reflections on wet pavement",
        thumbnailUrl: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
    ];

    return NextResponse.json({ photos: demoPhotos });
  }
}
