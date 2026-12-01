import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Brand = { name_bn: string; tagline_bn: string; logo_url: string };
export type Seo = { title: string; description: string; keywords: string; og_image: string; favicon_url: string };
export type Topbar = {
  location_bn: string;
  phone: string;
  enabled: boolean;
  notice_enabled?: boolean;
  notice_bn?: string;
  notice_speed?: number; // seconds for one loop
};
export type MenuItem = { label_bn: string; url: string };
export type HeaderMenu = { items: MenuItem[] };
export type Hero = {
  badge_bn: string; title_bn: string; title_highlight_bn: string; title_suffix_bn: string;
  subtitle_bn: string; cta_primary_bn: string; cta_primary_enabled: boolean;
  cta_secondary_bn: string; cta_secondary_enabled: boolean; image_url: string;
  images?: string[];
};
export type Offer = {
  enabled: boolean; label_bn: string; title_bn: string; subtitle_bn: string;
  coupon_code: string; min_order_bn: string; cta_bn: string;
};
export type Feature = { icon: string; text_bn: string };
export type Footer = {
  about_bn: string;
  phone: string;
  email: string;
  address_bn: string;
  categories_title_bn: string;
  contact_title_bn: string;
  copyright_bn: string;
  show_brand_column: boolean;
  show_categories_column: boolean;
  show_contact_column: boolean;
  show_copyright: boolean;
  bg_color: string;
  text_color: string;
};
export type Sections = {
  categories_title_bn: string;
  categories_subtitle_bn: string;
  products_title_bn: string;
  products_subtitle_bn: string;
};

export type DeliveryOption = { label_bn: string; charge: number; enabled: boolean };
export type Delivery = { enabled: boolean; options: DeliveryOption[] };

export type Checkout = {
  title_bn: string;
  delivery_section_title_bn: string;
  summary_subtotal_bn: string;
  summary_delivery_bn: string;
  summary_total_bn: string;
  name_label_bn: string;
  name_placeholder_bn: string;
  phone_label_bn: string;
  phone_placeholder_bn: string;
  address_label_bn: string;
  address_placeholder_bn: string;
  submit_btn_bn: string;
  placing_btn_bn: string;
  validation_required_bn: string;
  success_title_bn: string;
  success_message_bn: string;
  success_close_bn: string;
  custom_fields?: CustomField[];
};

export type CustomFieldType = "text" | "textarea" | "tel" | "number" | "email";
export type CustomField = {
  id: string;
  label_bn: string;
  placeholder_bn: string;
  type: CustomFieldType;
  required: boolean;
};

export type HomeSectionType =
  | "hero"
  | "category"
  | "category_tiles"
  | "product"
  | "deal"
  | "offer"
  | "banner"
  | "banner_grid"
  | "feature"
  | "brand";
