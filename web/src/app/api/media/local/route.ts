import { NextRequest, NextResponse } from "next/server";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const STORAGE_ROOT = path.resolve(process.cwd(), ".local-storage");
const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
]);

function isSafeSegment(value: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(value);
}

function resolveSafePath(relativePath: string): string | null {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized.startsWith("studios/") || normalized.includes("..")) {
    return null;
  }
  const full = path.resolve(STORAGE_ROOT, normalized);
  if (!full.startsWith(STORAGE_ROOT + path.sep)) {
    return null;
  }
  return full;
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    const studioId = String(form.get("studio_id") ?? "");
    const eventId = String(form.get("event_id") ?? "");
    const collectionId = String(form.get("collection_id") ?? "");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file." }, { status: 400 });
    }
    if (!isSafeSegment(studioId) || !isSafeSegment(eventId) || !isSafeSegment(collectionId)) {
      return NextResponse.json(
        { error: "Invalid studio, event, or collection identifier." },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file format (${file.type || "unknown"}).` },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File must be between 1 byte and 50 MB." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const storedName = `${crypto.randomUUID()}-${safeName}`;
    const storagePath = `studios/${studioId}/events/${eventId}/${collectionId}/${storedName}`;
    const targetPath = resolveSafePath(storagePath);
    if (!targetPath) {
      return NextResponse.json({ error: "Invalid storage path." }, { status: 400 });
    }

    await mkdir(path.dirname(targetPath), { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(targetPath, bytes);

    const downloadUrl = `/api/media/local/${storagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    return NextResponse.json({ storagePath, downloadUrl });
  } catch (err) {
    console.error("Local media upload failed:", err);
    return NextResponse.json(
      { error: "Failed to store file locally." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const storagePath = req.nextUrl.searchParams.get("path") ?? "";
    const targetPath = resolveSafePath(storagePath);
    if (!targetPath) {
      return NextResponse.json({ error: "Invalid storage path." }, { status: 400 });
    }
    await unlink(targetPath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== "ENOENT") throw err;
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Local media delete failed:", err);
    return NextResponse.json(
      { error: "Failed to delete local file." },
      { status: 500 }
    );
  }
}
