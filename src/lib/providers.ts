import * as cheerio from "cheerio";
import type { SimplifiedJob } from "@/lib/remoteok";
import { fetchFilteredFullStackJobs as fetchRemoteOk } from "@/lib/remoteok";
import { fetchFilteredRemotiveJobs as fetchRemotive } from "@/lib/remotive";
import { fetchRssJobs } from "@/lib/rss";
import { scrapeHtml, scrapeWithPlaywright } from "@/lib/scrape";
import { passesExperience as passesExpRemoteOk } from "@/lib/remoteok";
import type { RemoteOkRawJob } from "@/lib/remoteok";

function isFullStackText(text: string): boolean {
  return /full\s*stack|full-stack|fullstack/i.test(text);
}

function filterJobs(jobs: SimplifiedJob[], maxYearsAllowed = 4): SimplifiedJob[] {
  return jobs.filter((j) => {
    const pseudo: RemoteOkRawJob = {
      position: j.title,
      title: j.title,
      description: (j.tags || []).join(" "),
    };
    return isFullStackText(j.title) && passesExpRemoteOk(pseudo, maxYearsAllowed);
  });
}

// 1) We Work Remotely (RSS)
export async function fetchWeWorkRemotely(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const feed = "https://weworkremotely.com/categories/remote-programming-jobs.rss";
  const items = await fetchRssJobs(feed, (item) => {
    const title = item.title || "";
    const url = item.link || "";
    if (!title || !url) return null;
    const company = (item.contentSnippet || item.content || "").split("—")[0]?.trim() || "Unknown";
    return {
      id: `weworkremotely:${url}`,
      title,
      company,
      location: "Remote",
      tags: [],
      url,
      date: item.pubDate,
    };
  });
  return filterJobs(items, maxYearsAllowed);
}

// 2) Remote.co (RSS)
export async function fetchRemoteCo(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const feed = "https://remote.co/remote-jobs/developer/feed/";
  const items = await fetchRssJobs(feed, (item) => {
    const title = item.title || "";
    const url = item.link || "";
    if (!title || !url) return null;
    const company = (item.contentSnippet || item.content || "").split("—")[0]?.trim() || "Unknown";
    return {
      id: `remote.co:${url}`,
      title,
      company,
      location: "Remote",
      tags: [],
      url,
      date: item.pubDate,
    };
  });
  return filterJobs(items, maxYearsAllowed);
}

// 3) Cheerio + Playwright fallback scrapers
async function cheerioOrPlaywright(
  url: string,
  selector: string,
  map: ($: cheerio.CheerioAPI, el: unknown) => SimplifiedJob | null,
  evaluate?: (html: string) => SimplifiedJob[]
): Promise<SimplifiedJob[]> {
  try {
    const items = await scrapeHtml(url, selector, map);
    if (items.length > 0) return items;
  } catch {}
  if (evaluate) {
    const items = await scrapeWithPlaywright(url, async (html) => evaluate(html));
    return items;
  }
  return [];
}