type Base = { id: string; enabled: boolean };
export type HeroSideCard = { image_url: string; link: string };
export type HeroSection = Base & {
  type: "hero";
  badge_bn: string;
  title_bn: string;
  title_highlight_bn: string;
  title_suffix_bn: string;
  subtitle_bn: string;
  cta_primary_bn: string;
  cta_primary_enabled: boolean;
  cta_secondary_bn: string;
  cta_secondary_enabled: boolean;
  image_url: string;
  images: string[];
  side_image_url?: string;
  side_image_link?: string;
  aspect_ratio?: string; // e.g. "21/9", "16/9", "4/3"
  side_width_pct?: number; // e.g. 22
  side_width?: string; // CSS value e.g. "300px" or "25%" — overrides side_width_pct grid track if set
  side_height?: string; // CSS value e.g. "400px" or "100%" — default stretches to slider height
  side_cards?: HeroSideCard[]; // Shwapno-style: up to 2 offer cards stacked beside the slider
};
export type CategorySection = Base & {
  type: "category";
  title_bn: string;
  subtitle_bn: string;
  display?: "grid" | "slide" | "carousel";
  mobile_columns?: number;
  desktop_columns?: number;
  mobile_rows?: number;
  desktop_rows?: number;
  limit?: number;
  category_ids?: string[];
};
export type CategoryTileItem = { image_url: string; label_bn: string; link: string };
export type CategoryTilesSection = Base & {
  type: "category_tiles";
  title_bn: string;
  columns: number; // desktop columns (3-6)
  items: CategoryTileItem[];
};
export type ProductSection = Base & {
  type: "product";
  title_bn: string;
  subtitle_bn: string;
  category_id: string; // empty = all
  limit: number;
  display?: "slider" | "marquee" | "grid";
  rows?: number;    // grid mode
  columns?: number; // grid mode (per row, desktop)
  banner_image_url?: string; // wide banner strip above the products
  banner_link?: string;
  sort?: "newest" | "manual" | "price_asc" | "price_desc" | "discount" | "popular" | "random";
  bg_color?: string;
  preset?: string; // e.g. weekly_deal, hot_deal, new_arrival
  category_ids?: string[]; // multiple categories (overrides category_id)
  brand_ids?: string[];
  only_discount?: boolean;
  subcategory_ids?: string[];
  source_mode?: "filter" | "mix" | "pick";
  sources?: { kind: "category" | "subcategory"; id: string; count: number }[];
  product_ids?: string[];
};
export type DealTab = {
  label_bn: string;
  category_id: string;
  subcategory_id?: string;
};
export type DealSection = Base & {
  type: "deal";
  title_bn: string;
  side_image_url: string;
  side_link: string;
  side_position?: "left" | "right";
  countdown_enabled?: boolean;
  end_at?: string; // ISO datetime
  daily_reset?: boolean; // restart countdown every day
  tabs: DealTab[];
  limit: number;
  bg_color?: string;
};
export type OfferSection = Base & {
  type: "offer";
  label_bn: string;
  title_bn: string;
  subtitle_bn: string;
  coupon_code: string;
  min_order_bn: string;
  cta_bn: string;
};
export type BannerSection = Base & {
  type: "banner";
  image_url: string;
  link: string;
  caption_bn: string;
};
export type BannerGridItem = { image_url: string; link: string };
export type BannerGridSection = Base & {
  type: "banner_grid";
  title_bn: string;
  columns: number; // desktop columns (2-4)
  items: BannerGridItem[];
};
export type FeatureItem = { image_url: string; title_bn: string; subtitle_bn: string };
export type FeatureSection = Base & {
  type: "feature";
  items: FeatureItem[];
};
export type BrandSection = Base & {
  type: "brand";
  title_bn: string;
  subtitle_bn: string;
  show_all_link: boolean;
};
export type HomeSection =
  | HeroSection
  | CategorySection
  | CategoryTilesSection
  | ProductSection
  | DealSection
  | OfferSection
  | BannerSection
  | BannerGridSection
  | FeatureSection
  | BrandSection;

export type Tracking = {
  // Meta (Facebook) Pixel + Conversions API
  meta_pixel_id: string;
  meta_capi_token: string;       // server-side access token (stored in DB; admin-only RLS)
  meta_test_event_code: string;  // optional, for Events Manager testing
  // Google
  ga4_id: string;                // e.g. G-XXXXXXX
  gtm_id: string;                // e.g. GTM-XXXX
  google_ads_id: string;         // e.g. AW-123456789
  google_ads_purchase_label: string; // conversion label for Purchase
  // TikTok
  tiktok_pixel_id: string;
  // Custom raw snippets
  head_html: string;
  body_html: string;
  // Master switch
  enabled: boolean;
};

export type SiteSettings = {
  brand: Brand;
  seo: Seo;
  topbar: Topbar;
  header_menu: HeaderMenu;
  hero: Hero;
  offer: Offer;
  features: Feature[];
  footer: Footer;
  sections: Sections;
  tracking: Tracking;
  delivery: Delivery;
  home_sections: HomeSection[];
  home_sections_migration_v1: boolean;
  checkout: Checkout;
  product_card: ProductCard;
};

