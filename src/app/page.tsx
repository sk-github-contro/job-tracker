import Link from "next/link";
import { fetchAllJobs } from "@/lib/aggregate";

export const revalidate = 900;
export const dynamic = "force-dynamic";

export default async function Home() {
  const jobs = await fetchAllJobs(4);

  return (
    <div className="min-h-screen px-6 py-10 max-w-5xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Full Stack Jobs (≤ 4 years)</h1>
        <p className="text-sm text-gray-500">
          Sources: <a className="underline" href="https://remoteok.com/" target="_blank" rel="noreferrer">Remote OK</a> + {" "}
          <a className="underline" href="https://remotive.io/" target="_blank" rel="noreferrer">Remotive</a>
        </p>
        <p className="text-xs text-gray-400 mt-1">
          API: <code className="bg-gray-100 rounded px-1">/api/jobs?source=all|remoteok|remotive&amp;maxYears=4</code>
        </p>
      </header>

      <p className="text-sm mb-4">Found {jobs.length} roles</p>

      {jobs.length === 0 ? (
        <p>No matching roles found right now. Try again later.</p>
      ) : (
        <ul className="space-y-4">
          {jobs.map((job) => (
            <li key={job.id} className="border rounded-lg p-4 hover:shadow-sm transition">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{job.title}</h2>
                  <p className="text-gray-600">{job.company} — {job.location}</p>
                  {job.date && (
                    <p className="text-xs text-gray-400 mt-1">Posted: {new Date(job.date).toLocaleDateString()}</p>
                  )}
                </div>
                <Link
                  href={job.url}
                  className="inline-flex items-center bg-black text-white px-3 py-2 rounded-md text-sm"
                  target="_blank"
                >
                  Apply on source ↗
                </Link>
              </div>
              {job.tags?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {job.tags.map((t) => (
                    <span key={t} className="text-xs bg-gray-100 px-2 py-1 rounded border">{t}</span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
