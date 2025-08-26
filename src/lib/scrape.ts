import * as cheerio from "cheerio";
import type { SimplifiedJob } from "@/lib/remoteok";

export async function scrapeHtml(url: string, selector: string, map: ($: cheerio.CheerioAPI, el: unknown) => SimplifiedJob | null): Promise<SimplifiedJob[]> {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, next: { revalidate: 900 } });
  if (!res.ok) return [];
  const html = await res.text();
  const $ = cheerio.load(html);
  const results: SimplifiedJob[] = [];
  $(selector).each((_, el) => {
    const item = map($, el);
    if (item) results.push(item);
  });
  return results;
}

export async function scrapeWithPlaywright(url: string, evaluate: (html: string) => SimplifiedJob[] | Promise<SimplifiedJob[]>): Promise<SimplifiedJob[]> {
  if (process.env.ENABLE_PLAYWRIGHT !== "1") return [];
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(2000);
    const html = await page.content();
    const items = await evaluate(html);
    return items;
  } catch {
    return [];
  } finally {
    await page.close();
    await browser.close();
  }
} 