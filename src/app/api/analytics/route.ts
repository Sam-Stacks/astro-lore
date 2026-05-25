import { buildAnalyticsEvent, isAnalyticsEventName } from "@/lib/analytics/trackEvent";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      event?: unknown;
      payload?: unknown;
      timestamp?: unknown;
    };
    if (!isAnalyticsEventName(body.event)) {
      return Response.json({ error: "invalid_analytics_event" }, { status: 400 });
    }

    const payload =
      body.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
        ? (body.payload as Record<string, unknown>)
        : {};
    const safeEvent = buildAnalyticsEvent(body.event, {
      ...payload,
      timestamp: body.timestamp,
    });
    console.info("[astro-lore:analytics]", safeEvent);
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "invalid_analytics_event" }, { status: 400 });
  }
}
