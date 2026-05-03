import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const db = getAdminFirestore();
    const docRef = db.collection("photos").doc(id);
    const doc = await docRef.get();

    if (!doc.exists) {
      // Check if it's a demo photo
      const demoPhotos: Record<string, object> = {
        "demo-1": {
          id: "demo-1",
          driveFileId: "demo",
          title: "Urban Shadows",
          description: "Pedestrians walking through the city streets at dusk. This stunning photograph captures the essence of urban life, with silhouettes of people moving against the backdrop of a setting sun. The interplay of light and shadow creates a moody, atmospheric scene.",
          thumbnailUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
        "demo-2": {
          id: "demo-2",
          driveFileId: "demo",
          title: "Rainy Day",
          description: "Umbrellas and reflections on wet pavement. A quintessential street photography moment, capturing the beauty of rain-slicked streets and the colorful dance of umbrellas as city dwellers navigate through the downpour.",
          thumbnailUrl: "https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
        "demo-3": {
          id: "demo-3",
          driveFileId: "demo",
          title: "Night Market",
          description: "Vibrant street food vendors under neon lights. The energy of night markets comes alive in this photograph, showcasing the bustling activity, aromatic food stalls, and the warm glow of lights that define urban night culture.",
          thumbnailUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
        "demo-4": {
          id: "demo-4",
          driveFileId: "demo",
          title: "Morning Rush",
          description: "Commuters hurrying through subway station. The daily ritual of urban life captured in motion, showing the determined faces and quick steps of people racing against time in their morning commute.",
          thumbnailUrl: "https://images.unsplash.com/photo-1517732306149-e8f829eb588a?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
        "demo-5": {
          id: "demo-5",
          driveFileId: "demo",
          title: "Alley Secrets",
          description: "Hidden gems in narrow backstreet passages. This photograph reveals the character of urban backstreets, where graffiti, old architecture, and unexpected beauty converge to tell stories of the city's hidden life.",
          thumbnailUrl: "https://images.unsplash.com/photo-1516214104703-d870798883c5?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
        "demo-6": {
          id: "demo-6",
          driveFileId: "demo",
          title: "Street Performer",
          description: "A musician sharing art with passersby. The soul of street culture captured in a moment, showing the connection between artist and audience in the open theater of city streets.",
          thumbnailUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
          originalUrl: "",
          isActive: true,
          createdAt: { seconds: Date.now() / 1000 },
        },
      };

      if (demoPhotos[id]) {
        return NextResponse.json({ photo: demoPhotos[id] });
      }

      return NextResponse.json({ error: "Photo not found" }, { status: 404 });
    }

    return NextResponse.json({
      photo: { id: doc.id, ...doc.data() },
    });
  } catch (error) {
    console.error("Error fetching photo:", error);
    return NextResponse.json(
      { error: "Failed to fetch photo" },
      { status: 500 }
    );
  }
}