export type ProductCard = {
  show_category: boolean;
  show_brand: boolean;
  show_unit: boolean;
  show_name: boolean;
  show_price: boolean;
  show_old_price: boolean;
  show_tag: boolean;
  show_offer_badge: boolean;
  show_reviews: boolean;
  show_add_to_cart: boolean;
  show_buy_now: boolean;
  show_wishlist: boolean;
  add_to_cart_text_bn: string;
  buy_now_text_bn: string;
  badge_bg: string;
  badge_color: string;
  badge_style: "starburst" | "ribbon" | "pill";
};

const DEFAULTS: SiteSettings = {
  brand: { name_bn: "FreshFeni", tagline_bn: "Fresh Every Day", logo_url: "" },
  seo: { title: "FreshFeni", description: "Fresh Every Day — অনলাইন বাজার", keywords: "", og_image: "", favicon_url: "" },
  topbar: { location_bn: "", phone: "", enabled: true, notice_enabled: false, notice_bn: "", notice_speed: 30 },
  header_menu: { items: [] },
  hero: {
    badge_bn: "", title_bn: "", title_highlight_bn: "", title_suffix_bn: "",
    subtitle_bn: "", cta_primary_bn: "অর্ডার করুন", cta_primary_enabled: true,
    cta_secondary_bn: "দেখুন", cta_secondary_enabled: true, image_url: "", images: [],
  },
  offer: { enabled: false, label_bn: "", title_bn: "", subtitle_bn: "", coupon_code: "", min_order_bn: "", cta_bn: "" },
  features: [],
  footer: {
    about_bn: "",
    phone: "",
    email: "",
    address_bn: "",
    categories_title_bn: "ক্যাটাগরি",
    contact_title_bn: "যোগাযোগ",
    copyright_bn: "© {year} {brand} — সর্বস্বত্ব সংরক্ষিত",
    show_brand_column: true,
    show_categories_column: true,
    show_contact_column: true,
    show_copyright: true,
    bg_color: "",
    text_color: "",
  },
  sections: {
    categories_title_bn: "জনপ্রিয় ক্যাটাগরি",
    categories_subtitle_bn: "যেটি দরকার, এক ক্লিকেই খুঁজে নিন",
    products_title_bn: "আজকের তাজা পণ্য",
    products_subtitle_bn: "সরাসরি কৃষক থেকে সংগ্রহ করা",
  },
  tracking: {
    meta_pixel_id: "",
    meta_capi_token: "",
    meta_test_event_code: "",
    ga4_id: "",
    gtm_id: "",
    google_ads_id: "",
    google_ads_purchase_label: "",
    tiktok_pixel_id: "",
    head_html: "",
    body_html: "",
    enabled: true,
  },
  delivery: {
    enabled: true,
    options: [
      { label_bn: "ঢাকার ভিতরে", charge: 60, enabled: true },
      { label_bn: "ঢাকার বাইরে", charge: 120, enabled: true },
    ],
  },
  home_sections: [],
  home_sections_migration_v1: false,
  checkout: {
    title_bn: "চেকআউট",
    delivery_section_title_bn: "ডেলিভারি এলাকা",
    summary_subtotal_bn: "সাবটোটাল",
    summary_delivery_bn: "ডেলিভারি",
    summary_total_bn: "মোট",
    name_label_bn: "নাম",
    name_placeholder_bn: "আপনার নাম",
    phone_label_bn: "ফোন নম্বর",
    phone_placeholder_bn: "01XXXXXXXXX",
    address_label_bn: "ঠিকানা",
    address_placeholder_bn: "পূর্ণ ঠিকানা লিখুন",
    submit_btn_bn: "অর্ডার নিশ্চিত করুন",
    placing_btn_bn: "অর্ডার হচ্ছে...",
    validation_required_bn: "সব তথ্য পূরণ করুন",
    success_title_bn: "ধন্যবাদ! 🎉",
    success_message_bn: "আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে। আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।",
    success_close_bn: "বন্ধ করুন",
    custom_fields: [],
  },
  product_card: {
    show_category: true,
    show_brand: true,
    show_unit: true,
    show_name: true,
    show_price: true,
    show_old_price: true,
    show_tag: true,
    show_offer_badge: true,
    show_reviews: true,
    show_add_to_cart: true,
    show_buy_now: true,
    show_wishlist: false,
    add_to_cart_text_bn: "কার্ট",
    buy_now_text_bn: "এখনই কিনুন",
    badge_bg: "#D6401C",
    badge_color: "#ffffff",
    badge_style: "starburst",
  },
};

