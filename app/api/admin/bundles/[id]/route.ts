import { NextResponse } from "next/server";
import { getAdminFirestore } from "@/lib/firebase-admin";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getAdminFirestore();
    const { id } = await params;
    const body = await request.json();

    const bundleRef = db.collection("bundles").doc(id);
    await bundleRef.update(body);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating bundle:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update bundle" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const bundleRef = db.collection("bundles").doc(id);
    await bundleRef.delete();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting bundle:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete bundle" },
      { status: 500 }
    );
  }
}
