import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

type WorkerRequest = Request & {
  cf?: {
    city?: unknown;
    country?: unknown;
  };
};

function safeLocationText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 100);
  return cleaned || null;
}

function countryName(value: unknown): string | null {
  const code = safeLocationText(value)?.toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  const name = new Intl.DisplayNames(["bn"], { type: "region" }).of(code);
  return name && name !== code ? name : code;
}

/** Returns the caller's approximate city and country without reading or storing an IP address. */
export const getVisitorLocation = createServerFn({ method: "GET" }).handler(async () => {
  const cloudflare = (getRequest() as WorkerRequest).cf;
  return {
    city: safeLocationText(cloudflare?.city),
    country: countryName(cloudflare?.country),
  };
});