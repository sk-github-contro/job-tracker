import type { SimplifiedJob } from "@/lib/remoteok";

const FIRECRAWL_API = process.env.FIRECRAWL_API_URL || "https://api.firecrawl.dev";
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY;

type FirecrawlExtractResponse = {
  data?: Array<{
    title?: string;
    company?: string;
    location?: string;
    url?: string;
    date?: string;
    tags?: string[];
  }>;
};

export async function extractJobsFromPage(url: string, siteName: string): Promise<SimplifiedJob[]> {
  if (!FIRECRAWL_API_KEY) {
    return [];
  }

  const body = {
    url,
    extract: {
      schema: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                company: { type: "string" },
                location: { type: "string" },
                url: { type: "string" },
                date: { type: "string" },
                tags: { type: "array", items: { type: "string" } },
              },
              required: ["title"],
            },
          },
        },
      },
      prompt: `Extract a list of software developer job postings (focus on full stack where applicable) from ${siteName}. For each, return title, company, location (or 'Remote'), absolute url to the job detail page, posted date if present, and tags if present.`,
    },
  };

  const res = await fetch(`${FIRECRAWL_API}/v1/scrape`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
    },
    body: JSON.stringify(body),
    next: { revalidate: 900 },
  });

  if (!res.ok) {
    return [];
  }
  const json = (await res.json()) as FirecrawlExtractResponse;
  const items = json?.data || [];

  return items
    .filter((j) => j && (j.title || "").trim())
    .map((j) => ({
      id: `${siteName}:${j.url || j.title}`,
      title: j.title || "",
      company: j.company || "Unknown",
      location: j.location || "Remote",
      tags: Array.isArray(j.tags) ? j.tags : [],
      url: j.url || url,
      date: j.date,
    }));
} 