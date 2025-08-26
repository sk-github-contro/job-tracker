import { NextResponse } from "next/server";
import { fetchFilteredFullStackJobs as fetchRemoteOk } from "@/lib/remoteok";
import { fetchFilteredRemotiveJobs as fetchRemotive } from "@/lib/remotive";
import { fetchAllJobs } from "@/lib/aggregate";
import { fetchFromSource, type SourceKey } from "@/lib/providers";

export const revalidate = 900; // 15 minutes ISR for this route

const allowedSources: SourceKey[] = [
  "remoteok",
  "remotive",
  "weworkremotely",
  "remote.co",
  "workingnomads",
  "arc",
  "turing",
  "wellfound",
  "himalayas",
  "jobgether",
  "nodesk",
  "flexjobs",
  "pangian",
  "stackoverflow",
  "githubjobs",
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const maxYearsParam = searchParams.get("maxYears");
  const sourceParam = (searchParams.get("source") || "all").toLowerCase();
  const maxYears = maxYearsParam ? Math.max(0, Number(maxYearsParam)) : 4;

  try {
    let jobs;
    let source: string;
    if (sourceParam === "all") {
      jobs = await fetchAllJobs(maxYears || 4);
      source = "15 sources (api/rss/firecrawl)";
    } else if (allowedSources.includes(sourceParam as SourceKey)) {
      jobs = await fetchFromSource(sourceParam as SourceKey, maxYears || 4);
      source = sourceParam;
    } else if (sourceParam === "remoteok") {
      jobs = await fetchRemoteOk(maxYears || 4);
      source = "remoteok";
    } else if (sourceParam === "remotive") {
      jobs = await fetchRemotive(maxYears || 4);
      source = "remotive";
    } else {
      return NextResponse.json({ error: "Unknown source" }, { status: 400 });
    }

    return NextResponse.json({ count: jobs.length, jobs, source }, { status: 200 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
} 