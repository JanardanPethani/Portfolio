import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { getAnalyticsDataClient } from "@/lib/google/client";

// GET route handlers are not cached by default, so cache the upstream call
// itself: this public endpoint must not be usable to exhaust the Google
// Analytics quota. Failures throw, so they are never cached.
const getVisitorCount = unstable_cache(
  async (propertyId: string): Promise<number> => {
    const [response] = await getAnalyticsDataClient().runReport({
      property: `properties/${encodeURIComponent(propertyId)}`,
      dateRanges: [
        {
          startDate: "2024-07-30",
          endDate: "today",
        },
      ],
      metrics: [{ name: "newUsers" }],
    });

    return Number(response.rows?.[0]?.metricValues?.[0]?.value) || 0;
  },
  ["analytics-visitor-count"],
  { revalidate: 3600 }
);

export async function GET() {
  try {
    const propertyId = process.env.GOOGLE_ANALYTICS_PROPERTY_ID;
    if (!propertyId) {
      return NextResponse.json(
        { error: "Google Analytics Property ID is not configured" },
        { status: 500 }
      );
    }

    const visitorCount = await getVisitorCount(propertyId);

    return NextResponse.json(
      { visitorCount },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (error) {
    // Log server-side only — the response must not leak credential or
    // upstream API details to the caller.
    console.error("Error fetching analytics data:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics data" },
      { status: 500 }
    );
  }
}
