import { google } from "googleapis";

// Initialize Google Drive API with Service Account
function getGoogleDriveClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  
  if (!clientEmail || !privateKey) {
    throw new Error("Google Drive credentials not configured");
  }
  
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });

  return google.drive({ version: "v3", auth });
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink: string | null;
  webContentLink: string | null;
  createdTime: string;
}

// Get all image files from the specified Google Drive folder
export async function getFilesFromDrive(): Promise<DriveFile[]> {
  const drive = getGoogleDriveClient();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!folderId) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID is not set");
  }

  try {
    const response = await drive.files.list({
      q: `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`,
      fields: "files(id, name, mimeType, thumbnailLink, webContentLink, createdTime)",
      orderBy: "createdTime desc",
      pageSize: 100,
    });

    return (response.data.files || []).map((file) => ({
      id: file.id || "",
      name: file.name || "",
      mimeType: file.mimeType || "",
      thumbnailLink: file.thumbnailLink || null,
      webContentLink: file.webContentLink || null,
      createdTime: file.createdTime || new Date().toISOString(),
    }));
  } catch (error) {
    console.error("Error fetching files from Google Drive:", error);
    throw error;
  }
}

// Get a specific file by ID
export async function getFileById(fileId: string): Promise<DriveFile | null> {
  try {
    const drive = getGoogleDriveClient();
    
    const response = await drive.files.get({
      fileId,
      fields: "id, name, mimeType, thumbnailLink, webContentLink, createdTime",
    });

    return {
      id: response.data.id || "",
      name: response.data.name || "",
      mimeType: response.data.mimeType || "",
      thumbnailLink: response.data.thumbnailLink || null,
      webContentLink: response.data.webContentLink || null,
      createdTime: response.data.createdTime || new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error fetching file from Google Drive:", error);
    return null;
  }
}

// Get file content as stream (for download)
export async function getFileStream(fileId: string) {
  const drive = getGoogleDriveClient();

  try {
    const response = await drive.files.get(
      { fileId, alt: "media" },
      { responseType: "stream" }
    );
    return response.data;
  } catch (error) {
    console.error("Error getting file stream:", error);
    throw error;
  }
}

// Generate a proxy thumbnail URL through our API
export function generateThumbnailUrl(fileId: string, size = 400): string {
  // Use our proxy API to serve images through the server
  // This avoids CORS issues and doesn't require public sharing
  return `/api/image/${fileId}`;
}

// Generate the original image URL through our API
export function generateOriginalUrl(fileId: string): string {
  return `/api/image/${fileId}`;
}

// Generate preview URL (same as original through proxy)
export function generatePreviewUrl(fileId: string): string {
  return `/api/image/${fileId}`;
}
