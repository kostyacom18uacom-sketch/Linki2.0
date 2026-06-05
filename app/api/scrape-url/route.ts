import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import TurndownService from "turndown";

const turndownService = new TurndownService();

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove scripts, styles, nav, footer, etc.
    $("script, style, nav, footer, header, noscript, iframe, aside").remove();

    // Focus on main content if possible
    const bodyContent = $("main").length ? $("main").html() : $("body").html();
    
    if (!bodyContent) {
      throw new Error("Could not find body content");
    }

    const markdown = turndownService.turndown(bodyContent);
    const cleanText = markdown.trim().substring(0, 50000); // Limit size

    return NextResponse.json({ text: cleanText });
  } catch (error: any) {
    console.error("Scrape Error:", error);
    return NextResponse.json(
      { error: "Не вдалося зчитати вміст сайту. Спробуйте скопіювати текст вручну." },
      { status: 500 }
    );
  }
}
