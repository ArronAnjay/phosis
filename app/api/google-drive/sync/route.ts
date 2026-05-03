import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";
import {
  getFilesFromDrive,
  generateThumbnailUrl,
  generateOriginalUrl,
} from "@/lib/google-drive";

export async function POST() {
  try {
    // Check if Google Drive is configured
    if (
      !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
      !process.env.GOOGLE_PRIVATE_KEY ||
      !process.env.GOOGLE_DRIVE_FOLDER_ID
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Google Drive belum dikonfigurasi. Silakan tambahkan environment variables yang diperlukan.",
        },
        { status: 400 }
      );
    }

    // Initialize Firestore
    const db = getAdminFirestore();

    // Get files from Google Drive
    const driveFiles = await getFilesFromDrive();

    if (driveFiles.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Tidak ada file baru di folder Google Drive",
        count: 0,
      });
    }

    // Get existing photos from Firestore
    const existingPhotosSnapshot = await db.collection("photos").get();
    const existingDriveIds = new Set(
      existingPhotosSnapshot.docs.map((doc) => doc.data().driveFileId)
    );

    // Filter new files
    const newFiles = driveFiles.filter(
      (file) => !existingDriveIds.has(file.id)
    );

    // Add new photos to Firestore
    const batch = db.batch();
    let count = 0;

    for (const file of newFiles) {
      const photoRef = db.collection("photos").doc();

      // Extract title from filename (remove extension)
      const title = file.name.replace(/\.[^/.]+$/, "");

      batch.set(photoRef, {
        driveFileId: file.id,
        title,
        description: "",
        thumbnailUrl: generateThumbnailUrl(file.id, 800),
        originalUrl: generateOriginalUrl(file.id),
        isActive: true,
        createdAt: new Date(file.createdTime),
      });

      count++;
    }

    if (count > 0) {
      await batch.commit();
    }

    return NextResponse.json({
      success: true,
      message: `Berhasil sync ${count} foto baru dari Google Drive`,
      count,
    });
  } catch (error) {
    console.error("[v0] Error syncing from Google Drive:", error);
    
    // Provide more specific error messages
    let errorMessage = "Gagal sync dari Google Drive. ";
    
    if (error instanceof Error) {
      if (error.message.includes("invalid_grant") || error.message.includes("Invalid JWT")) {
        errorMessage += "Service account credentials tidak valid. Periksa GOOGLE_SERVICE_ACCOUNT_EMAIL dan GOOGLE_PRIVATE_KEY.";
      } else if (error.message.includes("File not found") || error.message.includes("404")) {
        errorMessage += "Folder tidak ditemukan. Periksa GOOGLE_DRIVE_FOLDER_ID.";
      } else if (error.message.includes("403") || error.message.includes("permission")) {
        errorMessage += "Tidak ada akses ke folder. Pastikan folder di-share ke service account email.";
      } else {
        errorMessage += error.message;
      }
    }
    
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
