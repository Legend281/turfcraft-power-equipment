import { NextRequest, NextResponse } from "next/server";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "products").replace(
      /[^a-z0-9-_]/gi,
      ""
    );
    const altText = String(formData.get("altText") ?? "").trim() || null;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload JPG, PNG, WebP, or AVIF." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-");
    const storagePath = `${folderRaw || "products"}/${Date.now()}-${safeName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadError } = await db.storage
      .from("product-media")
      .upload(storagePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 400 }
      );
    }

    const { data: pub } = db.storage
      .from("product-media")
      .getPublicUrl(storagePath);

    const { data: mediaRow } = await db
      .from("media")
      .insert({
        bucket: "product-media",
        storage_path: storagePath,
        public_url: pub.publicUrl,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        alt_text: altText,
        uploaded_by: session.userId,
      })
      .select("id")
      .single();

    await recordAuditLog({
      actorId: session.userId,
      action: "media.upload",
      entityType: "media",
      entityId: mediaRow?.id ?? null,
      metadata: { storagePath, fileName: file.name, sizeBytes: file.size },
    });

    return NextResponse.json(
      {
        mediaId: mediaRow?.id ?? null,
        url: pub.publicUrl,
        storagePath,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
