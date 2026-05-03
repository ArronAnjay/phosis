import { NextRequest, NextResponse } from "next/server";
import { getFileStream, getFileById } from "@/lib/google-drive";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json({ error: "File ID required" }, { status: 400 });
    }

    // Check if Google Drive is configured
    if (
      !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
      !process.env.GOOGLE_PRIVATE_KEY ||
      !process.env.GOOGLE_DRIVE_FOLDER_ID
    ) {
      return NextResponse.json(
        { error: "Google Drive not configured" },
        { status: 500 }
      );
    }

    // Get file metadata to determine content type
    const fileMetadata = await getFileById(id);
    if (!fileMetadata) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Get file stream
    const stream = await getFileStream(id);

    // Convert stream to buffer
    const chunks: Buffer[] = [];
    for await (const chunk of stream as AsyncIterable<Buffer>) {
      chunks.push(Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks);

    // Return image with appropriate headers
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": fileMetadata.mimeType || "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (error) {
    console.error("Error fetching image:", error);
    return NextResponse.json(
      { error: "Failed to fetch image" },
      { status: 500 }
    );
  }
}
