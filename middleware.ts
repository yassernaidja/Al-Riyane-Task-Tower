import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const allowed = new Set([
  "https://alwedsystem.alriyanedigital.com",
  "https://alriyanedigital.com",
  "https://www.alriyanedigital.com",
  "https://taktower.alriyanedigital.com",
]);

function cors(response: NextResponse, origin: string) {
  if (!allowed.has(origin)) return response;
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  response.headers.set("Vary", "Origin");
  return response;
}

export async function middleware(request: NextRequest) {
  const origin = request.headers.get("origin") || "";
  const { pathname } = request.nextUrl;

  if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
    return cors(new NextResponse(null, { status: 204 }), origin);
  }

  const response = cors(NextResponse.next(), origin);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
