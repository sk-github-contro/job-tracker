export type RemoteOkRawJob = {
  id?: number;
  slug?: string;
  date?: string;
  company?: string;
  position?: string; // title
  title?: string; // sometimes present
  location?: string;
  tags?: string[];
  description?: string;
  url?: string;
  apply_url?: string;
};

export type SimplifiedJob = {
  id: number | string;
  title: string;
  company: string;
  location: string;
  tags: string[];
  url: string; // source link to apply on Remote OK
  date?: string;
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

function textOf(job: RemoteOkRawJob): string {
  const titleLike = job.position || job.title || "";
  const desc = job.description || "";
  const tags = Array.isArray(job.tags) ? job.tags.join(" ") : "";
  return `${titleLike}\n${desc}\n${tags}`;
}

function isFullStack(job: RemoteOkRawJob): boolean {
  const hay = textOf(job);
  return FULL_STACK_PATTERNS.some((re) => re.test(hay));
}

function hasSeniorSignals(job: RemoteOkRawJob): boolean {
  const hay = textOf(job);
  return EXCLUDE_SENIORITY.some((re) => re.test(hay));
}

function hasJuniorSignals(job: RemoteOkRawJob): boolean {
  const hay = textOf(job);
  return INCLUDE_JUNIORY.some((re) => re.test(hay));
}

function maxRequiredYears(job: RemoteOkRawJob): number | null {
  const hay = textOf(job);
  let maxYears: number | null = null;

  // Match ranges like 1-3 years, 2 – 4 years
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

  // Match singles like 3+ years, 2 years
  const singleRegex = /(\d+)\s*\+?\s*years?/gi;
  while ((m = singleRegex.exec(hay)) !== null) {
    const y = parseInt(m[1], 10);
    if (Number.isFinite(y)) {
      maxYears = maxYears === null ? y : Math.max(maxYears, y);
    }
  }

  return maxYears;
}

export function passesExperience(job: RemoteOkRawJob, maxYearsAllowed = 4): boolean {
  const senior = hasSeniorSignals(job);
  const junior = hasJuniorSignals(job);
  const maxYears = maxRequiredYears(job);

  // If it explicitly asks for > maxYearsAllowed, exclude
  if (maxYears !== null && maxYears > maxYearsAllowed) return false;

  // If it has senior markers and no junior signals, exclude
  if (senior && !junior) return false;

  // Otherwise include (unknown years default to include unless senior-only)
  return true;
}

export async function fetchRemoteOkRawJobs(): Promise<RemoteOkRawJob[]> {
  const res = await fetch("https://remoteok.com/api", {
    headers: { Accept: "application/json" },
    // Cache for a short time on the server to avoid rate limits
    next: { revalidate: 900 },
  });
  if (!res.ok) {
    throw new Error(`Remote OK API error: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) return [];
  // The first element is metadata per Remote OK API
  return data.slice(1) as RemoteOkRawJob[];
}

function computeJobUrl(job: RemoteOkRawJob): string {
  if (job.apply_url) return job.apply_url;
  if (job.url) return job.url;
  if (job.id) return `https://remoteok.com/remote-jobs/${job.id}`;
  if (job.slug) return `https://remoteok.com/remote-jobs/${job.slug}`;
  return "https://remoteok.com/";
}

export async function fetchFilteredFullStackJobs(maxYearsAllowed = 4): Promise<SimplifiedJob[]> {
  const all = await fetchRemoteOkRawJobs();
  const filtered = all.filter((j) => isFullStack(j) && passesExperience(j, maxYearsAllowed));

  return filtered.map((j) => ({
    id: j.id ?? j.slug ?? crypto.randomUUID(),
    title: j.position || j.title || "Full Stack Developer",
    company: j.company || "Unknown",
    location: j.location || "Remote",
    tags: Array.isArray(j.tags) ? j.tags : [],
    url: computeJobUrl(j),
    date: j.date,
  }));
} 