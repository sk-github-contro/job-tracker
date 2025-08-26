import Parser from "rss-parser";
import type { SimplifiedJob } from "@/lib/remoteok";

const parser = new Parser();

export async function fetchRssJobs(
  feedUrl: string,
  mapItem: (item: Parser.Item) => SimplifiedJob | null
): Promise<SimplifiedJob[]> {
  const feed = await parser.parseURL(feedUrl);
  const results: SimplifiedJob[] = [];
  for (const item of feed.items || []) {
    const mapped = mapItem(item);
    if (mapped) results.push(mapped);
  }
  return results;
} 