import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    endpoints: [
      {
        path: "/api/jobs",
        query: { maxYears: 4 },
        description: "Filtered full stack jobs from Remote OK with link to source",
      },
    ],
  });
} 