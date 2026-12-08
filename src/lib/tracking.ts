// Client-side tracking dispatcher.
// Fires events to Meta Pixel (fbq), GA4/Google Ads (gtag), GTM dataLayer,
// and TikTok Pixel (ttq). Also calls Meta Conversions API via server fn
// for high-value events (Purchase, InitiateCheckout, AddToCart, Lead).

import { sendMetaCapi } from "./capi.functions";
import { getVisitorLocation } from "./visitor-location.functions";
import { supabase } from "@/integrations/supabase/client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    ttq?: { track: (name: string, data?: unknown) => void; page: () => void };
    dataLayer?: unknown[];
  }
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxxxxxx4xxxyxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function getFbp(): string | undefined {
  if (typeof document === "undefined") return;
  const m = document.cookie.match(/(?:^|;\s*)_fbp=([^;]+)/);
  return m?.[1];
}
function getFbc(): string | undefined {
  if (typeof document === "undefined") return;
  const m = document.cookie.match(/(?:^|;\s*)_fbc=([^;]+)/);
  if (m) return m[1];
  // fallback: build from ?fbclid=
  const url = new URL(window.location.href);
  const fbclid = url.searchParams.get("fbclid");
  if (fbclid) return `fb.1.${Date.now()}.${fbclid}`;
}

export type EventName =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase"
  | "Lead"
  | "Search";

export type EventPayload = {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_name?: string;
  content_type?: "product" | "product_group";
  contents?: { id: string; quantity: number; item_price?: number }[];
  num_items?: number;
  search_string?: string;
  // user data (for CAPI hashing server-side)
  email?: string;
  phone?: string;
  external_id?: string;
};

const TTQ_MAP: Record<string, string> = {
  AddToCart: "AddToCart",
  InitiateCheckout: "InitiateCheckout",
  Purchase: "CompletePayment",
  ViewContent: "ViewContent",
  Lead: "SubmitForm",
  Search: "Search",
  PageView: "Pageview",
};

export function trackEvent(name: EventName, data: EventPayload = {}) {
  if (typeof window === "undefined") return;
  const eventId = uuid();
  const currency = data.currency ?? "BDT";
  const value = data.value;

  // Meta Pixel
  try {
    if (window.fbq) {
      window.fbq("track", name, { ...data, currency, value }, { eventID: eventId });
    }
  } catch (e: unknown) { console.warn("fbq error", e); }

  // GA4 / Google Ads via gtag
  try {
    if (window.gtag) {
      const gaMap: Record<string, string> = {
        Purchase: "purchase",
        AddToCart: "add_to_cart",
        InitiateCheckout: "begin_checkout",
        ViewContent: "view_item",
        Search: "search",
        Lead: "generate_lead",
        PageView: "page_view",
      };
      const gaName = gaMap[name] ?? name.toLowerCase();
      window.gtag("event", gaName, {
        currency,
        value,
        transaction_id: name === "Purchase" ? eventId : undefined,
        items: data.contents?.map((c) => ({
          item_id: c.id, quantity: c.quantity, price: c.item_price,
        })),
      });
    }
  } catch (e: unknown) { console.warn("gtag error", e); }

  // TikTok Pixel
  try {
    if (window.ttq) {
      const tt = TTQ_MAP[name] ?? name;
      window.ttq.track(tt, { value, currency, contents: data.contents });
    }
  } catch (e: unknown) { console.warn("ttq error", e); }

  // GTM dataLayer
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, eventId, ...data, currency, value });
  } catch (e: unknown) { console.warn("dataLayer error", e); }

  // Meta CAPI (server-side) — fire for high-value events
  const CAPI_EVENTS: EventName[] = ["Purchase", "InitiateCheckout", "AddToCart", "Lead", "ViewContent"];
  if (CAPI_EVENTS.includes(name)) {
    const fbp = getFbp();
    const fbc = getFbc();
    sendMetaCapi({
      data: {
        event_name: name,
        event_id: eventId,
        event_source_url: window.location.href,
        user_agent: navigator.userAgent,
        value, currency,
        content_ids: data.content_ids,
        content_name: data.content_name,
        content_type: data.content_type,
        contents: data.contents,
        num_items: data.num_items,
        email: data.email,
        phone: data.phone,
        external_id: data.external_id,
        fbp, fbc,
      },
    }).catch((e) => console.warn("CAPI error", e));
  }
}

export function trackPageView() {
  trackEvent("PageView");
}

const VISITOR_ID_KEY = "fresh_feni_visitor_id_v1";
const VISIT_SESSION_KEY = "fresh_feni_visit_session_v1";
const VISIT_LANDING_KEY = "fresh_feni_visit_landing_v1";
const VISIT_REPORTED_KEY = "fresh_feni_visit_reported_v1";
let visitorReportInFlight = false;

