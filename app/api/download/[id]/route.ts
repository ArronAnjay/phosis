import { NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getFileStream } from "@/lib/google-drive";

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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Get photo from Firestore
    const photoDoc = await db.collection("photos").doc(id).get();

    if (!photoDoc.exists) {
      // Check if it's a demo photo
      if (id.startsWith("demo-")) {
        // For demo photos, redirect to the Unsplash URL
        const demoUrls: Record<string, string> = {
          "demo-1": "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1920&q=90",
          "demo-2": "https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=1920&q=90",
          "demo-3": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1920&q=90",
          "demo-4": "https://images.unsplash.com/photo-1517732306149-e8f829eb588a?w=1920&q=90",
          "demo-5": "https://images.unsplash.com/photo-1516214104703-d870798883c5?w=1920&q=90",
          "demo-6": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1920&q=90",
        };

        if (demoUrls[id]) {
          return NextResponse.redirect(demoUrls[id]);
        }
      }

      return NextResponse.json(
        { error: "Photo not found" },
        { status: 404 }
      );
    }

    const photoData = photoDoc.data();
    const driveFileId = photoData?.driveFileId;

    if (!driveFileId || driveFileId === "demo") {
      // For photos without a valid Drive ID, return the thumbnail
      return NextResponse.redirect(photoData?.thumbnailUrl || "");
    }

    // Get file stream from Google Drive
    const fileStream = await getFileStream(driveFileId);

    // Return the file as a download
    const response = new NextResponse(fileStream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": `attachment; filename="${photoData?.title || "photo"}.jpg"`,
      },
    });

    return response;
  } catch (error) {
    console.error("Error downloading photo:", error);
    return NextResponse.json(
      { error: "Failed to download photo" },
      { status: 500 }
    );
  }
}
