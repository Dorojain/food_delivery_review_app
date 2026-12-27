import type { NextRequest } from "next/server";
import { logError } from "@/lib/db";
import { parseRestaurantId } from "@/lib/restaurants";
import { isUuid, listReviews } from "@/lib/reviews";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/restaurants/[id]/reviews">) {
  const id = parseRestaurantId((await ctx.params).id);
  const sort = request.nextUrl.searchParams.get("sort") ?? "newest";
  const cursor = request.nextUrl.searchParams.get("cursor");

  if (id === null || (sort !== "newest" && sort !== "highest") || (cursor !== null && !isUuid(cursor))) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    return Response.json(await listReviews(id, sort, cursor));
  } catch (error) {
    logError("Loading reviews failed:", error);
    return Response.json({ error: "Reviews unavailable" }, { status: 503 });
  }
}
