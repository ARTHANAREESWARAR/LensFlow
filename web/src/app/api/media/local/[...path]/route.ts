import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const STORAGE_ROOT = path.resolve(process.cwd(), ".local-storage");

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    const relative = segments.map((s) => decodeURIComponent(s)).join("/");
    if (!relative.startsWith("studios/") || relative.includes("..")) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const fullPath = path.resolve(STORAGE_ROOT, relative);
    if (!fullPath.startsWith(STORAGE_ROOT + path.sep)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const data = await readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = EXT_TO_MIME[ext] ?? "application/octet-stream";

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to read file." }, { status: 500 });
  }
}
