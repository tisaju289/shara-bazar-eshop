import { useRef, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CategoryCard } from "@/components/CategoryCard";

type Cat = { id: string; name_bn: string; image_url: string | null };
type CategoryLayout = "grid" | "slide" | "carousel";

const MOBILE_GRID_COLUMNS: Record<number, string> = {
  1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-6",
};
const DESKTOP_GRID_COLUMNS: Record<number, string> = {
  1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4",
  5: "md:grid-cols-5", 6: "md:grid-cols-6", 7: "md:grid-cols-7", 8: "md:grid-cols-8",
};

function bounded(value: number | undefined, fallback: number, max: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(1, Math.floor(parsed))) : fallback;
}

/**
 * Horizontal row of category cards (shared CategoryCard design — square
 * full-bleed image + pill label straddling the bottom edge). Manual slide only.
 */
export function CategoryMarquee({
  categories,
  display = "carousel",
  mobileColumns: mobileColumnsOption,
  desktopColumns: desktopColumnsOption,
  mobileRows: mobileRowsOption,
  desktopRows: desktopRowsOption,
  limit = 0,
  categoryIds,
}: {
  categories: Cat[];
  display?: CategoryLayout;
  mobileColumns?: number;
  desktopColumns?: number;
  mobileRows?: number;
  desktopRows?: number;
  limit?: number;
  categoryIds?: string[];
  /** kept for API compatibility — item counts are no longer displayed */
  catCounts?: Record<string, number>;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mobileColumns = bounded(mobileColumnsOption, 2, 6);
  const desktopColumns = bounded(desktopColumnsOption, 5, 8);
  const mobileRows = bounded(mobileRowsOption, 1, 4);
  const desktopRows = bounded(desktopRowsOption, 1, 4);
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const selectedCategories = categoryIds?.length
    ? categoryIds.flatMap((id) => {
        const category = categoriesById.get(id);
        return category ? [category] : [];
      })
    : categories;
  const visibleCategories = limit > 0 ? selectedCategories.slice(0, Math.floor(limit)) : selectedCategories;

  const scroll = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const step = display === "slide" ? 1 : 0.7;
    el.scrollBy({ left: dir * el.clientWidth * step, behavior: "smooth" });
  };

  if (!visibleCategories.length) return null;

  if (display === "grid") {
    const mobileLimit = mobileColumns * mobileRows;
    const desktopLimit = desktopColumns * desktopRows;
    const gridCategories = visibleCategories.slice(0, Math.max(mobileLimit, desktopLimit));
    return (
      <div className={`grid gap-x-4 gap-y-8 pb-6 ${MOBILE_GRID_COLUMNS[mobileColumns] ?? MOBILE_GRID_COLUMNS[2]} ${DESKTOP_GRID_COLUMNS[desktopColumns] ?? DESKTOP_GRID_COLUMNS[5]}`}>
        {gridCategories.map((category, index) => {
          const shownOnMobile = index < mobileLimit;
          const shownOnDesktop = index < desktopLimit;
          const visibility = shownOnMobile ? (shownOnDesktop ? "" : "md:hidden") : (shownOnDesktop ? "hidden md:block" : "hidden");
          return (
            <div key={category.id} className={`min-w-0 ${visibility}`}>
              <CategoryCard id={category.id} name_bn={category.name_bn} image_url={category.image_url} className="w-full" />
            </div>
          );
        })}
      </div>
    );
  }

  const trackStyle = {
    "--category-mobile-columns": mobileColumns,
    "--category-desktop-columns": desktopColumns,
    "--category-mobile-rows": mobileRows,
    "--category-desktop-rows": desktopRows,
  } as CSSProperties;
  const hasOverflow = visibleCategories.length > mobileColumns * mobileRows
    || visibleCategories.length > desktopColumns * desktopRows;

  return (
    <div className="relative">
      {hasOverflow && (
        <>
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="আগের ক্যাটাগরি"
            className="grid absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/3 md:-translate-x-1/2 z-10 size-9 md:size-10 rounded-full bg-white shadow-[var(--shadow-pop)] border border-border place-items-center hover:bg-secondary"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="পরের ক্যাটাগরি"
            className="grid absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/3 md:translate-x-1/2 z-10 size-9 md:size-10 rounded-full bg-white shadow-[var(--shadow-pop)] border border-border place-items-center hover:bg-secondary"
          >
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
      <div ref={ref} className="category-section-scroll">
        <div className="category-section-track" style={trackStyle}>
          {visibleCategories.map((category) => (
            <CategoryCard key={category.id} id={category.id} name_bn={category.name_bn} image_url={category.image_url} className="w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
