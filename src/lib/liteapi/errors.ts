import { NextResponse } from "next/server";
import { LiteApiError, LiteApiNotConfiguredError } from "./client";

/** Turn a thrown error into a short, safe JSON response for the browser. */
export function errorResponse(err: unknown, fallback = "Something went wrong. Please try again.") {
  if (err instanceof LiteApiNotConfiguredError) {
    return NextResponse.json({ error: "Direct booking isn't switched on yet." }, { status: 503 });
  }
  if (err instanceof LiteApiError) {
    console.error("[liteapi]", err.status, err.code, err.message);
    if (err.status === 410 || err.code === 2001) {
      return NextResponse.json(
        { error: "That room just sold out or the rate expired. Please search again." },
        { status: 410 },
      );
    }
    if (err.status === 409) {
      return NextResponse.json(
        { error: "This booking is already being processed. Check My Booking in a minute." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: fallback }, { status: err.status >= 500 ? 502 : 400 });
  }
  console.error("[stays]", err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
