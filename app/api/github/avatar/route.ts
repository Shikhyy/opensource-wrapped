import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_AVATAR_HOSTS = new Set(["avatars.githubusercontent.com"]);

/**
 * Proxies public GitHub avatar images strictly from `avatars.githubusercontent.com`
 * so HTML5 canvas halftone dithering never fails due to cross-origin tainting.
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (parsed.protocol !== "https:" || !ALLOWED_AVATAR_HOSTS.has(parsed.hostname)) {
    return NextResponse.json({ error: "Host not permitted" }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "opensource-wrapped" },
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: "Avatar unavailable" }, { status: 502 });
    }
    const contentType = upstream.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "Unexpected content type" }, { status: 400 });
    }
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Avatar too large" }, { status: 413 });
    }
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        // Never share cached avatars across distinct ?url= queries on Netlify CDN
        "Cache-Control": "private, max-age=3600",
        "Netlify-CDN-Cache-Control": "no-store",
        "CDN-Cache-Control": "no-store",
        "Netlify-Vary": "query=url|u",
      },
    });
  } catch {
    return NextResponse.json({ error: "Avatar fetch failed" }, { status: 502 });
  }
}
