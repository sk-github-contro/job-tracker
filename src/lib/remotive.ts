import type { SimplifiedJob } from "@/lib/remoteok";

export type RemotiveJob = {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category: string;
  tags: string[];
  job_type?: string;
  publication_date?: string; // ISO date
  candidate_required_location?: string;
  description?: string;
};

const FULL_STACK_PATTERNS = [
  /full\s*stack/i,
  /full-stack/i,
  /fullstack/i,
];

const EXCLUDE_SENIORITY = [
  /\bsenior\b/i,
  /\bsr\.?\b/i,
  /\bstaff\b/i,
  /\blead\b/i,
  /\bprincipal\b/i,
  /\barchitect\b/i,
  /\bmanager\b/i,
  /\biii\b/i,
  /\biv\b/i,
];

const INCLUDE_JUNIORY = [
  /\bjunior\b/i,
  /\bentry\b/i,
  /\bentry[- ]level\b/i,
  /\bnew\s*grad\b/i,
  /\bgraduate\b/i,
  /\bassociate\b/i,
  /\bmid\b/i,
];

function textOf(job: RemotiveJob): string {
  const tags = Array.isArray(job.tags) ? job.tags.join(" ") : "";
  return `${job.title}\n${job.description || ""}\n${tags}`;
}

function isFullStack(job: RemotiveJob): boolean {
  const hay = textOf(job);
  return FULL_STACK_PATTERNS.some((re) => re.test(hay));
}

function hasSeniorSignals(job: RemotiveJob): boolean {
  const hay = textOf(job);
  return EXCLUDE_SENIORITY.some((re) => re.test(hay));
}

function hasJuniorSignals(job: RemotiveJob): boolean {
  const hay = textOf(job);
  return INCLUDE_JUNIORY.some((re) => re.test(hay));
}

function maxRequiredYears(job: RemotiveJob): number | null {
  const hay = textOf(job);
  let maxYears: number | null = null;

  const rangeRegex = /(\d+)\s*[-–—]\s*(\d+)\s*\+?\s*years?/gi;
  let m: RegExpExecArray | null;
  while ((m = rangeRegex.exec(hay)) !== null) {
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    const localMax = Math.max(a, b);
    if (Number.isFinite(localMax)) {
      maxYears = maxYears === null ? localMax : Math.max(maxYears, localMax);
    }
  }

  const singleRegex = /(\d+)\s*\+?\s*years?/gi;
  while ((m = singleRegex.exec(hay)) !== null) {
    const y = parseInt(m[1], 10);
    if (Number.isFinite(y)) {
      maxYears = maxYears === null ? y : Math.max(maxYears, y);
    }
  }

  return maxYears;
}

export function passesExperience(job: RemotiveJob, maxYearsAllowed = 4): boolean {
  const senior = hasSeniorSignals(job);
  const junior = hasJuniorSignals(job);
  const maxYears = maxRequiredYears(job);

  if (maxYears !== null && maxYears > maxYearsAllowed) return false;
  if (senior && !junior) return false;
  return true;
}

function isRemotiveResponse(value: unknown): value is { jobs: RemotiveJob[] } {
  if (typeof value !== "object" || value === null) return false;
  if (!("jobs" in value)) return false;
  const potential = (value as { jobs?: unknown }).jobs;
  return Array.isArray(potential);
}

export async function fetchRemotiveJobsRaw(search = "full stack"): Promise<RemotiveJob[]> {
  const url = new URL("https://remotive.com/api/remote-jobs");
  url.searchParams.set("category", "software-dev");
  if (search) url.searchParams.set("search", search);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 900 },
  });
  if (!res.ok) {
    throw new Error(`Remotive API error: ${res.status} ${res.statusText}`);
  }
  const data: unknown = await res.json();
  if (isRemotiveResponse(data)) {
    return data.jobs;
  }
  return [];
}

export async function fetchFilteredRemotiveJobs(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const raw = await fetchRemotiveJobsRaw("full stack");
  const filtered = raw.filter((j) => isFullStack(j) && passesExperience(j, maxYearsAllowed));

  return filtered.map((j) => ({
    id: j.id ?? j.url,
    title: j.title,
    company: j.company_name,
    location: j.candidate_required_location || "Remote",
    tags: Array.isArray(j.tags) ? j.tags : [],
    url: j.url,
    date: j.publication_date,
  }));
} 