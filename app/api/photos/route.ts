import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function GET() {
  try {
    const db = getAdminFirestore();
    const photosRef = db.collection("photos");
    
    let photos: Array<{ id: string; [key: string]: unknown }> = [];
    
    try {
      // Try with composite index first
      const snapshot = await photosRef
        .where("isActive", "==", true)
        .orderBy("createdAt", "desc")
        .get();

      photos = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (indexError: unknown) {
      // Fallback: If index is not ready, fetch all and filter/sort in memory
      const errorMessage = indexError instanceof Error ? indexError.message : '';
      if (errorMessage.includes('index') || errorMessage.includes('FAILED_PRECONDITION')) {
        console.log("Index not ready, using fallback query...");
        const snapshot = await photosRef.where("isActive", "==", true).get();
        
        photos = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .sort((a, b) => {
            const aTime = (a.createdAt as { seconds?: number })?.seconds || 0;
            const bTime = (b.createdAt as { seconds?: number })?.seconds || 0;
            return bTime - aTime;
          });
      } else {
        throw indexError;
      }
    }

    return NextResponse.json({ photos });
  } catch (error) {
    console.error("Error fetching photos:", error);
    
    // Return demo photos if Firebase is not configured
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
      {
        id: "demo-3",
        driveFileId: "demo",
        title: "Night Market",
        description: "Vibrant street food vendors under neon lights",
        thumbnailUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
      {
        id: "demo-4",
        driveFileId: "demo",
        title: "Morning Rush",
        description: "Commuters hurrying through subway station",
        thumbnailUrl: "https://images.unsplash.com/photo-1517732306149-e8f829eb588a?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
      {
        id: "demo-5",
        driveFileId: "demo",
        title: "Alley Secrets",
        description: "Hidden gems in narrow backstreet passages",
        thumbnailUrl: "https://images.unsplash.com/photo-1516214104703-d870798883c5?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
      {
        id: "demo-6",
        driveFileId: "demo",
        title: "Street Performer",
        description: "A musician sharing art with passersby",
        thumbnailUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
        originalUrl: "",
        isActive: true,
        createdAt: { seconds: Date.now() / 1000 },
      },
    ];

    return NextResponse.json({ photos: demoPhotos });
  }
}