export async function fetchWorkingNomads(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://www.workingnomads.com/jobs",
    "article.job, .job-list-item, li a[href*='/jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.find("h2, .title").first().text().trim() || $el.text().trim();
      const href = $el.find("a").attr("href") || $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://www.workingnomads.com${href}`;
      if (!title || !url) return null;
      return { id: `workingnomads:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("article.job, .job-list-item, li a[href*='/jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.find("h2, .title").first().text().trim() || $el.text().trim();
        const href = $el.find("a").attr("href") || $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://www.workingnomads.com${href}`;
        if (title && url) out.push({ id: `workingnomads:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchArc(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://arc.dev/remote-jobs",
    "a[href*='/remote-jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://arc.dev${href}`;
      if (!title || !url) return null;
      return { id: `arc:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/remote-jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://arc.dev${href}`;
        if (title && url) out.push({ id: `arc:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchTuring(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://www.turing.com/jobs",
    "a[href*='/jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://www.turing.com${href}`;
      if (!title || !url) return null;
      return { id: `turing:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://www.turing.com${href}`;
        if (title && url) out.push({ id: `turing:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchWellfound(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://wellfound.com/jobs",
    "a[href*='/jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://wellfound.com${href}`;
      if (!title || !url) return null;
      return { id: `wellfound:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://wellfound.com${href}`;
        if (title && url) out.push({ id: `wellfound:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchHimalayas(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://himalayas.app/jobs/software-engineering",
    "a[href*='/jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://himalayas.app${href}`;
      if (!title || !url) return null;
      return { id: `himalayas:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://himalayas.app${href}`;
        if (title && url) out.push({ id: `himalayas:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchJobgether(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://jobgether.com/Search?keywords=developer&remote=true",
    "a[href*='/offer/'], a.job-card",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || $el.find("a").attr("href") || "";
      const url = href.startsWith("http") ? href : `https://jobgether.com${href}`;
      if (!title || !url) return null;
      return { id: `jobgether:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/offer/'], a.job-card").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || $el.find("a").attr("href") || "";
        const url = href.startsWith("http") ? href : `https://jobgether.com${href}`;
        if (title && url) out.push({ id: `jobgether:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchNoDesk(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://nodesk.co/remote-jobs/developer/",
    "a[href*='/remote-jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://nodesk.co${href}`;
      if (!title || !url) return null;
      return { id: `nodesk:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/remote-jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://nodesk.co${href}`;
        if (title && url) out.push({ id: `nodesk:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchFlexJobs(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://www.flexjobs.com/remote-jobs/software-development",
    "a[href*='/remote-jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://www.flexjobs.com${href}`;
      if (!title || !url) return null;
      return { id: `flexjobs:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/remote-jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://www.flexjobs.com${href}`;
        if (title && url) out.push({ id: `flexjobs:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchPangian(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://pangian.com/job-travel-remote/remote-developer-jobs/",
    "a[href*='/job/'], a.job_card",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || $el.find("a").attr("href") || "";
      const url = href.startsWith("http") ? href : `https://pangian.com${href}`;
      if (!title || !url) return null;
      return { id: `pangian:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/job/'], a.job_card").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || $el.find("a").attr("href") || "";
        const url = href.startsWith("http") ? href : `https://pangian.com${href}`;
        if (title && url) out.push({ id: `pangian:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchStackOverflow(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://stackoverflow.com/jobs/remote",
    "a[href*='/jobs/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://stackoverflow.com${href}`;
      if (!title || !url) return null;
      return { id: `stackoverflow:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/jobs/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://stackoverflow.com${href}`;
        if (title && url) out.push({ id: `stackoverflow:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export async function fetchGitHubJobs(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const items = await cheerioOrPlaywright(
    "https://jobs.github.com/positions",
    "a[href*='/positions/']",
    ($, el) => {
      const $el = $(el as any);
      const title = $el.text().trim();
      const href = $el.attr("href") || "";
      const url = href.startsWith("http") ? href : `https://jobs.github.com${href}`;
      if (!title || !url) return null;
      return { id: `githubjobs:${url}`, title, company: "", location: "Remote", tags: [], url };
    },
    (html) => {
      const $ = cheerio.load(html);
      const out: SimplifiedJob[] = [];
      $("a[href*='/positions/']").each((_, el) => {
        const $el = $(el as any);
        const title = $el.text().trim();
        const href = $el.attr("href") || "";
        const url = href.startsWith("http") ? href : `https://jobs.github.com${href}`;
        if (title && url) out.push({ id: `githubjobs:${url}`, title, company: "", location: "Remote", tags: [], url });
      });
      return out;
    }
  );
  return filterJobs(items, maxYearsAllowed);
}

export type SourceKey =
  | "remoteok"
  | "remotive"
  | "weworkremotely"
  | "remote.co"
  | "workingnomads"
  | "arc"
  | "turing"
  | "wellfound"
  | "himalayas"
  | "jobgether"
  | "nodesk"
  | "flexjobs"
  | "pangian"
  | "stackoverflow"
  | "githubjobs";

export async function fetchFromSource(source: SourceKey, maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  switch (source) {
    case "remoteok":
      return fetchRemoteOk(maxYearsAllowed);
    case "remotive":
      return fetchRemotive(maxYearsAllowed);
    case "weworkremotely":
      return fetchWeWorkRemotely(maxYearsAllowed);
    case "remote.co":
      return fetchRemoteCo(maxYearsAllowed);
    case "workingnomads":
      return fetchWorkingNomads(maxYearsAllowed);
    case "arc":
      return fetchArc(maxYearsAllowed);
    case "turing":
      return fetchTuring(maxYearsAllowed);
    case "wellfound":
      return fetchWellfound(maxYearsAllowed);
    case "himalayas":
      return fetchHimalayas(maxYearsAllowed);
    case "jobgether":
      return fetchJobgether(maxYearsAllowed);
    case "nodesk":
      return fetchNoDesk(maxYearsAllowed);
    case "flexjobs":
      return fetchFlexJobs(maxYearsAllowed);
    case "pangian":
      return fetchPangian(maxYearsAllowed);
    case "stackoverflow":
      return fetchStackOverflow(maxYearsAllowed);
    case "githubjobs":
      return fetchGitHubJobs(maxYearsAllowed);
  }
} 