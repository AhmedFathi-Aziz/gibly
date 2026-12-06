import { getCloudflareContext } from "@opennextjs/cloudflare";
import { toNextJsHandler } from "better-auth/next-js";
import { connection } from "next/server";
import { createAuth } from "@/lib/auth";
import { serializeSignedCookie } from "better-call";

async function getHandler() {
  await connection();
  const { env } = await getCloudflareContext({ async: true });
  return toNextJsHandler(
    createAuth(env.DB as D1Database, {
      BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
      BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
      NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
    }),
  );
}

export async function GET(request: Request) {
  return (await getHandler()).GET(request);
}

export async function POST(request: Request) {
  const authHandler = await getHandler();
  const response = await authHandler.POST(request);

  if (response.headers.get("set-cookie")) {
    return response;
  }

  const bodyText = await response.text();
  if (!bodyText) {
    return new Response(null, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  }

  try {
    const body = JSON.parse(bodyText) as { token?: string };
    if (body.token) {
      const { env } = await getCloudflareContext({ async: true });
      const secret = env.BETTER_AUTH_SECRET as string | undefined;
      if (!secret) {
        throw new Error("BETTER_AUTH_SECRET is not configured.");
      }
      const baseUrl = env.BETTER_AUTH_URL as string | undefined;
      const signedCookie = await serializeSignedCookie(
        "gibly.session_token",
        body.token,
        secret,
        {
          httpOnly: true,
          sameSite: "lax",
          secure: baseUrl?.startsWith("https://") ?? false,
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        },
      );
      const headers = new Headers(response.headers);
      headers.append("set-cookie", signedCookie);
      return new Response(bodyText, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
  } catch {
    // Preserve the original response if it does not contain a session token.
  }

  return new Response(bodyText, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}