function safeAttribution(value: string | null, maxLength: number): string {
  return (value ?? "")
    .trim()
    .replace(/[^\p{L}\p{N}._-]/gu, "")
    .slice(0, maxLength);
}

function visitorPlatform(userAgent: string) {
  const deviceType = /ipad|tablet/i.test(userAgent)
    || (/android/i.test(userAgent) && !/mobile/i.test(userAgent))
    ? "Tablet"
    : /mobile|iphone|ipod|android/i.test(userAgent)
      ? "Mobile"
      : "Desktop";

  const operatingSystem = /android/i.test(userAgent)
    ? "Android"
    : /iphone|ipad|ipod/i.test(userAgent)
      ? "iOS"
      : /windows/i.test(userAgent)
        ? "Windows"
        : /macintosh|mac os/i.test(userAgent)
          ? "macOS"
          : /cros/i.test(userAgent)
            ? "Chrome OS"
            : /linux/i.test(userAgent)
              ? "Linux"
              : "Other";

  const browser = /edg\//i.test(userAgent)
    ? "Edge"
    : /opr\//i.test(userAgent)
      ? "Opera"
      : /samsungbrowser/i.test(userAgent)
        ? "Samsung Internet"
        : /firefox\//i.test(userAgent)
          ? "Firefox"
          : /chrome\//i.test(userAgent)
            ? "Chrome"
            : /safari\//i.test(userAgent)
              ? "Safari"
              : "Other";

  return { deviceType, operatingSystem, browser };
}

type VisitorCoordinates = { latitude: number; longitude: number } | null;

function getPreciseVisitorCoordinates(): Promise<VisitorCoordinates> {
  if (!("geolocation" in navigator)) return Promise.resolve(null);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (coordinates: VisitorCoordinates) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(coordinates);
    };
    const timeoutId = window.setTimeout(() => finish(null), 8000);

    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const latitude = Number(coords.latitude.toFixed(5));
          const longitude = Number(coords.longitude.toFixed(5));
          const isValid = Number.isFinite(latitude) && Number.isFinite(longitude)
            && latitude >= -90 && latitude <= 90
            && longitude >= -180 && longitude <= 180;
          finish(isValid ? { latitude, longitude } : null);
        },
        () => finish(null),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
      );
    } catch {
      finish(null);
    }
  });
}

/** Records one privacy-minimized first-party visit for each browser tab session. */
export async function trackVisitorSession(pathname: string) {
  if (typeof window === "undefined" || visitorReportInFlight) return;

  let visitorId: string;
  let sessionId: string;
  let landingPath: string;
  try {
    if (window.sessionStorage.getItem(VISIT_REPORTED_KEY) === "1") return;

    visitorId = window.localStorage.getItem(VISITOR_ID_KEY) ?? "";
    if (!visitorId) {
      visitorId = uuid();
      window.localStorage.setItem(VISITOR_ID_KEY, visitorId);
    }

    sessionId = window.sessionStorage.getItem(VISIT_SESSION_KEY) ?? "";
    if (!sessionId) {
      sessionId = uuid();
      window.sessionStorage.setItem(VISIT_SESSION_KEY, sessionId);
    }

    landingPath = window.sessionStorage.getItem(VISIT_LANDING_KEY) ?? "";
    if (!landingPath) {
      landingPath = pathname.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 500) || "/";
      window.sessionStorage.setItem(VISIT_LANDING_KEY, landingPath);
    }
  } catch {
    return;
  }

  visitorReportInFlight = true;
  const { deviceType, operatingSystem, browser } = visitorPlatform(navigator.userAgent);
  let referrerHost = "";
  try {
    referrerHost = document.referrer ? new URL(document.referrer).hostname.slice(0, 255) : "";
  } catch {
    referrerHost = "";
  }

  const url = new URL(window.location.href);
  const utmSource = safeAttribution(url.searchParams.get("utm_source"), 120);
  const utmMedium = safeAttribution(url.searchParams.get("utm_medium"), 120);
  const trafficSource = (utmSource || referrerHost || "direct").slice(0, 80);
  const [location, coordinates] = await Promise.all([
    getVisitorLocation().catch(() => ({ city: null, country: null })),
    getPreciseVisitorCoordinates(),
  ]);

  try {
    const { error } = await supabase.from("visitor_reports").insert({
      visitor_id: visitorId,
      session_id: sessionId,
      device_type: deviceType,
      operating_system: operatingSystem,
      browser,
      traffic_source: trafficSource,
      referrer_host: referrerHost,
      landing_path: landingPath,
      city: location.city,
      country: location.country,
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      utm_source: utmSource,
      utm_medium: utmMedium,
    });
    if (error) return;
    window.sessionStorage.setItem(VISIT_REPORTED_KEY, "1");
  } catch {
    // A later route change may retry; no visitor data is written to console logs.
  } finally {
    visitorReportInFlight = false;
  }
}