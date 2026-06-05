// Puppeteer 2K PNG export. Uses puppeteer-core + @sparticuz/chromium for Vercel.
// MASTER §2: export maxDuration = 60.

import { NextResponse } from "next/server";
import type { Format } from "@/lib/types";

export const maxDuration = 60;

// 2K target: scale so the longest dimension hits ~2048px.
const TARGET_PX = 2048;

function viewportForFormat(format: Format): { width: number; height: number } {
  const presets: Record<Format, { width: number; height: number }> = {
    "1:1":  { width: 1200, height: 1200 },
    "4:5":  { width: 1080, height: 1350 },
    "16:9": { width: 1920, height: 1080 },
  };
  const base = presets[format] ?? presets["1:1"];
  const longest = Math.max(base.width, base.height);
  const factor = TARGET_PX / longest;
  return {
    width: Math.round(base.width * factor),
    height: Math.round(base.height * factor),
  };
}

function buildFullHtml(htmlCode: string): string {
  const TAILWIND_CDN = "https://cdn.tailwindcss.com";
  if (/<html/i.test(htmlCode)) {
    return htmlCode.replace(
      /<head([^>]*)>/i,
      `<head$1><script src="${TAILWIND_CDN}"><\/script>`,
    );
  }
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<script src="${TAILWIND_CDN}"><\/script>
</head>
<body style="margin:0;padding:0;overflow:hidden;">
${htmlCode}
</body>
</html>`;
}

export async function POST(request: Request) {
  let htmlCode: string;
  let format: Format;

  try {
    const body = await request.json();
    htmlCode = body.htmlCode ?? "";
    format = body.format ?? "1:1";
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!htmlCode || htmlCode.trim().startsWith("<!--")) {
    return NextResponse.json({ error: "No content to export" }, { status: 400 });
  }

  try {
    // Dynamic import to avoid bundling chromium in the client bundle.
    const chromium = (await import("@sparticuz/chromium")).default;
    const puppeteer = (await import("puppeteer-core")).default;

    const viewport = viewportForFormat(format);

    const browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: viewport.width, height: viewport.height, deviceScaleFactor: 1 },
      executablePath: await chromium.executablePath(),
      headless: true,
    });

    const page = await browser.newPage();
    await page.setViewport({ width: viewport.width, height: viewport.height });

    const fullHtml = buildFullHtml(htmlCode);
    await page.setContent(fullHtml, { waitUntil: "load" });

    // Wait for fonts to finish loading.
    await page.evaluate(() => document.fonts.ready);

    const buffer = await page.screenshot({ type: "png", fullPage: false });
    await browser.close();

    return new Response(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="banner.png"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[export-png]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
