import type { SimplifiedJob } from "@/lib/remoteok";
import { fetchFilteredFullStackJobs as fetchRemoteOk } from "@/lib/remoteok";
import { fetchFilteredRemotiveJobs as fetchRemotive } from "@/lib/remotive";
import {
  fetchWeWorkRemotely,
  fetchRemoteCo,
  fetchWorkingNomads,
  fetchArc,
  fetchTuring,
  fetchWellfound,
  fetchHimalayas,
  fetchJobgether,
  fetchNoDesk,
  fetchFlexJobs,
  fetchPangian,
  fetchStackOverflow,
  fetchGitHubJobs,
} from "@/lib/providers";

function normalize(str: string): string {
  return str.toLowerCase().replace(/\s+/g, " ").trim();
}

export async function fetchAllJobs(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const tasks: Array<Promise<SimplifiedJob[]>> = [
    fetchRemoteOk(maxYearsAllowed),
    fetchRemotive(maxYearsAllowed),
    fetchWeWorkRemotely(maxYearsAllowed),
    fetchRemoteCo(maxYearsAllowed),
    fetchWorkingNomads(maxYearsAllowed),
    fetchArc(maxYearsAllowed),
    fetchTuring(maxYearsAllowed),
    fetchWellfound(maxYearsAllowed),
    fetchHimalayas(maxYearsAllowed),
    fetchJobgether(maxYearsAllowed),
    fetchNoDesk(maxYearsAllowed),
    fetchFlexJobs(maxYearsAllowed),
    fetchPangian(maxYearsAllowed),
    fetchStackOverflow(maxYearsAllowed),
    fetchGitHubJobs(maxYearsAllowed),
  ];

  const results = await Promise.allSettled(tasks);
  const all: SimplifiedJob[] = [];
  for (const r of results) {
    if (r.status === "fulfilled" && Array.isArray(r.value)) {
      all.push(...r.value);
    }
  }

  const seen = new Set<string>();
  const deduped: SimplifiedJob[] = [];

  for (const job of all) {
    const key = `${normalize(job.title)}|${normalize(job.company)}|${job.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(job);
  }

  deduped.sort((x, y) => {
    const dx = x.date ? Date.parse(x.date) : 0;
    const dy = y.date ? Date.parse(y.date) : 0;
    if (dy !== dx) return dy - dx;
    return normalize(x.title).localeCompare(normalize(y.title));
  });

  return deduped;
} 