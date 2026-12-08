import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings, type SiteSettings, type HomeSection, type HomeSectionType, type HeaderMenu, type CustomField, type CustomFieldType, type ProductCard as ProductCardSettings } from "@/hooks/useSiteSettings";
import { ProductCard, type ProductCardData } from "@/components/ProductCard";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Loader2, Plus, RefreshCw, Save, Search, Trash2, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { ImageInput } from "@/components/ImageInput";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "সাইট সেটিংস — FreshFeni অ্যাডমিন" },
      { name: "description", content: "FreshFeni সাইট সেটিংস ও ভিজিটর রিপোর্ট পরিচালনা।" },
      { property: "og:title", content: "সাইট সেটিংস — FreshFeni অ্যাডমিন" },
      { property: "og:description", content: "FreshFeni সাইট সেটিংস ও ভিজিটর রিপোর্ট পরিচালনা।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

type TabKey = "brand" | "seo" | "header_footer" | "home_sections" | "tracking" | "checkout" | "product_card" | "reports";

const TABS: { key: TabKey; label: string }[] = [
  { key: "brand", label: "ব্র্যান্ড" },
  { key: "seo", label: "SEO / মেটা" },
  { key: "header_footer", label: "হেডার / ফুটার" },
  { key: "home_sections", label: "হোম সেকশন" },
  { key: "product_card", label: "প্রোডাক্ট কার্ড" },
  { key: "tracking", label: "ট্র্যাকিং / পিক্সেল" },
  { key: "reports", label: "ভিজিটর রিপোর্ট" },
  { key: "checkout", label: "চেকআউট" },
];

function SettingsPage() {
  const { data, isLoading } = useSiteSettings();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>("brand");
  const [draft, setDraft] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setDraft(JSON.parse(JSON.stringify(data))); }, [data]);

  if (isLoading || !draft) {
    return <div className="grid place-items-center h-64"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  }

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const saveTab = async () => {
    if (!draft || tab === "reports") return;
    setSaving(true);
    const keys = tab === "header_footer"
      ? ["topbar", "header_menu", "footer"]
      : tab === "checkout"
      ? ["checkout", "delivery"]
      : [tab];
    const rows = keys.map((k) => ({ key: k, value: (draft as any)[k] }));
    if (tab === "tracking") {
      // Keep the CAPI access token out of the publicly readable row.
      const { meta_capi_token, ...publicTracking } = (draft as any).tracking ?? {};
      rows[0] = { key: "tracking", value: publicTracking };
      rows.push({ key: "tracking_secret", value: { meta_capi_token: meta_capi_token ?? "" } });
    }
    if (tab === "home_sections") {
      rows.push({ key: "home_sections_migration_v1", value: true });
    }
    const { error } = await (supabase as any)
      .from("site_settings")
      .upsert(rows, { onConflict: "key" });
    setSaving(false);
    if (error) return toast.error("সেভ ব্যর্থ: " + error.message);
    toast.success("সেভ হয়েছে");
    qc.invalidateQueries({ queryKey: ["site_settings"] });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--leaf-deep)]">সাইট সেটিংস</h1>
        <p className="text-sm text-muted-foreground mt-1">সাইটের নাম, লোগো, SEO, হিরো, অফার — সব এখান থেকে কাস্টমাইজ করুন</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <Button key={t.key} type="button" variant={tab === t.key ? "default" : "outline"}
            onClick={() => setTab(t.key)} className="h-auto rounded-full px-4 py-2 text-sm">
            {t.label}
          </Button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-3xl p-5 md:p-7 space-y-5">
        {tab === "brand" && <BrandTab v={draft.brand} on={(v) => update("brand", v)} />}
        {tab === "seo" && <SeoTab v={draft.seo} on={(v) => update("seo", v)} />}
        {tab === "header_footer" && (
          <HeaderFooterTab
            topbar={draft.topbar}
            onTopbar={(v) => update("topbar", v)}
            menu={draft.header_menu}
            onMenu={(v) => update("header_menu", v)}
            footer={draft.footer}
            onFooter={(v) => update("footer", v)}
          />
        )}
        {tab === "home_sections" && (
          <HomeSectionsTab v={draft.home_sections} on={(v) => update("home_sections", v)} />
        )}
        {tab === "product_card" && (
          <ProductCardTab v={draft.product_card} on={(v) => update("product_card", v)} />
        )}
        {tab === "tracking" && <TrackingTab v={draft.tracking} on={(v) => update("tracking", v)} />}
        {tab === "reports" && <VisitorReportsTab />}
        {tab === "checkout" && (
          <CheckoutTab
            v={draft.checkout}
            on={(v) => update("checkout", v)}
            delivery={draft.delivery}
            onDelivery={(v) => update("delivery", v)}
          />
        )}

        {tab !== "reports" && (
          <div className="pt-3 flex justify-end">
            <Button onClick={saveTab} disabled={saving} className="h-11 rounded-full px-6 font-semibold">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              সেভ করুন
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

const REPORT_PAGE_SIZE = 20;
type VisitorReport = Tables<"visitor_reports">;

function VisitorReportsTab() {
  const [reports, setReports] = useState<VisitorReport[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / REPORT_PAGE_SIZE));

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      const loadReports = async () => {
        setLoading(true);
        setError(false);
        const safeSearch = search.trim()
          .replace(/[^\p{L}\p{N} _./:-]/gu, "")
          .replace(/\s+/g, " ")
          .slice(0, 80)
          .trim();
        let query = supabase
          .from("visitor_reports")
          .select("*", { count: "exact" })
          .order("created_at", { ascending: false });

        if (safeSearch) {
          const filters = [
            "traffic_source",
            "referrer_host",
            "city",
            "country",
            "device_type",
            "operating_system",
            "browser",
            "landing_path",
          ].map((column) => `${column}.ilike.%${safeSearch}%`);
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeSearch)) {
            filters.push(`visitor_id.eq.${safeSearch}`);
          }
          query = query.or(filters.join(","));
        }

        const { data: rows, count, error: fetchError } = await query.range(
          (page - 1) * REPORT_PAGE_SIZE,
          page * REPORT_PAGE_SIZE - 1,
        );
        if (!active) return;
        setReports(rows ?? []);
        setTotal(count ?? 0);
        setError(Boolean(fetchError));
        setLoading(false);
      };
      void loadReports();
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, refreshKey, search]);

  return (
    <section className="space-y-4" aria-label="ভিজিটর রিপোর্ট">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-foreground">ভিজিটর রিপোর্ট</h2>
        <div className="flex gap-2 sm:w-[min(100%,28rem)]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="আইডি, উৎস, লোকেশন বা পৃষ্ঠা খুঁজুন"
              aria-label="ভিজিটর রিপোর্ট খুঁজুন"
              className="pl-9"
            />
          </div>
          <Button type="button" variant="outline" size="icon" aria-label="রিপোর্ট রিফ্রেশ করুন"
            onClick={() => setRefreshKey((value) => value + 1)}>
            <RefreshCw className="size-4" />
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-6">
          <p className="text-sm text-destructive">রিপোর্ট লোড করা যায়নি। অ্যাডমিন অ্যাক্সেস যাচাই করে আবার চেষ্টা করুন।</p>
          <Button type="button" variant="outline" onClick={() => setRefreshKey((value) => value + 1)}>আবার চেষ্টা করুন</Button>
        </div>
      ) : loading ? (
        <div className="grid min-h-40 place-items-center border-t border-border">
          <Loader2 className="size-6 animate-spin text-primary" aria-label="রিপোর্ট লোড হচ্ছে" />
        </div>
      ) : reports.length === 0 ? (
        <div className="grid min-h-40 place-items-center border-t border-border text-sm text-muted-foreground">
          কোনো রিপোর্ট পাওয়া যায়নি
        </div>
      ) : (
        <>
          <Table className="min-w-[1100px]">
            <TableHeader>
              <TableRow>
                <TableHead>ভিজিটর আইডি</TableHead>
                <TableHead>উৎস / রেফারার</TableHead>
                <TableHead>ডিভাইস / সিস্টেম</TableHead>
                <TableHead>ব্রাউজার</TableHead>
                <TableHead>লোকেশন</TableHead>
                <TableHead>প্রবেশ পৃষ্ঠা</TableHead>
                <TableHead>সময়</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="font-mono text-xs" title={report.visitor_id}>{report.visitor_id}</TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{report.traffic_source}</div>
                    {report.referrer_host && <div className="text-xs text-muted-foreground">{report.referrer_host}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">{report.device_type}</div>
                    <div className="text-xs text-muted-foreground">{report.operating_system}</div>
                  </TableCell>
                  <TableCell>{report.browser}</TableCell>
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {[report.city, report.country].filter((value): value is string => Boolean(value)).join(", ") || "অজানা"}
                    </div>
                    {report.latitude !== null && report.longitude !== null ? (
                      <div className="text-xs text-muted-foreground">
                        {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground">সঠিক অবস্থান পাওয়া যায়নি</div>
                    )}
                  </TableCell>
                  <TableCell className="max-w-52 truncate" title={report.landing_path}>{report.landing_path}</TableCell>
                  <TableCell className="whitespace-nowrap">{new Date(report.created_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">মোট {total.toLocaleString("bn-BD")}টি · পৃষ্ঠা {page.toLocaleString("bn-BD")} / {totalPages.toLocaleString("bn-BD")}</p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="icon" aria-label="আগের পৃষ্ঠা"
                disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                <ChevronLeft />
              </Button>
              <Button type="button" variant="outline" size="icon" aria-label="পরের পৃষ্ঠা"
                disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>
                <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function CheckoutTab({ v, on, delivery, onDelivery }: {
  v: SiteSettings["checkout"];
  on: (v: SiteSettings["checkout"]) => void;
  delivery: SiteSettings["delivery"];
  onDelivery: (v: SiteSettings["delivery"]) => void;
}) {
  const f = <K extends keyof SiteSettings["checkout"]>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => on({ ...v, [k]: e.target.value });
  const fields: CustomField[] = v.custom_fields ?? [];
  const setFields = (next: CustomField[]) => on({ ...v, custom_fields: next });
  const addField = () =>
    setFields([...fields, { id: crypto.randomUUID(), label_bn: "নতুন ফিল্ড", placeholder_bn: "", type: "text", required: false }]);
  const updField = (i: number, patch: Partial<CustomField>) =>
    setFields(fields.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const delField = (i: number) => setFields(fields.filter((_, idx) => idx !== i));
  const moveField = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= fields.length) return;
    const n = [...fields];
    [n[i], n[j]] = [n[j], n[i]];
    setFields(n);
  };
  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">চেকআউট পপআপের প্রতিটি লেখা/লেবেল/বাটন এখান থেকে কাস্টমাইজ করুন।</p>

      <Section title="ডেলিভারি চার্জ">
        <DeliveryTab v={delivery} on={onDelivery} />
      </Section>

      <Section title="হেডিং ও সেকশন">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="পপআপ টাইটেল"><input className={inputCls} value={v.title_bn} onChange={f("title_bn")} /></Field>
          <Field label="ডেলিভারি এলাকা সেকশন টাইটেল"><input className={inputCls} value={v.delivery_section_title_bn} onChange={f("delivery_section_title_bn")} /></Field>
        </div>
      </Section>

      <Section title="সামারি লেবেল">
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="সাবটোটাল লেবেল"><input className={inputCls} value={v.summary_subtotal_bn} onChange={f("summary_subtotal_bn")} /></Field>
          <Field label="ডেলিভারি লেবেল"><input className={inputCls} value={v.summary_delivery_bn} onChange={f("summary_delivery_bn")} /></Field>
          <Field label="মোট লেবেল"><input className={inputCls} value={v.summary_total_bn} onChange={f("summary_total_bn")} /></Field>
        </div>
      </Section>

      <Section title="কাস্টমার ফর্ম">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="নাম — লেবেল"><input className={inputCls} value={v.name_label_bn} onChange={f("name_label_bn")} /></Field>
          <Field label="নাম — প্লেসহোল্ডার"><input className={inputCls} value={v.name_placeholder_bn} onChange={f("name_placeholder_bn")} /></Field>
          <Field label="ফোন — লেবেল"><input className={inputCls} value={v.phone_label_bn} onChange={f("phone_label_bn")} /></Field>
          <Field label="ফোন — প্লেসহোল্ডার"><input className={inputCls} value={v.phone_placeholder_bn} onChange={f("phone_placeholder_bn")} /></Field>
          <Field label="ঠিকানা — লেবেল"><input className={inputCls} value={v.address_label_bn} onChange={f("address_label_bn")} /></Field>
          <Field label="ঠিকানা — প্লেসহোল্ডার"><input className={inputCls} value={v.address_placeholder_bn} onChange={f("address_placeholder_bn")} /></Field>
        </div>
      </Section>

      <Section title="বাটন ও বার্তা">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="অর্ডার বাটন টেক্সট" hint="মোট দাম শেষে অটো যোগ হবে"><input className={inputCls} value={v.submit_btn_bn} onChange={f("submit_btn_bn")} /></Field>
          <Field label="অর্ডার সাবমিট হচ্ছে — টেক্সট"><input className={inputCls} value={v.placing_btn_bn} onChange={f("placing_btn_bn")} /></Field>
          <Field label="ভ্যালিডেশন এরর (ফাঁকা ফিল্ড)"><input className={inputCls} value={v.validation_required_bn} onChange={f("validation_required_bn")} /></Field>
        </div>
      </Section>

      <Section title="অর্ডার সফল স্ক্রিন">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="সফল টাইটেল"><input className={inputCls} value={v.success_title_bn} onChange={f("success_title_bn")} /></Field>
          <Field label="বন্ধ বাটন টেক্সট"><input className={inputCls} value={v.success_close_bn} onChange={f("success_close_bn")} /></Field>
        </div>
        <Field label="সফল বার্তা"><textarea className={areaCls} value={v.success_message_bn} onChange={f("success_message_bn")} /></Field>
      </Section>

      <Section
        title="কাস্টম ফিল্ড"
        right={
          <button onClick={addField} className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-primary text-primary-foreground text-sm font-semibold">
            <Plus className="size-4" /> ফিল্ড যোগ
          </button>
        }
      >
        <p className="text-xs text-muted-foreground">এখানে যোগ করা ফিল্ডগুলো চেকআউট ফর্মে দেখা যাবে এবং অর্ডারের ঠিকানার সাথে যুক্ত হবে।</p>
        {fields.length === 0 && <p className="text-xs text-muted-foreground italic">কোনো কাস্টম ফিল্ড যোগ করা হয়নি।</p>}
        <div className="space-y-3">
          {fields.map((cf, i) => (
            <div key={cf.id} className="border border-border rounded-2xl p-3 space-y-3 bg-secondary/30">
              <div className="grid md:grid-cols-2 gap-3">
                <Field label="লেবেল"><input className={inputCls} value={cf.label_bn} onChange={(e) => updField(i, { label_bn: e.target.value })} /></Field>
                <Field label="প্লেসহোল্ডার"><input className={inputCls} value={cf.placeholder_bn} onChange={(e) => updField(i, { placeholder_bn: e.target.value })} /></Field>
                <Field label="টাইপ">
                  <select className={inputCls} value={cf.type} onChange={(e) => updField(i, { type: e.target.value as CustomFieldType })}>
                    <option value="text">টেক্সট</option>
                    <option value="textarea">বড় টেক্সট</option>
                    <option value="tel">ফোন</option>
                    <option value="number">সংখ্যা</option>
                    <option value="email">ইমেইল</option>
                  </select>
                </Field>
                <div className="flex items-end gap-3">
                  <label className="inline-flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={cf.required} onChange={(e) => updField(i, { required: e.target.checked })} className="size-4 accent-primary" />
                    আবশ্যিক
                  </label>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => moveField(i, -1)} className="h-8 px-3 rounded-full border border-border text-xs">↑</button>
                <button onClick={() => moveField(i, 1)} className="h-8 px-3 rounded-full border border-border text-xs">↓</button>
                <button onClick={() => delField(i)} className="h-8 px-3 rounded-full border border-border text-xs inline-flex items-center gap-1 text-[var(--chili)]">
                  <Trash2 className="size-3.5" /> মুছুন
                </button>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

const PRODUCT_PRESETS: { key: string; label: string; emoji: string; desc: string; patch: Record<string, any> }[] = [
  { key: "weekly_deal", label: "সাপ্তাহিক ডিল", emoji: "📅", desc: "এই সপ্তাহের ছাড়ের পণ্য", patch: { title_bn: "সাপ্তাহিক ডিল", sort: "discount", only_discount: true } },
  { key: "hot_deal", label: "হট ডিল", emoji: "🔥", desc: "সবচেয়ে বেশি ছাড়", patch: { title_bn: "হট ডিল 🔥", sort: "discount", only_discount: true, display: "marquee" } },
  { key: "flash_sale", label: "ফ্ল্যাশ সেল", emoji: "⚡", desc: "সীমিত সময়ের অফার", patch: { title_bn: "ফ্ল্যাশ সেল", sort: "discount", only_discount: true } },
  { key: "new_arrival", label: "নতুন পণ্য", emoji: "🆕", desc: "সর্বশেষ যোগ হওয়া পণ্য", patch: { title_bn: "নতুন এসেছে", sort: "newest" } },
  { key: "best_seller", label: "বেস্ট সেলার", emoji: "🏆", desc: "জনপ্রিয় / বেশি রিভিউ", patch: { title_bn: "বেস্ট সেলার", sort: "popular" } },
  { key: "budget", label: "কম দামে সেরা", emoji: "💰", desc: "দাম কম থেকে বেশি", patch: { title_bn: "কম দামে সেরা", sort: "price_asc" } },
  { key: "premium", label: "প্রিমিয়াম পণ্য", emoji: "💎", desc: "দাম বেশি থেকে কম", patch: { title_bn: "প্রিমিয়াম কালেকশন", sort: "price_desc" } },
  { key: "category_pick", label: "ক্যাটাগরি ভিত্তিক", emoji: "🗂️", desc: "নির্দিষ্ট ক্যাটাগরির পণ্য", patch: { title_bn: "ক্যাটাগরি পণ্য" } },
  { key: "brand_pick", label: "ব্র্যান্ড ভিত্তিক", emoji: "🏷️", desc: "নির্দিষ্ট ব্র্যান্ডের পণ্য", patch: { title_bn: "ব্র্যান্ড পণ্য" } },
  { key: "custom", label: "কাস্টম পণ্য সেকশন", emoji: "🛒", desc: "সব নিজে সাজান", patch: { title_bn: "নতুন পণ্য সেকশন" } },
];

const OTHER_TYPES: { type: HomeSectionType; label: string; emoji: string; desc: string }[] = [
  { type: "deal", label: "কাউন্টডাউন ডিল", emoji: "⏰", desc: "টাইমার + ট্যাব + সাইড ব্যানার" },
  { type: "hero", label: "হিরো স্লাইডার", emoji: "🖼️", desc: "বড় স্লাইডার + পাশের অফার কার্ড" },
  { type: "category", label: "ক্যাটাগরি সেকশন", emoji: "📂", desc: "Grid, slide বা carousel — সব সাজান" },
  { type: "category_tiles", label: "ক্যাটাগরি টাইল", emoji: "🧩", desc: "নিজের ছবি ও লিংক দিয়ে টাইল" },
  { type: "brand", label: "ব্র্যান্ড স্লাইডার", emoji: "🏢", desc: "সব ব্র্যান্ডের লোগো" },
  { type: "banner", label: "একক ব্যানার", emoji: "🪧", desc: "চওড়া একটি ব্যানার" },
  { type: "banner_grid", label: "ব্যানার গ্রিড", emoji: "🔲", desc: "একাধিক ব্যানার পাশাপাশি" },
  { type: "offer", label: "কুপন অফার", emoji: "🎟️", desc: "কুপন কোড সহ অফার বক্স" },
  { type: "feature", label: "সুবিধা / ট্রাস্ট", emoji: "✅", desc: "দ্রুত ডেলিভারি, আসল পণ্য ইত্যাদি" },
];

const TYPE_LABEL: Record<HomeSectionType, string> = {
  hero: "হিরো", category: "ক্যাটাগরি", category_tiles: "ক্যাটাগরি টাইল", product: "পণ্য", offer: "অফার", banner: "ব্যানার",
  banner_grid: "ব্যানার গ্রিড", feature: "সুবিধা", brand: "ব্র্যান্ড", deal: "কাউন্টডাউন ডিল",
};
const TYPE_EMOJI: Record<HomeSectionType, string> = {
  hero: "🖼️", category: "📂", category_tiles: "🧩", product: "🛒", offer: "🎟️", banner: "🪧",
  banner_grid: "🔲", feature: "✅", brand: "🏢", deal: "⏰",
};

function sectionTitle(s: HomeSection): string {
  const t = (s as any).title_bn || (s as any).caption_bn || (s as any).label_bn || "";
  return t || "(শিরোনাম নেই)";
}
function sectionLabel(s: HomeSection): string {
  if (s.type === "product") {
    const p = PRODUCT_PRESETS.find((x) => x.key === s.preset);
    return p ? p.label : "পণ্য সেকশন";
  }
  return TYPE_LABEL[s.type];
}

function makeSection(type: HomeSectionType, presetPatch?: Record<string, any>, presetKey?: string): HomeSection {
  const id = crypto.randomUUID();
  switch (type) {
    case "hero": return { id, enabled: true, type, badge_bn: "", title_bn: "", title_highlight_bn: "", title_suffix_bn: "", subtitle_bn: "", cta_primary_bn: "অর্ডার করুন", cta_primary_enabled: true, cta_secondary_bn: "দেখুন", cta_secondary_enabled: true, image_url: "", images: [] };
    case "category": return { id, enabled: true, type, title_bn: "জনপ্রিয় ক্যাটাগরি", subtitle_bn: "", display: "carousel", mobile_columns: 2, desktop_columns: 5, mobile_rows: 1, desktop_rows: 1, limit: 12, category_ids: [] };
    case "category_tiles": return { id, enabled: true, type, title_bn: "", columns: 5, items: [{ image_url: "", label_bn: "", link: "" }] };
    case "product": return { id, enabled: true, type, title_bn: "নতুন পণ্য সেকশন", subtitle_bn: "", category_id: "", category_ids: [], brand_ids: [], limit: 10, display: "slider", rows: 1, columns: 5, sort: "newest", preset: presetKey, ...(presetPatch ?? {}) } as HomeSection;
    case "offer": return { id, enabled: true, type, label_bn: "অফার", title_bn: "", subtitle_bn: "", coupon_code: "", min_order_bn: "", cta_bn: "অর্ডার করুন" };
    case "banner_grid": return { id, enabled: true, type, title_bn: "", columns: 3, items: [{ image_url: "", link: "" }] };
    case "feature": return { id, enabled: true, type, items: [{ image_url: "", title_bn: "দ্রুত ডেলিভারি", subtitle_bn: "৬০ মিনিটে পৌঁছে যাবে" }] };
    case "brand": return { id, enabled: true, type, title_bn: "জনপ্রিয় ব্র্যান্ড", subtitle_bn: "আপনার পছন্দের ব্র্যান্ড বেছে নিন", show_all_link: true };
    case "deal": return { id, enabled: true, type, title_bn: "HAPPY HOUR!!!", side_image_url: "", side_link: "", side_position: "left", countdown_enabled: true, end_at: "", daily_reset: true, tabs: [], limit: 12, bg_color: "" };
    default: return { id, enabled: true, type: "banner", image_url: "", link: "", caption_bn: "" };
  }
}

function HomeSectionsTab({ v, on }: {
  v: HomeSection[];
  on: (v: HomeSection[]) => void;
}) {
  const { data: cats = [] } = useQuery({
    queryKey: ["categories", "admin-options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id,name_bn").order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: brands = [] } = useQuery({
    queryKey: ["brands", "admin-options"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("brands").select("id,name_bn").order("name_bn");
      if (error) throw error;
      return (data ?? []) as { id: string; name_bn: string }[];
    },
  });
  const { data: subcategories = [] } = useQuery({
    queryKey: ["subcategories", "admin-options"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subcategories")
        .select("id,name_bn,category_id")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("");

  const setItem = (i: number, patch: Partial<HomeSection>) =>
    on(v.map((s, idx) => (idx === i ? ({ ...s, ...patch } as HomeSection) : s)));
  const add = (sec: HomeSection) => { on([...v, sec]); setOpenId(sec.id); setAdding(false); };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= v.length) return;
    const n = [...v]; [n[i], n[j]] = [n[j], n[i]]; on(n);
  };
  const duplicate = (i: number) => {
    const copy = { ...JSON.parse(JSON.stringify(v[i])), id: crypto.randomUUID() } as HomeSection;
    const n = [...v]; n.splice(i + 1, 0, copy); on(n); setOpenId(copy.id);
  };
  const remove = (i: number) => {
    if (!confirm(`"${sectionTitle(v[i])}" সেকশনটি মুছে ফেলবেন?`)) return;
    on(v.filter((_, j) => j !== i));
  };
  const activeCount = v.filter((s) => s.enabled).length;
  const q = filter.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3">
        <div className="mr-auto">
          <h2 className="text-base font-bold text-[var(--leaf-deep)]">হোম পেজ সেকশন</h2>
          <p className="text-xs text-muted-foreground">মোট {v.length}টি · চালু {activeCount}টি · উপর থেকে নিচে যে ক্রমে আছে, হোম পেজে সেভাবেই দেখাবে</p>
        </div>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="সেকশন খুঁজুন…" className="h-10 px-3 rounded-xl bg-secondary text-sm outline-none w-44" />
        <button type="button" onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="size-4" /> নতুন সেকশন
        </button>
      </div>

      {v.length === 0 && (
        <div className="text-center py-10 rounded-2xl border border-dashed border-border">
          <p className="text-sm text-muted-foreground mb-3">কোনো সেকশন নেই</p>
          <button type="button" onClick={() => setAdding(true)} className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">প্রথম সেকশন যোগ করুন</button>
        </div>
      )}

      <div className="space-y-2">
        {v.map((s, i) => {
          if (q && !(sectionTitle(s) + sectionLabel(s)).toLowerCase().includes(q)) return null;
          const open = openId === s.id;
          return (
            <div key={s.id} className={`rounded-2xl border bg-card overflow-hidden ${open ? "border-primary shadow-sm" : "border-border"} ${s.enabled ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2 p-2.5">
                <div className="flex flex-col">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="h-5 w-7 text-xs rounded hover:bg-secondary disabled:opacity-30" aria-label="উপরে">▲</button>
                  <button type="button" disabled={i === v.length - 1} onClick={() => move(i, 1)} className="h-5 w-7 text-xs rounded hover:bg-secondary disabled:opacity-30" aria-label="নিচে">▼</button>
                </div>
                <span className="size-6 shrink-0 rounded-full bg-secondary text-[11px] font-bold grid place-items-center">{i + 1}</span>
                <span className="text-xl shrink-0">{TYPE_EMOJI[s.type]}</span>
                <button type="button" onClick={() => setOpenId(open ? null : s.id)} className="flex-1 min-w-0 text-left">
                  <div className="text-sm font-semibold truncate">{sectionTitle(s)}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {sectionLabel(s)}
                    {s.type === "product" && ` · ${s.display === "grid" ? "গ্রিড" : s.display === "marquee" ? "অটো মার্কি" : "স্লাইডার"} · ${s.rows ?? 1} লাইন × ${s.columns ?? 5}টি`}
                  </div>
                </button>
                <label className="relative inline-flex items-center cursor-pointer shrink-0" title="চালু/বন্ধ">
                  <input type="checkbox" className="sr-only peer" checked={s.enabled} onChange={(e) => setItem(i, { enabled: e.target.checked })} />
                  <span className="w-9 h-5 rounded-full bg-muted peer-checked:bg-primary transition-colors" />
                  <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-card shadow transition-transform peer-checked:translate-x-4" />
                </label>
                <button type="button" onClick={() => setOpenId(open ? null : s.id)} className="h-8 px-3 rounded-lg bg-secondary text-xs font-semibold shrink-0">{open ? "বন্ধ" : "এডিট"}</button>
                <button type="button" onClick={() => duplicate(i)} className="h-8 px-2 rounded-lg bg-secondary text-xs shrink-0" title="কপি">⧉</button>
                <button type="button" onClick={() => remove(i)} className="size-8 rounded-lg bg-destructive/10 text-destructive grid place-items-center shrink-0" title="মুছুন"><Trash2 className="size-3.5" /></button>
              </div>
              {open && (
                <div className="border-t border-border p-3 bg-secondary/20">
                  <SectionEditor
                    section={s}
                    setItem={(p) => setItem(i, p)}
                    cats={cats as { id: string; name_bn: string }[]}
                    subcategories={subcategories as { id: string; name_bn: string; category_id: string | null }[]}
                    brands={brands}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 bg-foreground/40 grid place-items-center p-4" onClick={() => setAdding(false)}>
          <div className="bg-card rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-5 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--leaf-deep)]">কোন ধরনের সেকশন যোগ করবেন?</h3>
              <button type="button" onClick={() => setAdding(false)} className="size-8 rounded-lg bg-secondary">✕</button>
            </div>
            <div>
              <h4 className="text-sm font-bold mb-2">🛒 পণ্য সেকশন</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {PRODUCT_PRESETS.map((p) => (
                  <button key={p.key} type="button" onClick={() => add(makeSection("product", p.patch, p.key))}
                    className="text-left rounded-xl border border-border p-3 hover:border-primary hover:bg-secondary/50 transition">
                    <div className="text-xl">{p.emoji}</div>
                    <div className="text-sm font-semibold mt-1">{p.label}</div>
                    <div className="text-[11px] text-muted-foreground">{p.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold mb-2">🎨 অন্যান্য সেকশন</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {OTHER_TYPES.map((t) => (
                  <button key={t.type} type="button" onClick={() => add(makeSection(t.type))}
                    className="text-left rounded-xl border border-border p-3 hover:border-primary hover:bg-secondary/50 transition">
                    <div className="text-xl">{t.emoji}</div>
                    <div className="text-sm font-semibold mt-1">{t.label}</div>
                    <div className="text-[11px] text-muted-foreground">{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MultiPick({ label, options, value, onChange, emptyText }: {
  label: string;
  options: { id: string; name_bn: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  emptyText: string;
}) {
  const [q, setQ] = useState("");
  const list = options.filter((o) => o.name_bn?.toLowerCase().includes(q.toLowerCase()));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-[11px] text-muted-foreground">{value.length ? `${value.length}টি বাছাই` : emptyText}</span>
      </div>
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="খুঁজুন…" className="flex-1 h-9 px-3 rounded-lg bg-secondary text-sm outline-none" />
        {value.length > 0 && <button type="button" onClick={() => onChange([])} className="h-9 px-3 rounded-lg bg-secondary text-xs">সব মুছুন</button>}
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
        {list.map((o) => {
          const on = value.includes(o.id);
          return (
            <button key={o.id} type="button" onClick={() => toggle(o.id)}
              className={`h-7 px-2.5 rounded-full text-xs border ${on ? "bg-primary text-primary-foreground border-primary" : "bg-secondary border-transparent"}`}>
              {on ? "✓ " : ""}{o.name_bn}
            </button>
          );
        })}
        {list.length === 0 && <span className="text-xs text-muted-foreground">কিছু পাওয়া যায়নি</span>}
      </div>
    </div>
  );
}

type HomeProductOption = {
  id: string;
  name_bn: string;
  price: number;
  unit: string;
  is_active: boolean;
};

function OrderedProductPicker({ value, onChange }: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const term = search.trim();
  const { data: results = [], isFetching, isError } = useQuery({
    queryKey: ["home-section-product-search", term],
    queryFn: async (): Promise<HomeProductOption[]> => {
      let query = (supabase as any)
        .from("products")
        .select("id,name_bn,price,unit,is_active")
        .eq("is_active", true);
      if (term) query = query.ilike("name_bn", `%${term}%`);
      const { data, error } = await query.order("name_bn").limit(40);
      if (error) throw error;
      return (data ?? []) as HomeProductOption[];
    },
    staleTime: 30_000,
  });
  const { data: selectedProducts = [], isError: selectedError } = useQuery({
    queryKey: ["home-section-selected-products", value],
    queryFn: async (): Promise<HomeProductOption[]> => {
      const { data, error } = await (supabase as any)
        .from("products")
        .select("id,name_bn,price,unit,is_active")
        .in("id", value);
      if (error) throw error;
      return (data ?? []) as HomeProductOption[];
    },
    enabled: value.length > 0,
  });
  const selectedById = new Map(selectedProducts.map((product) => [product.id, product]));
  const available = results.filter((product) => !value.includes(product.id));

  const move = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= value.length) return;
    const next = [...value];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-3">
      <div>
        <div className="text-sm font-semibold">হোম সেকশনে দেখানোর পণ্য</div>
        <p className="text-[11px] text-muted-foreground">যে ক্রমে যোগ করবেন, হোম পেজে সেই ক্রমেই দেখাবে।</p>
      </div>
      <input
        className={inputCls}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="পণ্যের নাম লিখে খুঁজুন…"
        aria-label="পণ্য খুঁজুন"
      />
      <div className="max-h-44 overflow-y-auto rounded-lg border border-border divide-y divide-border">
        {isFetching && <div className="p-3 text-xs text-muted-foreground">পণ্য খোঁজা হচ্ছে…</div>}
        {isError && <div className="p-3 text-xs text-destructive">পণ্যের তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।</div>}
        {!isFetching && !isError && available.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => onChange([...value, product.id])}
            className="w-full p-2.5 text-left flex items-center justify-between gap-3 hover:bg-secondary/70"
          >
            <span className="text-sm truncate">{product.name_bn}</span>
            <span className="text-xs text-muted-foreground shrink-0">৳{product.price} / {product.unit} ＋</span>
          </button>
        ))}
        {!isFetching && !isError && available.length === 0 && (
          <div className="p-3 text-xs text-muted-foreground">
            {term ? "এই নামে কোনো পণ্য পাওয়া যায়নি" : "আরও পণ্য খুঁজতে নাম লিখুন"}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-semibold">বাছাই করা পণ্য ({value.length})</div>
        {selectedError && <p className="text-xs text-destructive">বাছাই করা পণ্যের তথ্য লোড করা যায়নি।</p>}
        {value.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">এখনও কোনো পণ্য বাছাই করা হয়নি।</p>
        ) : (
          value.map((id, index) => {
            const product = selectedById.get(id);
            return (
              <div key={`${id}-${index}`} className="flex items-center gap-2 rounded-lg border border-border bg-background p-2">
                <span className="size-6 shrink-0 rounded-full bg-secondary text-[11px] font-bold grid place-items-center">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{product?.name_bn ?? "পণ্যের তথ্য লোড হচ্ছে…"}</div>
                  {product && (
                    <div className="text-[11px] text-muted-foreground">
                      ৳{product.price} / {product.unit}{!product.is_active && " · পণ্যটি বন্ধ"}
                    </div>
                  )}
                </div>
                <button type="button" disabled={index === 0} onClick={() => move(index, -1)} className="size-7 rounded bg-secondary disabled:opacity-40" aria-label="এক ধাপ উপরে">↑</button>
                <button type="button" disabled={index === value.length - 1} onClick={() => move(index, 1)} className="size-7 rounded bg-secondary disabled:opacity-40" aria-label="এক ধাপ নিচে">↓</button>
                <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} className="size-7 rounded bg-destructive/10 text-destructive" aria-label={`${product?.name_bn ?? "পণ্য"} সরান`}>×</button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

type HomeProductSource = { kind: "category" | "subcategory"; id: string; count: number };

function OrderedProductSources({ value, categories, subcategories, onChange }: {
  value: HomeProductSource[];
  categories: { id: string; name_bn: string }[];
  subcategories: { id: string; name_bn: string; category_id: string | null }[];
  onChange: (value: HomeProductSource[]) => void;
}) {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name_bn]));
  const optionsFor = (kind: HomeProductSource["kind"]): { id: string; name_bn: string; category_id?: string | null }[] =>
    kind === "category" ? categories : subcategories;
  const add = () => {
    const kind = subcategories.length > 0 ? "subcategory" : "category";
    const options = optionsFor(kind);
    onChange([...value, { kind, id: options[0]?.id ?? "", count: 2 }]);
  };
  const update = (index: number, patch: Partial<HomeProductSource>) =>
    onChange(value.map((source, i) => i === index ? { ...source, ...patch } : source));
  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));
  const move = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= value.length) return;
    const next = [...value];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">পণ্য আসার উৎস ও সংখ্যা</div>
          <p className="text-[11px] text-muted-foreground">উপর থেকে নিচের ক্রমে উৎসগুলো থেকে পণ্য যোগ হবে; একই পণ্য দ্বিতীয়বার আসবে না।</p>
        </div>
        <button type="button" onClick={add} className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shrink-0">＋ উৎস</button>
      </div>
      {value.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">এক বা একাধিক ক্যাটাগরি/সাব-ক্যাটাগরি উৎস যোগ করুন।</p>
      ) : (
        <div className="space-y-2">
          {value.map((source, index) => {
            const options = optionsFor(source.kind);
            return (
              <div key={`${index}-${source.kind}`} className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr_110px_auto] items-end gap-2 rounded-lg border border-border p-2">
                <Field label={`উৎস ${index + 1}`}>
                  <select
                    className={inputCls}
                    value={source.kind}
                    onChange={(e) => {
                      const kind = e.target.value as HomeProductSource["kind"];
                      update(index, { kind, id: optionsFor(kind)[0]?.id ?? "" });
                    }}
                  >
                    <option value="subcategory">সাব-ক্যাটাগরি</option>
                    <option value="category">ক্যাটাগরি</option>
                  </select>
                </Field>
                <Field label="কোনটি">
                  <select className={inputCls} value={source.id} onChange={(e) => update(index, { id: e.target.value })}>
                    <option value="">বাছাই করুন</option>
                    {options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {"category_id" in option && option.category_id
                          ? `${categoryNames.get(option.category_id) ?? ""} — ${option.name_bn}`
                          : option.name_bn}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="কয়টি পণ্য">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className={inputCls}
                    value={source.count}
                    onChange={(e) => update(index, { count: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })}
                  />
                </Field>
                <div className="flex gap-1 pb-0.5">
                  <button type="button" disabled={index === 0} onClick={() => move(index, -1)} className="size-9 rounded-lg bg-secondary disabled:opacity-40" aria-label="এক ধাপ উপরে">↑</button>
                  <button type="button" disabled={index === value.length - 1} onClick={() => move(index, 1)} className="size-9 rounded-lg bg-secondary disabled:opacity-40" aria-label="এক ধাপ নিচে">↓</button>
                  <button type="button" onClick={() => remove(index)} className="size-9 rounded-lg bg-destructive/10 text-destructive" aria-label={`উৎস ${index + 1} সরান`}>×</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProductCardTab({ v, on }: { v: ProductCardSettings; on: (v: ProductCardSettings) => void }) {
  const toggle = (key: keyof ProductCardSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    on({ ...v, [key]: e.target.checked } as ProductCardSettings);
  const set = <K extends keyof ProductCardSettings>(key: K, val: ProductCardSettings[K]) =>
    on({ ...v, [key]: val });

  const sample: ProductCardData = {
    id: "preview",
    name_bn: "কাতল মাছ",
    unit: "১ কেজি",
    price: 330,
    old_price: 350,
    image_url: null,
    tag: "নতুন",
    category_id: null,
    brand_id: null,
    reviews_rating: 4.5,
    reviews_count: 23,
    offer_badge: v.show_offer_badge ? "10 TK OFF" : null,
  };

  const toggles: { key: keyof ProductCardSettings; label: string }[] = [
    { key: "show_category", label: "ক্যাটাগরি" },
    { key: "show_brand", label: "ব্র্যান্ড" },
    { key: "show_unit", label: "একক" },
    { key: "show_name", label: "নাম" },
    { key: "show_price", label: "দাম" },
    { key: "show_old_price", label: "পুরানো দাম" },
    { key: "show_tag", label: "ট্যাগ" },
    { key: "show_offer_badge", label: "অফার ব্যাজ" },
    { key: "show_reviews", label: "রিভিউ স্টার" },
    { key: "show_add_to_cart", label: "কার্ট বাটন" },
    { key: "show_buy_now", label: "কিনুন বাটন" },
    { key: "show_wishlist", label: "উইশলিস্ট আইকন" },
  ];

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted-foreground">প্রোডাক্ট কার্ডের প্রতিটি ফিচার অন/অফ করুন এবং অফার ব্যাজ কাস্টমাইজ করুন।</p>

      <Section title="ফিচার অন/অফ" defaultOpen>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {toggles.map((t) => (
            <label key={t.key} className="flex items-center gap-2 text-sm bg-card border border-border rounded-xl px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(v[t.key])} onChange={toggle(t.key)} className="size-4 accent-primary" />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="বাটন টেক্সট" defaultOpen>
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="কার্ট বাটন টেক্সট">
            <input className={inputCls} value={v.add_to_cart_text_bn} onChange={(e) => set("add_to_cart_text_bn", e.target.value)} />
          </Field>
          <Field label="কিনুন বাটন টেক্সট">
            <input className={inputCls} value={v.buy_now_text_bn} onChange={(e) => set("buy_now_text_bn", e.target.value)} />
          </Field>
        </div>
      </Section>

      <Section title="অফার ব্যাজ স্টাইল" defaultOpen>
        <div className="grid md:grid-cols-3 gap-3">
          <Field label="ব্যাজ স্টাইল">
            <select className={inputCls} value={v.badge_style} onChange={(e) => set("badge_style", e.target.value as ProductCardSettings["badge_style"])}>
              <option value="starburst">স্টারবার্স্ট (ছবির মতো)</option>
              <option value="ribbon">রিবন</option>
              <option value="pill">পিল</option>
            </select>
          </Field>
          <Field label="ব্যাজ ব্যাকগ্রাউন্ড">
            <input type="color" className="h-11 w-full rounded-xl bg-secondary border-0" value={v.badge_bg} onChange={(e) => set("badge_bg", e.target.value)} />
          </Field>
          <Field label="ব্যাজ টেক্সট রঙ">
            <input type="color" className="h-11 w-full rounded-xl bg-secondary border-0" value={v.badge_color} onChange={(e) => set("badge_color", e.target.value)} />
          </Field>
        </div>
        <p className="text-[11px] text-muted-foreground">প্রতিটি পণ্যের জন্য ব্যাজের টেক্সট (যেমন "10 TK OFF") অ্যাডমিন প্যানেলের পণ্য পেজ থেকে সেট করুন।</p>
      </Section>

      <Section title="লাইভ প্রিভিউ" defaultOpen>
        <div className="max-w-[260px] mx-auto">
          <ProductCard
            product={sample}
            categoryName="মাছ"
            brandName="Fresh Fish"
            qty={0}
            add={() => {}}
            sub={() => {}}
            onBuyNow={() => {}}
            settings={v}
          />
        </div>
      </Section>
    </div>
  );
}

function SectionEditor({ section: s, setItem, cats, subcategories = [], brands = [] }: {
  section: HomeSection;
  setItem: (p: Partial<HomeSection>) => void;
  cats: { id: string; name_bn: string }[];
  subcategories?: { id: string; name_bn: string; category_id: string | null }[];
  brands?: { id: string; name_bn: string }[];
}) {
  if (s.type === "hero") {
    const images = s.images ?? [];
    const setImages = (next: string[]) => setItem({ images: next } as any);
    return (
      <div className="space-y-3">
        <Section title="টাইটেল ও ব্যাজ">
          <Field label="ব্যাজ টেক্সট"><input className={inputCls} value={s.badge_bn} onChange={(e) => setItem({ badge_bn: e.target.value } as any)} /></Field>
          <div className="grid md:grid-cols-3 gap-3">
            <Field label="টাইটেল প্রথম অংশ"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
            <Field label="হাইলাইট অংশ"><input className={inputCls} value={s.title_highlight_bn} onChange={(e) => setItem({ title_highlight_bn: e.target.value } as any)} /></Field>
            <Field label="শেষ অংশ"><input className={inputCls} value={s.title_suffix_bn} onChange={(e) => setItem({ title_suffix_bn: e.target.value } as any)} /></Field>
          </div>
          <Field label="সাবটাইটেল"><textarea className={areaCls} value={s.subtitle_bn} onChange={(e) => setItem({ subtitle_bn: e.target.value } as any)} /></Field>
        </Section>

        <Section title="বাটন সেটিং">
          <div className="grid md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Field label="প্রাইমারি বাটন"><input className={inputCls} value={s.cta_primary_bn} onChange={(e) => setItem({ cta_primary_bn: e.target.value } as any)} /></Field>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={s.cta_primary_enabled} onChange={(e) => setItem({ cta_primary_enabled: e.target.checked } as any)} className="size-4 accent-primary" />
                দেখান
              </label>
            </div>
            <div className="space-y-2">
              <Field label="সেকেন্ডারি বাটন"><input className={inputCls} value={s.cta_secondary_bn} onChange={(e) => setItem({ cta_secondary_bn: e.target.value } as any)} /></Field>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={s.cta_secondary_enabled} onChange={(e) => setItem({ cta_secondary_enabled: e.target.checked } as any)} className="size-4 accent-primary" />
                দেখান
              </label>
            </div>
          </div>
        </Section>

        <Section
          title="স্লাইডার ইমেজ"
          right={
            <button type="button" onClick={() => setImages([...images, ""])}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
              <Plus className="size-3.5" /> ইমেজ
            </button>
          }
        >
          <div className="grid md:grid-cols-2 gap-3">
            {images.map((url, i) => (
              <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">স্লাইড {i + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" disabled={i === 0} onClick={() => { const n = [...images]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setImages(n); }}
                      className="h-6 px-1.5 rounded-md bg-secondary border border-border text-[11px] disabled:opacity-40">↑</button>
                    <button type="button" disabled={i === images.length - 1} onClick={() => { const n = [...images]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setImages(n); }}
                      className="h-6 px-1.5 rounded-md bg-secondary border border-border text-[11px] disabled:opacity-40">↓</button>
                    <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))}
                      className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
                  </div>
                </div>
                <ImageInput value={url} onChange={(u) => { const n = [...images]; n[i] = u; setImages(n); }} folder="hero" />
              </div>
            ))}
          </div>
          <Field label="ফ্যালব্যাক ইমেজ" hint="স্লাইডার খালি থাকলে এটি দেখাবে">
            <ImageInput value={s.image_url} onChange={(url) => setItem({ image_url: url } as any)} folder="hero" />
          </Field>
        </Section>

        <Section title="হিরো লেয়াউট">
          <Field label="হিরো অ্যাসপেক্ট রেশিও (ডেস্কটপ)" hint="যেমন: 21/9 (চিকন), 16/9, 4/3 (লম্বা)। মোবাইলে সবসময় 4/3।">
            <input className={inputCls} value={s.aspect_ratio ?? "21/9"} onChange={(e) => setItem({ aspect_ratio: e.target.value } as any)} placeholder="21/9" />
          </Field>
        </Section>

        <Section
          title="পাশের অফার কার্ড (২টি)"
          right={
            <button type="button"
              onClick={() => setItem({ side_cards: [...(s.side_cards ?? []), { image_url: "", link: "" }].slice(0, 2) } as any)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
              <Plus className="size-3.5" /> কার্ড
            </button>
          }
        >
          <p className="text-[11px] text-muted-foreground">স্লাইডারের ডান পাশে সর্বোচ্চ ২টি অফার কার্ড দেখাবে (Shwapno স্টাইল)। খালি রাখলে স্লাইডার ফুল-উইথ থাকবে।</p>
          <div className="grid md:grid-cols-2 gap-3">
            {(s.side_cards ?? []).map((c, i) => (
              <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">কার্ড {i + 1}</span>
                  <button type="button"
                    onClick={() => setItem({ side_cards: (s.side_cards ?? []).filter((_, j) => j !== i) } as any)}
                    className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
                </div>
                <ImageInput value={c.image_url}
                  onChange={(u) => setItem({ side_cards: (s.side_cards ?? []).map((x, j) => (j === i ? { ...x, image_url: u } : x)) } as any)}
                  folder="banner" />
                <input className={inputCls} value={c.link} placeholder="লিংক (ঐচ্ছিক)"
                  onChange={(e) => setItem({ side_cards: (s.side_cards ?? []).map((x, j) => (j === i ? { ...x, link: e.target.value } : x)) } as any)} />
              </div>
            ))}
          </div>
        </Section>
      </div>
    );
  }
  if (s.type === "category") {
    const display = s.display ?? "carousel";
    const mobileColumns = s.mobile_columns ?? 2;
    const desktopColumns = s.desktop_columns ?? 5;
    const mobileRows = s.mobile_rows ?? 1;
    const desktopRows = s.desktop_rows ?? 1;
    return (
      <div className="space-y-3">
        <Section title="শিরোনাম" defaultOpen>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="টাইটেল"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
            <Field label="সাবটাইটেল"><input className={inputCls} value={s.subtitle_bn} onChange={(e) => setItem({ subtitle_bn: e.target.value } as any)} /></Field>
          </div>
        </Section>

        <Section title="দেখানোর ধরন ও বিন্যাস" defaultOpen>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="ক্যাটাগরি লেআউট">
              <select className={inputCls} value={display} onChange={(e) => setItem({ display: e.target.value } as any)}>
                <option value="grid">গ্রিড</option>
                <option value="slide">স্লাইড</option>
                <option value="carousel">ক্যারোসেল</option>
              </select>
            </Field>
            <Field label="কতটি ক্যাটাগরি দেখাবে" hint="০ দিলে সব নির্বাচিত ক্যাটাগরি দেখাবে">
              <input type="number" min={0} step={1} className={inputCls} value={s.limit ?? 0}
                onChange={(e) => setItem({ limit: Math.max(0, Math.floor(Number(e.target.value) || 0)) } as any)} />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="মোবাইলে এক লাইনে ক্যাটাগরি">
              <select className={inputCls} value={mobileColumns} onChange={(e) => setItem({ mobile_columns: Number(e.target.value) } as any)}>
                {Array.from({ length: 6 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count}টি</option>)}
              </select>
            </Field>
            <Field label="মোবাইলে কত লাইন">
              <select className={inputCls} value={mobileRows} onChange={(e) => setItem({ mobile_rows: Number(e.target.value) } as any)}>
                {Array.from({ length: 4 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} লাইন</option>)}
              </select>
            </Field>
            <Field label="ডেস্কটপে এক লাইনে ক্যাটাগরি">
              <select className={inputCls} value={desktopColumns} onChange={(e) => setItem({ desktop_columns: Number(e.target.value) } as any)}>
                {Array.from({ length: 8 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count}টি</option>)}
              </select>
            </Field>
            <Field label="ডেস্কটপে কত লাইন">
              <select className={inputCls} value={desktopRows} onChange={(e) => setItem({ desktop_rows: Number(e.target.value) } as any)}>
                {Array.from({ length: 4 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} লাইন</option>)}
              </select>
            </Field>
          </div>
        </Section>

        <Section title="কোন ক্যাটাগরি দেখাবে" defaultOpen>
          <p className="text-xs text-muted-foreground">কিছু না বাছলে সক্রিয় সব ক্যাটাগরি দেখাবে। বাছাই করলে শুধু সেগুলোই দেখাবে।</p>
          <MultiPick label="ক্যাটাগরি বাছুন" options={cats} value={s.category_ids ?? []}
            onChange={(category_ids) => setItem({ category_ids } as any)} emptyText="সব ক্যাটাগরি" />
        </Section>
      </div>
    );
  }
  if (s.type === "product") {
    const display = s.display ?? "slider";
    const sourceMode = s.source_mode ?? "filter";
    const catIds = s.category_ids ?? (s.category_id ? [s.category_id] : []);
    const subcategoryIds = s.subcategory_ids ?? [];
    return (
      <div className="space-y-3">
        <Section title="১. নাম ও ধরন" defaultOpen>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="সেকশনের ধরন">
              <select className={inputCls} value={s.preset ?? "custom"} onChange={(e) => {
                const p = PRODUCT_PRESETS.find((x) => x.key === e.target.value);
                const { title_bn: _t, ...rest } = p?.patch ?? {};
                setItem({ preset: e.target.value, only_discount: false, ...rest } as any);
              }}>
                {PRODUCT_PRESETS.map((p) => <option key={p.key} value={p.key}>{p.emoji} {p.label}</option>)}
              </select>
            </Field>
            <Field label="টাইটেল"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
            <Field label="সাবটাইটেল (ঐচ্ছিক)"><input className={inputCls} value={s.subtitle_bn} onChange={(e) => setItem({ subtitle_bn: e.target.value } as any)} /></Field>
            <Field label="সাজানোর নিয়ম">
              <select className={inputCls} value={s.sort ?? "newest"} onChange={(e) => setItem({ sort: e.target.value } as any)}>
                <option value="manual">আমার সাজানো ক্রম (অ্য্যাডমিন)</option>
                <option value="newest">নতুন আগে</option>
                <option value="discount">বেশি ছাড় আগে</option>
                <option value="popular">জনপ্রিয় আগে</option>
                <option value="price_asc">কম দাম আগে</option>
                <option value="price_desc">বেশি দাম আগে</option>
                <option value="random">মিশ্র</option>
              </select>
            </Field>
          </div>
        </Section>

        <Section title="২. কীভাবে পণ্য বাছবেন" defaultOpen>
          <div className="grid md:grid-cols-3 gap-2">
            {([
              ["filter", "ক্যাটাগরি / সাব-ক্যাটাগরি", "বাছাই করা ক্যাটাগরি থেকে পণ্য দেখান"],
              ["mix", "প্রতি উৎস থেকে নির্দিষ্ট সংখ্যা", "প্রতিটি উৎসে আলাদা পণ্যের সংখ্যা দিন"],
              ["pick", "নিজে পণ্য বাছাই", "শুধু আপনার বাছাই করা পণ্য দেখান"],
            ] as const).map(([mode, title, description]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setItem({ source_mode: mode } as any)}
                className={`rounded-xl border p-3 text-left transition ${sourceMode === mode ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-secondary/60"}`}
                aria-pressed={sourceMode === mode}
              >
                <div className="text-sm font-semibold">{title}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{description}</div>
              </button>
            ))}
          </div>
          {sourceMode === "filter" && (
            <div className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <MultiPick label="ক্যাটাগরি" options={cats} value={catIds} emptyText="সব ক্যাটাগরি"
                  onChange={(ids) => setItem({ category_ids: ids, category_id: ids.length === 1 ? ids[0] : "" } as any)} />
                <MultiPick label="সাব-ক্যাটাগরি" options={subcategories} value={subcategoryIds} emptyText="সব সাব-ক্যাটাগরি"
                  onChange={(ids) => setItem({ subcategory_ids: ids } as any)} />
                <MultiPick label="ব্র্যান্ড" options={brands} value={s.brand_ids ?? []} emptyText="সব ব্র্যান্ড"
                  onChange={(ids) => setItem({ brand_ids: ids } as any)} />
              </div>
              <p className="text-[11px] text-muted-foreground">কিছু বাছাই না করলে সব পণ্য থেকে দেখাবে। একাধিক শর্ত বাছাই করলে সব শর্ত মিলে এমন পণ্য দেখাবে।</p>
            </div>
          )}
          {sourceMode === "mix" && (
            <OrderedProductSources
              value={s.sources ?? []}
              categories={cats}
              subcategories={subcategories}
              onChange={(sources) => setItem({ sources } as any)}
            />
          )}
          {sourceMode === "pick" && (
            <OrderedProductPicker
              value={s.product_ids ?? []}
              onChange={(product_ids) => setItem({ product_ids } as any)}
            />
          )}
          {sourceMode !== "pick" && (
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={!!s.only_discount} onChange={(e) => setItem({ only_discount: e.target.checked } as any)} className="size-4 accent-primary" />
              শুধু ছাড়ের পণ্য দেখান (যেগুলোর পুরানো দাম আছে)
            </label>
          )}
        </Section>

        <Section title="৩. লেআউট (লাইন ও কলাম)" defaultOpen>
          <div className="grid grid-cols-3 gap-2">
            {([["slider", "স্লাইডার", "অ্যারো দিয়ে সরানো"], ["marquee", "অটো মার্কি", "নিজে নিজে চলবে"], ["grid", "গ্রিড", "স্থির সারি-কলাম"]] as const).map(([k, l, d]) => (
              <button key={k} type="button" onClick={() => setItem({ display: k } as any)}
                className={`rounded-xl border p-3 text-left ${display === k ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
                <div className="text-sm font-semibold">{l}</div>
                <div className="text-[11px] text-muted-foreground">{d}</div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="কয় লাইন">
              <input type="number" min={1} max={10} className={inputCls} value={s.rows ?? 1} onChange={(e) => setItem({ rows: Math.max(1, Math.min(10, Number(e.target.value) || 1)) } as any)} />
            </Field>
            <Field label="প্রতি লাইনে কয়টি (ডেস্কটপ)">
              <select className={inputCls} value={s.columns ?? 5} onChange={(e) => setItem({ columns: Number(e.target.value) } as any)}>
                {[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}টি</option>)}
              </select>
            </Field>
            <Field label="মোট পণ্য সংখ্যা">
              <input type="number" min={1} max={100} className={inputCls} value={s.limit} onChange={(e) => setItem({ limit: Math.max(1, Number(e.target.value) || 8) } as any)} />
            </Field>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {display === "grid" ? `গ্রিডে ${(s.rows ?? 1)} × ${(s.columns ?? 5)} = ${(s.rows ?? 1) * (s.columns ?? 5)}টি পণ্য দেখাবে।` : `মোট ${s.limit}টি পণ্য ${s.rows ?? 1} লাইনে ভাগ হয়ে দেখাবে। মোবাইলে প্রতি লাইনে ২টি।`}
          </p>
        </Section>

        <Section title="৪. উপরের ব্যানার (ঐচ্ছিক)">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="ব্যানার ইমেজ"><ImageInput value={s.banner_image_url ?? ""} onChange={(u) => setItem({ banner_image_url: u } as any)} folder="banner" /></Field>
            <Field label="ব্যানার লিংক"><input className={inputCls} value={s.banner_link ?? ""} onChange={(e) => setItem({ banner_link: e.target.value } as any)} /></Field>
          </div>
        </Section>
      </div>
    );
  }
  if (s.type === "offer") {
    return (
      <Section title="অফার সেটিং">
        <div className="space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="লেবেল"><input className={inputCls} value={s.label_bn} onChange={(e) => setItem({ label_bn: e.target.value } as any)} /></Field>
            <Field label="কুপন কোড"><input className={inputCls} value={s.coupon_code} onChange={(e) => setItem({ coupon_code: e.target.value } as any)} /></Field>
          </div>
          <Field label="টাইটেল"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
          <Field label="সাবটাইটেল"><input className={inputCls} value={s.subtitle_bn} onChange={(e) => setItem({ subtitle_bn: e.target.value } as any)} /></Field>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="মিনিমাম অর্ডার টেক্সট"><input className={inputCls} value={s.min_order_bn} onChange={(e) => setItem({ min_order_bn: e.target.value } as any)} /></Field>
            <Field label="বাটন টেক্সট"><input className={inputCls} value={s.cta_bn} onChange={(e) => setItem({ cta_bn: e.target.value } as any)} /></Field>
          </div>
        </div>
      </Section>
    );
  }
  if (s.type === "banner_grid") {
    const items = s.items ?? [];
    const setItems = (next: typeof items) => setItem({ items: next } as any);
    return (
      <Section
        title="ব্যানার গ্রিড সেটিং"
        right={
          <button type="button" onClick={() => setItems([...items, { image_url: "", link: "" }])}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
            <Plus className="size-3.5" /> ব্যানার
          </button>
        }
      >
        <div className="space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="টাইটেল (ঐচ্ছিক)"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
            <Field label="কলাম সংখ্যা (ডেস্কটপ)">
              <input type="number" min={1} max={4} className={inputCls} value={s.columns ?? 3}
                onChange={(e) => setItem({ columns: Math.max(1, Math.min(4, Number(e.target.value) || 3)) } as any)} />
            </Field>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {items.map((b, i) => (
              <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">ব্যানার {i + 1}</span>
                  <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))}
                    className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
                </div>
                <ImageInput value={b.image_url} onChange={(url) => setItems(items.map((x, j) => (j === i ? { ...x, image_url: url } : x)))} folder="banner" />
                <input className={inputCls} placeholder="লিংক (ঐচ্ছিক)" value={b.link}
                  onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))} />
              </div>
            ))}
          </div>
        </div>
      </Section>
    );
  }
  if (s.type === "feature") {
    const items = s.items ?? [];
    const setItems = (next: typeof items) => setItem({ items: next } as any);
    return (
      <Section
        title="সুবিধা / ট্রাস্ট ব্যাজ"
        right={
          <button type="button" onClick={() => setItems([...items, { image_url: "", title_bn: "", subtitle_bn: "" }])}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
            <Plus className="size-3.5" /> আইটেম
          </button>
        }
      >
        <div className="grid md:grid-cols-2 gap-3">
          {items.map((f, i) => (
            <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold">আইটেম {i + 1}</span>
                <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))}
                  className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
              </div>
              <ImageInput value={f.image_url} onChange={(url) => setItems(items.map((x, j) => (j === i ? { ...x, image_url: url } : x)))} folder="feature" />
              <input className={inputCls} placeholder="টাইটেল" value={f.title_bn}
                onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, title_bn: e.target.value } : x)))} />
              <input className={inputCls} placeholder="সাবটাইটেল" value={f.subtitle_bn}
                onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, subtitle_bn: e.target.value } : x)))} />
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if (s.type === "brand") {
    return (
      <Section title="ব্র্যান্ড সেকশন সেটিং">
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="টাইটেল"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
          <Field label="সাবটাইটেল"><input className={inputCls} value={s.subtitle_bn} onChange={(e) => setItem({ subtitle_bn: e.target.value } as any)} /></Field>
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer mt-2">
          <input type="checkbox" checked={s.show_all_link !== false} onChange={(e) => setItem({ show_all_link: e.target.checked } as any)} className="size-4 accent-primary" />
          "সব দেখুন" লিংক দেখান
        </label>
      </Section>
    );
  }
  if (s.type === "category_tiles") {
    const items = s.items ?? [];
    const setItems = (n: typeof items) => setItem({ items: n } as any);
    return (
      <Section
        title="ক্যাটাগরি টাইল সেটিং"
        right={
          <button type="button" onClick={() => setItems([...items, { image_url: "", label_bn: "", link: "" }])}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
            <Plus className="size-3.5" /> টাইল
          </button>
        }
      >
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="টাইটেল (ঐচ্ছিক)"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} /></Field>
          <Field label="কলাম (ডেস্কটপ)">
            <select className={inputCls} value={s.columns ?? 5} onChange={(e) => setItem({ columns: Number(e.target.value) } as any)}>
              {[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid md:grid-cols-2 gap-3 mt-3">
          {items.map((t, i) => (
            <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold">টাইল {i + 1}</span>
                <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))}
                  className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
              </div>
              <ImageInput value={t.image_url} onChange={(u) => setItems(items.map((x, j) => (j === i ? { ...x, image_url: u } : x)))} folder="banner" />
              <input className={inputCls} value={t.label_bn} placeholder="লেবেল (যেমন: ডিম)"
                onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, label_bn: e.target.value } : x)))} />
              <input className={inputCls} value={t.link} placeholder="/products?cat=…"
                onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))} />
            </div>
          ))}
        </div>
      </Section>
    );
  }
  if (s.type === "deal") {
    const tabs = s.tabs ?? [];
    const setTabs = (n: typeof tabs) => setItem({ tabs: n } as any);
    return (
      <Section
        title="ডিল সেকশন সেটিং"
        right={
          <button type="button" onClick={() => setTabs([...tabs, { label_bn: "", category_id: "", subcategory_id: "" }])}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-secondary text-xs font-semibold">
            <Plus className="size-3.5" /> ট্যাব
          </button>
        }
      >
        <div className="space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="টাইটেল"><input className={inputCls} value={s.title_bn} onChange={(e) => setItem({ title_bn: e.target.value } as any)} placeholder="HAPPY HOUR!!!" /></Field>
            <Field label="ব্যাকগ্রাউন্ড কালার (ঐচ্ছিক)"><input className={inputCls} value={s.bg_color ?? ""} onChange={(e) => setItem({ bg_color: e.target.value } as any)} placeholder="#f3f4f6" /></Field>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <Field label="সাইড ব্যানার ইমেজ"><ImageInput value={s.side_image_url} onChange={(u) => setItem({ side_image_url: u } as any)} folder="banner" /></Field>
            <div className="space-y-2">
              <Field label="সাইড ব্যানার লিংক (ঐচ্ছিক)"><input className={inputCls} value={s.side_link} onChange={(e) => setItem({ side_link: e.target.value } as any)} /></Field>
              <Field label="ব্যানার পজিশন">
                <select className={inputCls} value={s.side_position ?? "left"} onChange={(e) => setItem({ side_position: e.target.value } as any)}>
                  <option value="left">বাম পাশে</option>
                  <option value="right">ডান পাশে</option>
                </select>
              </Field>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            <Field label="কাউন্টডাউন শেষ সময়" hint="খালি রাখলে আজ রাত ১২টা পর্যন্ত">
              <input type="datetime-local" className={inputCls} value={s.end_at ?? ""} onChange={(e) => setItem({ end_at: e.target.value } as any)} />
            </Field>
            <Field label="পণ্য সংখ্যা">
              <input type="number" min={1} max={50} className={inputCls} value={s.limit} onChange={(e) => setItem({ limit: Math.max(1, Number(e.target.value) || 12) } as any)} />
            </Field>
            <div className="space-y-2 pt-5">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={s.countdown_enabled !== false} onChange={(e) => setItem({ countdown_enabled: e.target.checked } as any)} className="size-4 accent-primary" />
                কাউন্টডাউন দেখান
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={!!s.daily_reset} onChange={(e) => setItem({ daily_reset: e.target.checked } as any)} className="size-4 accent-primary" />
                প্রতিদিন রিসেট হবে
              </label>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {tabs.map((t, i) => (
              <div key={i} className="rounded-xl border border-border p-2 space-y-2 bg-card">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">ট্যাব {i + 1}</span>
                  <button type="button" onClick={() => setTabs(tabs.filter((_, j) => j !== i))}
                    className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3" /></button>
                </div>
                <input className={inputCls} placeholder="ট্যাব নাম" value={t.label_bn}
                  onChange={(e) => setTabs(tabs.map((x, j) => (j === i ? { ...x, label_bn: e.target.value } : x)))} />
                <Field label="ক্যাটাগরি">
                  <select className={inputCls} value={t.category_id ?? ""}
                    onChange={(e) => setTabs(tabs.map((x, j) => (j === i
                      ? { ...x, category_id: e.target.value, subcategory_id: "" }
                      : x)))}>
                    <option value="">— সব ক্যাটাগরি —</option>
                    {cats.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
                  </select>
                </Field>
                <Field label="সাব-ক্যাটাগরি (ঐচ্ছিক)" hint="সাব-ক্যাটাগরি বাছলে শুধু ওই সাব-ক্যাটাগরির পণ্য দেখাবে">
                  <select className={inputCls} value={t.subcategory_id ?? ""}
                    onChange={(e) => {
                      const subcategory_id = e.target.value;
                      const parentCategoryId = subcategories.find((sub) => sub.id === subcategory_id)?.category_id;
                      setTabs(tabs.map((x, j) => (j === i
                        ? {
                            ...x,
                            subcategory_id,
                            ...(parentCategoryId ? { category_id: parentCategoryId } : {}),
                          }
                        : x)));
                    }}>
                    <option value="">— সব সাব-ক্যাটাগরি —</option>
                    {subcategories
                      .filter((sub) => !t.category_id || sub.category_id === t.category_id)
                      .map((sub) => <option key={sub.id} value={sub.id}>{sub.name_bn}</option>)}
                  </select>
                </Field>
              </div>
            ))}
          </div>
        </div>
      </Section>
    );
  }
  // banner
  return (
    <Section title="ব্যানার সেটিং">
      <div className="space-y-3">
        <Field label="ব্যানার ইমেজ"><ImageInput value={s.image_url} onChange={(url) => setItem({ image_url: url } as any)} folder="banner" /></Field>
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="ক্যাপশন (ঐচ্ছিক)"><input className={inputCls} value={s.caption_bn} onChange={(e) => setItem({ caption_bn: e.target.value } as any)} /></Field>
          <Field label="লিংক (ঐচ্ছিক)" hint="ক্লিক করলে এই URL এ যাবে"><input className={inputCls} value={s.link} onChange={(e) => setItem({ link: e.target.value } as any)} placeholder="/products?cat=…" /></Field>
        </div>
      </div>
    </Section>
  );
}

/* ---------- Reusable inputs ---------- */
function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}
const inputCls = "w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:border-primary outline-none text-sm";
const areaCls = "w-full min-h-[90px] p-3 rounded-xl bg-secondary border border-transparent focus:border-primary outline-none text-sm";

function Section({ title, defaultOpen = false, right, children }: {
  title: string;
  defaultOpen?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-2xl border border-border bg-secondary/30 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 flex-1 text-left"
        >
          <ChevronDown className={`size-4 text-[var(--leaf-deep)] transition-transform ${open ? "rotate-0" : "-rotate-90"}`} />
          <h3 className="text-sm font-bold text-[var(--leaf-deep)]">{title}</h3>
        </button>
        {right}
      </div>
      {open && <div className="px-4 pb-4 pt-1 space-y-3">{children}</div>}
    </section>
  );
}

/* ---------- Tabs ---------- */
function BrandTab({ v, on }: { v: SiteSettings["brand"]; on: (v: SiteSettings["brand"]) => void }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Field label="সাইটের নাম (বাংলা)"><input className={inputCls} value={v.name_bn} onChange={(e) => on({ ...v, name_bn: e.target.value })} /></Field>
      <Field label="ট্যাগলাইন"><input className={inputCls} value={v.tagline_bn} onChange={(e) => on({ ...v, tagline_bn: e.target.value })} /></Field>
      <div className="md:col-span-2">
        <Field label="লোগো" hint="URL দিন অথবা ছবি ড্র্যাগ/আপলোড করুন">
          <ImageInput value={v.logo_url} onChange={(url) => on({ ...v, logo_url: url })} folder="brand" />
        </Field>
      </div>
    </div>
  );
}
function SeoTab({ v, on }: { v: SiteSettings["seo"]; on: (v: SiteSettings["seo"]) => void }) {
  return (
    <div className="space-y-4">
      <Field label="পেজ টাইটেল" hint="৬০ অক্ষরের মধ্যে রাখুন"><input className={inputCls} value={v.title} onChange={(e) => on({ ...v, title: e.target.value })} /></Field>
      <Field label="মেটা ডেসক্রিপশন" hint="১৬০ অক্ষরের মধ্যে রাখুন"><textarea className={areaCls} value={v.description} onChange={(e) => on({ ...v, description: e.target.value })} /></Field>
      <Field label="কীওয়ার্ডস" hint="কমা দিয়ে আলাদা করুন"><input className={inputCls} value={v.keywords} onChange={(e) => on({ ...v, keywords: e.target.value })} /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="OG ইমেজ" hint="সোশ্যাল মিডিয়ায় শেয়ার ইমেজ">
          <ImageInput value={v.og_image} onChange={(url) => on({ ...v, og_image: url })} folder="seo" />
        </Field>
        <Field label="ফেভিকন">
          <ImageInput value={v.favicon_url} onChange={(url) => on({ ...v, favicon_url: url })} folder="seo" />
        </Field>
      </div>
    </div>
  );
}
function TopbarTab({ v, on }: { v: SiteSettings["topbar"]; on: (v: SiteSettings["topbar"]) => void }) {
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={v.enabled} onChange={(e) => on({ ...v, enabled: e.target.checked })} className="size-4 accent-primary" />
        <span className="text-sm font-semibold">টপ বার দেখান</span>
      </label>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="ডেলিভারি এরিয়া টেক্সট"><input className={inputCls} value={v.location_bn} onChange={(e) => on({ ...v, location_bn: e.target.value })} /></Field>
        <Field label="হটলাইন নাম্বার"><input className={inputCls} value={v.phone} onChange={(e) => on({ ...v, phone: e.target.value })} /></Field>
      </div>
      <div className="rounded-2xl border border-border p-3 space-y-3 bg-secondary/30">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={!!v.notice_enabled} onChange={(e) => on({ ...v, notice_enabled: e.target.checked })} className="size-4 accent-primary" />
          <span className="text-sm font-semibold">নোটিশ মার্কি দেখান</span>
        </label>
        <Field label="নোটিশ টেক্সট"><input className={inputCls} value={v.notice_bn ?? ""} onChange={(e) => on({ ...v, notice_bn: e.target.value })} placeholder="যেমন: ঈদ উপলক্ষে ১০% ছাড়! কুপন: EID10" /></Field>
        <Field label="স্ক্রল স্পিড (সেকেন্ড)" hint="কম মান = দ্রুত স্ক্রল">
          <input type="number" min={5} max={120} className={inputCls} value={v.notice_speed ?? 30} onChange={(e) => on({ ...v, notice_speed: Number(e.target.value) || 30 })} />
        </Field>
      </div>
    </div>
  );
}
function HeroTab({ v, on }: { v: SiteSettings["hero"]; on: (v: SiteSettings["hero"]) => void }) {
  const images = v.images ?? [];
  const setImages = (next: string[]) => on({ ...v, images: next });
  return (
    <div className="space-y-4">
      <Field label="ব্যাজ টেক্সট"><input className={inputCls} value={v.badge_bn} onChange={(e) => on({ ...v, badge_bn: e.target.value })} /></Field>
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="টাইটেল প্রথম অংশ"><input className={inputCls} value={v.title_bn} onChange={(e) => on({ ...v, title_bn: e.target.value })} /></Field>
        <Field label="হাইলাইট অংশ"><input className={inputCls} value={v.title_highlight_bn} onChange={(e) => on({ ...v, title_highlight_bn: e.target.value })} /></Field>
        <Field label="শেষ অংশ"><input className={inputCls} value={v.title_suffix_bn} onChange={(e) => on({ ...v, title_suffix_bn: e.target.value })} /></Field>
      </div>
      <Field label="সাবটাইটেল"><textarea className={areaCls} value={v.subtitle_bn} onChange={(e) => on({ ...v, subtitle_bn: e.target.value })} /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Field label="প্রাইমারি বাটন"><input className={inputCls} value={v.cta_primary_bn} onChange={(e) => on({ ...v, cta_primary_bn: e.target.value })} /></Field>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={v.cta_primary_enabled} onChange={(e) => on({ ...v, cta_primary_enabled: e.target.checked })} className="size-4 accent-primary" />
            <span className="text-sm font-semibold">প্রাইমারি বাটন দেখান</span>
          </label>
        </div>
        <div className="space-y-2">
          <Field label="সেকেন্ডারি বাটন"><input className={inputCls} value={v.cta_secondary_bn} onChange={(e) => on({ ...v, cta_secondary_bn: e.target.value })} /></Field>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={v.cta_secondary_enabled} onChange={(e) => on({ ...v, cta_secondary_enabled: e.target.checked })} className="size-4 accent-primary" />
            <span className="text-sm font-semibold">সেকেন্ডারি বাটন দেখান</span>
          </label>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">হিরো স্লাইডার ইমেজ</span>
          <button type="button" onClick={() => setImages([...images, ""])}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-secondary text-xs font-semibold">
            <Plus className="size-3.5" /> ইমেজ যোগ
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground">একাধিক ইমেজ যোগ করলে হোম পেজে স্লাইডার হিসেবে দেখাবে। খালি থাকলে নিচের ডিফল্ট ইমেজ দেখাবে।</p>
        {images.length === 0 && <p className="text-xs text-muted-foreground italic">কোনো স্লাইড নেই — "ইমেজ যোগ" চাপুন</p>}
        <div className="grid md:grid-cols-2 gap-3">
          {images.map((url, i) => (
            <div key={i} className="rounded-2xl border border-border p-3 space-y-2 bg-secondary/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">স্লাইড {i + 1}</span>
                <div className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => { const n = [...images]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setImages(n); }}
                    className="h-7 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↑</button>
                  <button type="button" disabled={i === images.length - 1} onClick={() => { const n = [...images]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setImages(n); }}
                    className="h-7 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↓</button>
                  <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className="size-7 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
              <ImageInput value={url} onChange={(u) => { const n = [...images]; n[i] = u; setImages(n); }} folder="hero" />
            </div>
          ))}
        </div>
      </div>
      <Field label="ডিফল্ট হিরো ইমেজ (ফ্যালব্যাক)" hint="যখন স্লাইডারে কোনো ইমেজ থাকবে না, তখন এটি দেখাবে">
        <ImageInput value={v.image_url} onChange={(url) => on({ ...v, image_url: url })} folder="hero" />
      </Field>
    </div>
  );
}
function OfferTab({ v, on }: { v: SiteSettings["offer"]; on: (v: SiteSettings["offer"]) => void }) {
  return _OfferTabImpl(v, on);
}
function _OfferTabImpl(v: SiteSettings["offer"], on: (v: SiteSettings["offer"]) => void) {
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={v.enabled} onChange={(e) => on({ ...v, enabled: e.target.checked })} className="size-4 accent-primary" />
        <span className="text-sm font-semibold">অফার ব্যানার দেখান</span>
      </label>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="লেবেল"><input className={inputCls} value={v.label_bn} onChange={(e) => on({ ...v, label_bn: e.target.value })} /></Field>
        <Field label="কুপন কোড"><input className={inputCls} value={v.coupon_code} onChange={(e) => on({ ...v, coupon_code: e.target.value })} /></Field>
      </div>
      <Field label="টাইটেল"><input className={inputCls} value={v.title_bn} onChange={(e) => on({ ...v, title_bn: e.target.value })} /></Field>
      <Field label="সাবটাইটেল"><input className={inputCls} value={v.subtitle_bn} onChange={(e) => on({ ...v, subtitle_bn: e.target.value })} /></Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="মিনিমাম অর্ডার টেক্সট"><input className={inputCls} value={v.min_order_bn} onChange={(e) => on({ ...v, min_order_bn: e.target.value })} /></Field>
        <Field label="বাটন টেক্সট"><input className={inputCls} value={v.cta_bn} onChange={(e) => on({ ...v, cta_bn: e.target.value })} /></Field>
      </div>
    </div>
  );
}
function FooterTab({ v, on }: { v: SiteSettings["footer"]; on: (v: SiteSettings["footer"]) => void }) {
  return (
    <div className="space-y-4">
      <Field label="সংক্ষিপ্ত পরিচিতি"><textarea className={areaCls} value={v.about_bn} onChange={(e) => on({ ...v, about_bn: e.target.value })} /></Field>
      <div className="grid md:grid-cols-3 gap-4">
        <Field label="ফোন"><input className={inputCls} value={v.phone} onChange={(e) => on({ ...v, phone: e.target.value })} /></Field>
        <Field label="ইমেইল"><input className={inputCls} value={v.email} onChange={(e) => on({ ...v, email: e.target.value })} /></Field>
        <Field label="ঠিকানা"><input className={inputCls} value={v.address_bn} onChange={(e) => on({ ...v, address_bn: e.target.value })} /></Field>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="ক্যাটাগরি কলাম হেডিং"><input className={inputCls} value={v.categories_title_bn} onChange={(e) => on({ ...v, categories_title_bn: e.target.value })} /></Field>
        <Field label="যোগাযোগ কলাম হেডিং"><input className={inputCls} value={v.contact_title_bn} onChange={(e) => on({ ...v, contact_title_bn: e.target.value })} /></Field>
      </div>
      <Field label="কপিরাইট টেক্সট ({year} এবং {brand} ব্যবহার করতে পারেন)">
        <input className={inputCls} value={v.copyright_bn} onChange={(e) => on({ ...v, copyright_bn: e.target.value })} />
      </Field>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="ব্যাকগ্রাউন্ড কালার (খালি = ডিফল্ট)"><input type="text" placeholder="#0a4a2a" className={inputCls} value={v.bg_color} onChange={(e) => on({ ...v, bg_color: e.target.value })} /></Field>
        <Field label="টেক্সট কালার (খালি = ডিফল্ট)"><input type="text" placeholder="#ffffff" className={inputCls} value={v.text_color} onChange={(e) => on({ ...v, text_color: e.target.value })} /></Field>
      </div>
      <div className="grid md:grid-cols-2 gap-3 pt-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.show_brand_column} onChange={(e) => on({ ...v, show_brand_column: e.target.checked })} /> ব্র্যান্ড কলাম দেখান</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.show_categories_column} onChange={(e) => on({ ...v, show_categories_column: e.target.checked })} /> ক্যাটাগরি কলাম দেখান</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.show_contact_column} onChange={(e) => on({ ...v, show_contact_column: e.target.checked })} /> যোগাযোগ কলাম দেখান</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.show_copyright} onChange={(e) => on({ ...v, show_copyright: e.target.checked })} /> কপিরাইট দেখান</label>
      </div>
    </div>
  );
}

function HeaderFooterTab({ topbar, onTopbar, menu, onMenu, footer, onFooter }: {
  topbar: SiteSettings["topbar"];
  onTopbar: (v: SiteSettings["topbar"]) => void;
  menu: HeaderMenu;
  onMenu: (v: HeaderMenu) => void;
  footer: SiteSettings["footer"];
  onFooter: (v: SiteSettings["footer"]) => void;
}) {
  const items = menu.items ?? [];
  const setItems = (next: { label_bn: string; url: string }[]) => onMenu({ ...menu, items: next });
  return (
    <div className="space-y-8">
      <Section title="হেডার — টপ বার">
        <TopbarTab v={topbar} on={onTopbar} />
      </Section>

      <Section
        title="হেডার মেনু"
        right={
          <button type="button" onClick={() => setItems([...items, { label_bn: "", url: "/" }])}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
            <Plus className="size-3.5" /> মেনু যোগ
          </button>
        }
      >
        <p className="text-[11px] text-muted-foreground">হেডারে দেখানোর জন্য মেনু আইটেম যোগ করুন (যেমন: হোম → /, ক্যাটাগরি → /categories, প্রোডাক্টস → /products)</p>
        {items.length === 0 && <p className="text-xs text-muted-foreground italic py-2">কোনো মেনু নেই — উপরের বাটন থেকে যোগ করুন</p>}
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input className={inputCls + " flex-1"} placeholder="লেবেল (বাংলা)" value={it.label_bn}
                onChange={(e) => { const n = [...items]; n[i] = { ...n[i], label_bn: e.target.value }; setItems(n); }} />
              <input className={inputCls + " flex-1"} placeholder="URL (যেমন /products)" value={it.url}
                onChange={(e) => { const n = [...items]; n[i] = { ...n[i], url: e.target.value }; setItems(n); }} />
              <button type="button" disabled={i === 0} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setItems(n); }}
                className="h-9 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↑</button>
              <button type="button" disabled={i === items.length - 1} onClick={() => { const n = [...items]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setItems(n); }}
                className="h-9 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↓</button>
              <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))}
                className="size-9 rounded-md bg-destructive/10 text-destructive grid place-items-center"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="ফুটার">
        <FooterTab v={footer} on={onFooter} />
      </Section>
    </div>
  );
}
function TrackingTab({ v, on }: { v: SiteSettings["tracking"]; on: (v: SiteSettings["tracking"]) => void }) {
  return (
    <div className="space-y-6">
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={v.enabled} onChange={(e) => on({ ...v, enabled: e.target.checked })} className="size-4 accent-primary" />
        <span className="text-sm font-semibold">সব ট্র্যাকিং চালু করুন (মাস্টার সুইচ)</span>
      </label>

      <Section title="Meta (Facebook) Pixel + Conversions API">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Pixel ID" hint="যেমন: 1234567890"><input className={inputCls} value={v.meta_pixel_id} onChange={(e) => on({ ...v, meta_pixel_id: e.target.value.trim() })} /></Field>
          <Field label="Test Event Code" hint="Events Manager → Test events"><input className={inputCls} value={v.meta_test_event_code} onChange={(e) => on({ ...v, meta_test_event_code: e.target.value.trim() })} /></Field>
        </div>
        <Field label="Conversions API Access Token" hint="Events Manager → Settings → Generate access token। সার্ভার থেকে CAPI ইভেন্ট পাঠাতে এটি লাগবে।">
          <textarea className={areaCls} value={v.meta_capi_token} onChange={(e) => on({ ...v, meta_capi_token: e.target.value.trim() })} />
        </Field>
      </Section>

      <Section title="Google Analytics 4 / Google Ads">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="GA4 Measurement ID" hint="যেমন: G-XXXXXXX"><input className={inputCls} value={v.ga4_id} onChange={(e) => on({ ...v, ga4_id: e.target.value.trim() })} /></Field>
          <Field label="Google Ads ID" hint="যেমন: AW-123456789"><input className={inputCls} value={v.google_ads_id} onChange={(e) => on({ ...v, google_ads_id: e.target.value.trim() })} /></Field>
        </div>
        <Field label="Google Ads Purchase Conversion Label" hint="ঐচ্ছিক"><input className={inputCls} value={v.google_ads_purchase_label} onChange={(e) => on({ ...v, google_ads_purchase_label: e.target.value.trim() })} /></Field>
      </Section>

      <Section title="Google Tag Manager">
        <Field label="GTM Container ID" hint="যেমন: GTM-XXXXXX"><input className={inputCls} value={v.gtm_id} onChange={(e) => on({ ...v, gtm_id: e.target.value.trim() })} /></Field>
      </Section>

      <Section title="TikTok Pixel">
        <Field label="TikTok Pixel ID"><input className={inputCls} value={v.tiktok_pixel_id} onChange={(e) => on({ ...v, tiktok_pixel_id: e.target.value.trim() })} /></Field>
      </Section>

      <Section title="কাস্টম স্ক্রিপ্ট">
        <Field label="Head HTML" hint="<script>...</script> বা যেকোনো verification ট্যাগ"><textarea className={areaCls + " font-mono text-xs"} value={v.head_html} onChange={(e) => on({ ...v, head_html: e.target.value })} /></Field>
        <Field label="Body HTML" hint="<noscript> পিক্সেল / চ্যাট উইজেট ইত্যাদি"><textarea className={areaCls + " font-mono text-xs"} value={v.body_html} onChange={(e) => on({ ...v, body_html: e.target.value })} /></Field>
      </Section>

      <div className="rounded-2xl bg-secondary/60 p-4 text-xs text-muted-foreground space-y-1.5">
        <p className="font-semibold text-foreground">কীভাবে কাজ করে:</p>
        <p>• সেভ করার সাথে সাথে পুরো সাইটে স্ক্রিপ্ট অটো লোড হবে — কোনো রিডিপ্লয় লাগবে না।</p>
        <p>• প্রতি পেজে <b>PageView</b>, কার্টে যোগে <b>AddToCart</b>, চেকআউট খুললে <b>InitiateCheckout</b>, অর্ডার সফলে <b>Purchase</b> ইভেন্ট ফায়ার হবে।</p>
        <p>• Meta CAPI সার্ভার-সাইড থেকে duplicate <code>event_id</code> সহ ফায়ার হয় (iOS 14+ এ accuracy বাড়ায়)।</p>
      </div>
    </div>
  );
}

function DeliveryTab({ v, on }: { v: SiteSettings["delivery"]; on: (v: SiteSettings["delivery"]) => void }) {
  const setOpt = (i: number, patch: Partial<SiteSettings["delivery"]["options"][number]>) => {
    const next = v.options.map((o, idx) => (idx === i ? { ...o, ...patch } : o));
    on({ ...v, options: next });
  };
  const moveOpt = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= v.options.length) return;
    const n = [...v.options];
    [n[i], n[j]] = [n[j], n[i]];
    on({ ...v, options: n });
  };
  const addOpt = () => {
    on({ ...v, options: [...v.options, { label_bn: "", charge: 0, enabled: true }] });
  };
  const removeOpt = (i: number) => {
    on({ ...v, options: v.options.filter((_, idx) => idx !== i) });
  };
  return (
    <div className="space-y-6">
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={v.enabled} onChange={(e) => on({ ...v, enabled: e.target.checked })} className="size-4 accent-primary" />
        <span className="text-sm font-semibold">ডেলিভারি চার্জ অপশন চালু করুন</span>
      </label>
      <p className="text-xs text-muted-foreground">চেকআউট পপআপে এই অপশনগুলো রেডিও আকারে দেখানো হবে। কাস্টমার একটি বেছে নিতে পারবে এবং চার্জ মোট অর্ডারে যুক্ত হবে।</p>
      <div className="space-y-4">
        {v.options.map((o, i) => (
          <div key={i} className="rounded-2xl border border-border p-4 space-y-3 bg-secondary/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground">অপশন {i + 1}</span>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={o.enabled} onChange={(e) => setOpt(i, { enabled: e.target.checked })} className="size-4 accent-primary" />
                  <span>সক্রিয়</span>
                </label>
                <button type="button" disabled={i === 0} onClick={() => moveOpt(i, -1)} className="h-8 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↑</button>
                <button type="button" disabled={i === v.options.length - 1} onClick={() => moveOpt(i, 1)} className="h-8 px-2 rounded-md bg-card border border-border text-xs disabled:opacity-40">↓</button>
                <button type="button" onClick={() => removeOpt(i)} className="size-8 rounded-md bg-destructive/10 text-destructive grid place-items-center" title="মুছুন"><Trash2 className="size-3.5" /></button>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="লেবেল (বাংলা)"><input className={inputCls} value={o.label_bn} onChange={(e) => setOpt(i, { label_bn: e.target.value })} placeholder="যেমন: ঢাকার ভিতরে" /></Field>
              <Field label="চার্জ (৳)"><input type="number" min={0} className={inputCls} value={o.charge} onChange={(e) => setOpt(i, { charge: Number(e.target.value) || 0 })} /></Field>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={addOpt}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-secondary border border-border text-sm font-semibold hover:bg-secondary/80 transition">
        <Plus className="size-4" /> নতুন অপশন যোগ করুন
      </button>
    </div>
  );
}