export const siteSettingsQueryOptions = queryOptions({
  queryKey: ["site_settings"],
  queryFn: async (): Promise<SiteSettings> => {
    const { data, error } = await (supabase as any).from("site_settings").select("key,value");
    if (error) throw error;
    const map: any = { ...DEFAULTS };
    for (const row of (data ?? []) as { key: string; value: any }[]) {
      map[row.key] = row.value;
    }
    // The Meta CAPI token lives in a private row that only admins can read.
    if (map.tracking_secret?.meta_capi_token) {
      map.tracking = { ...map.tracking, meta_capi_token: map.tracking_secret.meta_capi_token };
    }
    delete map.tracking_secret;
    const settings = map as SiteSettings;
    settings.home_sections = normalizeHomeSections(
      settings.home_sections,
      settings,
    );
    return settings;
  },
  staleTime: 60_000,
});

export function useSiteSettings() {
  return useQuery(siteSettingsQueryOptions);
}

const LEGACY_HOME_PRODUCT_SECTIONS: ProductSection[] = [
  {
    id: "legacy-hot-products",
    enabled: true,
    type: "product",
    title_bn: "হট প্রোডাক্ট",
    subtitle_bn: "এখন সবচেয়ে জনপ্রিয় পণ্যগুলো",
    category_id: "",
    category_ids: [],
    brand_ids: [],
    limit: 12,
    display: "marquee",
    rows: 1,
    columns: 5,
    sort: "popular",
  },
  {
    id: "legacy-spices-products",
    enabled: true,
    type: "product",
    title_bn: "মসলা ও গুঁড়া মসলা",
    subtitle_bn: "খাঁটি ও সুগন্ধি মসলার স্বাদ",
    category_id: "ab590c50-a6d8-4230-bf0a-4b48804db41e",
    category_ids: ["ab590c50-a6d8-4230-bf0a-4b48804db41e"],
    brand_ids: [],
    limit: 12,
    display: "slider",
    rows: 1,
    columns: 5,
    sort: "popular",
  },
  {
    id: "legacy-vegetables-products",
    enabled: true,
    type: "product",
    title_bn: "সবজি",
    subtitle_bn: "প্রতিদিনের টাটকা সবজি",
    category_id: "31cbc984-4369-4866-acfd-7927466c254f",
    category_ids: ["31cbc984-4369-4866-acfd-7927466c254f"],
    brand_ids: [],
    limit: 12,
    display: "slider",
    rows: 1,
    columns: 5,
    sort: "popular",
  },
  {
    id: "legacy-oil-products",
    enabled: true,
    type: "product",
    title_bn: "তেল ও ঘি",
    subtitle_bn: "বিশুদ্ধ তেল ও ঘি",
    category_id: "5f212542-453a-4e64-a539-7da5a89e4107",
    category_ids: ["5f212542-453a-4e64-a539-7da5a89e4107"],
    brand_ids: [],
    limit: 12,
    display: "slider",
    rows: 1,
    columns: 5,
    sort: "popular",
  },
];

function normalizeHomeSections(
  raw: any[] | undefined,
  s: SiteSettings,
): HomeSection[] {
  const arr = Array.isArray(raw) ? raw : [];
  if (arr.length === 0 && s.home_sections_migration_v1) return [];
  let sections: HomeSection[];
  if (arr.length === 0) {
    // Seed defaults from legacy hero/sections/offer so the home page
    // doesn't go blank for projects that never used home_sections.
    const seed: HomeSection[] = [
      {
        id: "seed-hero",
        enabled: true,
        type: "hero",
        badge_bn: s.hero.badge_bn,
        title_bn: s.hero.title_bn,
        title_highlight_bn: s.hero.title_highlight_bn,
        title_suffix_bn: s.hero.title_suffix_bn,
        subtitle_bn: s.hero.subtitle_bn,
        cta_primary_bn: s.hero.cta_primary_bn,
        cta_primary_enabled: s.hero.cta_primary_enabled,
        cta_secondary_bn: s.hero.cta_secondary_bn,
        cta_secondary_enabled: s.hero.cta_secondary_enabled,
        image_url: s.hero.image_url,
        images: s.hero.images ?? [],
      },
      {
        id: "seed-category",
        enabled: true,
        type: "category",
        title_bn: s.sections.categories_title_bn,
        subtitle_bn: s.sections.categories_subtitle_bn,
      },
      {
        id: "seed-feature",
        enabled: true,
        type: "feature",
        items: [
          { image_url: "", title_bn: "দ্রুত ডেলিভারি", subtitle_bn: "৬০ মিনিটের মধ্যে" },
          { image_url: "", title_bn: "অথেন্টিক পণ্য", subtitle_bn: "১০০% আসল গ্যারান্টি" },
          { image_url: "", title_bn: "কাস্টমার সাপোর্ট", subtitle_bn: "সকাল ৮টা - রাত ১০টা" },
          { image_url: "", title_bn: "সহজ পেমেন্ট", subtitle_bn: "ক্যাশ অন ডেলিভারি" },
        ],
      },
      ...(s.offer.enabled
        ? [
            {
              id: "seed-offer",
              enabled: true,
              type: "offer" as const,
              label_bn: s.offer.label_bn,
              title_bn: s.offer.title_bn,
              subtitle_bn: s.offer.subtitle_bn,
              coupon_code: s.offer.coupon_code,
              min_order_bn: s.offer.min_order_bn,
              cta_bn: s.offer.cta_bn,
            },
          ]
        : []),
      {
        id: "seed-product",
        enabled: true,
        type: "product",
        title_bn: s.sections.products_title_bn,
        subtitle_bn: s.sections.products_subtitle_bn,
        category_id: "",
        limit: 12,
      },
      {
        id: "seed-brand",
        enabled: true,
        type: "brand",
        title_bn: "জনপ্রিয় ব্র্যান্ড",
        subtitle_bn: "আপনার পছন্দের ব্র্যান্ড বেছে নিন",
        show_all_link: true,
      },
    ];
    sections = seed;
  } else {
    sections = arr.map((item: any): HomeSection => {
      if (item && item.type) return item as HomeSection;
      // Legacy item (no type) → treat as product section
      return {
        id: item.id ?? crypto.randomUUID(),
        enabled: item.enabled ?? true,
        type: "product",
        title_bn: item.title_bn ?? "",
        subtitle_bn: item.subtitle_bn ?? "",
        category_id: item.category_id ?? "",
        limit: item.limit ?? 8,
      };
    });
  }
  if (s.home_sections_migration_v1) return sections;

  const existingIds = new Set(sections.map((section) => section.id));
  const missingLegacySections = LEGACY_HOME_PRODUCT_SECTIONS
    .filter((section) => !existingIds.has(section.id))
    .map((section) => ({
      ...section,
      category_ids: [...(section.category_ids ?? [])],
      brand_ids: [...(section.brand_ids ?? [])],
    }));
  return [...sections, ...missingLegacySections];
}