"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ExternalLink, Search, Star, ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { PLATFORMS, formatCents, type PaginationMeta } from "@looksbay/shared";
import { Badge, Button, Card, Input, Skeleton } from "@looksbay/ui";
import { apiClientWithMeta } from "@/lib/api-client";
import { templateKeys } from "@/features/query-keys";
import { EmptyState, ErrorState } from "@/components/state-views";
import type { PublicCategory, PublicTemplateItem } from "./types";

interface CatalogBrowserProps {
  initialItems: PublicTemplateItem[];
  initialMeta: PaginationMeta;
  categories: PublicCategory[];
  lockedCategorySlug?: string;
}

export function CatalogBrowser({
  initialItems,
  initialMeta,
  categories,
  lockedCategorySlug,
}: CatalogBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") || "";
  const category = lockedCategorySlug || searchParams.get("category") || "";
  const platform = searchParams.get("platform") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const sort = searchParams.get("sort") || "createdAt:desc";
  const page = Math.max(1, Number(searchParams.get("page") || "1"));

  const [searchText, setSearchText] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (prevQ !== q) {
    setPrevQ(q);
    setSearchText(q);
  }

  const updateUrlParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (searchText === q) return;
    const t = window.setTimeout(() => {
      updateUrlParams({ q: searchText.trim() || null, page: "1" });
    }, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  const queryParams = {
    q: q || undefined,
    category: category || undefined,
    platform: platform || undefined,
    minPrice: minPrice ? Number(minPrice) * 100 : undefined,
    maxPrice: maxPrice ? Number(maxPrice) * 100 : undefined,
    sort,
    page,
    pageSize: 12,
  };

  const queryString = new URLSearchParams();
  if (queryParams.q) queryString.set("q", queryParams.q);
  if (queryParams.category) queryString.set("category", queryParams.category);
  if (queryParams.platform) queryString.set("platform", queryParams.platform);
  if (typeof queryParams.minPrice === "number" && !Number.isNaN(queryParams.minPrice)) {
    queryString.set("minPrice", String(queryParams.minPrice));
  }
  if (typeof queryParams.maxPrice === "number" && !Number.isNaN(queryParams.maxPrice)) {
    queryString.set("maxPrice", String(queryParams.maxPrice));
  }
  queryString.set("sort", queryParams.sort);
  queryString.set("page", String(queryParams.page));
  queryString.set("pageSize", "12");

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: templateKeys.list({
      q: queryParams.q,
      category: queryParams.category,
      platform: (queryParams.platform || undefined) as PublicTemplateItem["platform"] | undefined,
      minPrice: queryParams.minPrice,
      maxPrice: queryParams.maxPrice,
      sort: queryParams.sort,
      page: queryParams.page,
      pageSize: 12,
    }),
    queryFn: () =>
      apiClientWithMeta<PublicTemplateItem[]>(`/api/v1/templates?${queryString.toString()}`),
    placeholderData: keepPreviousData,
    initialData:
      !q && !platform && !minPrice && !maxPrice && sort === "createdAt:desc" && page === 1
        ? { data: initialItems, meta: initialMeta }
        : undefined,
  });

  const items = data?.data ?? [];
  const meta = data?.meta ?? initialMeta;

  return (
    <div className="site-container py-10 space-y-8">
      {/* Filters Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]"
            />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search templates, tags, niches..."
              className="pl-10"
              aria-label="Search templates"
            />
          </div>

          {!lockedCategorySlug ? (
            <div className="md:col-span-3">
              <select
                value={category}
                onChange={(e) => updateUrlParams({ category: e.target.value || null, page: "1" })}
                aria-label="Filter by category"
                className="flex h-10 w-full rounded-xl border border-black/12 bg-white px-3 text-sm text-[#1d1d1f]"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className={lockedCategorySlug ? "md:col-span-3" : "md:col-span-2"}>
            <select
              value={platform}
              onChange={(e) => updateUrlParams({ platform: e.target.value || null, page: "1" })}
              aria-label="Filter by platform"
              className="flex h-10 w-full rounded-xl border border-black/12 bg-white px-3 text-sm text-[#1d1d1f]"
            >
              <option value="">All Platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <Input
              type="number"
              min={0}
              placeholder="Min $"
              value={minPrice}
              onChange={(e) => updateUrlParams({ minPrice: e.target.value || null, page: "1" })}
              aria-label="Minimum price in USD"
            />
            <span className="text-xs text-[#59595e]">–</span>
            <Input
              type="number"
              min={0}
              placeholder="Max $"
              value={maxPrice}
              onChange={(e) => updateUrlParams({ maxPrice: e.target.value || null, page: "1" })}
              aria-label="Maximum price in USD"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/6 pt-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-[#59595e]">
            <SlidersHorizontal size={14} />
            Showing {items.length} of {meta.total} templates
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-semibold text-[#59595e]">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => updateUrlParams({ sort: e.target.value, page: "1" })}
              className="h-9 rounded-xl border border-black/12 bg-white px-3 text-xs font-semibold text-[#1d1d1f]"
            >
              <option value="createdAt:desc">Newest</option>
              <option value="salesCount:desc">Best Selling</option>
              <option value="ratingAvg:desc">Highest Rated</option>
              <option value="priceCents:asc">Price: Low to High</option>
              <option value="priceCents:desc">Price: High to Low</option>
            </select>
            {(q || (!lockedCategorySlug && category) || platform || minPrice || maxPrice) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateUrlParams({
                    q: null,
                    category: lockedCategorySlug ? category : null,
                    platform: null,
                    minPrice: null,
                    maxPrice: null,
                    sort: "createdAt:desc",
                    page: "1",
                  })
                }
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Catalog Grid */}
      {isError ? (
        <ErrorState
          title="Could not load templates"
          message={error instanceof Error ? error.message : undefined}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-96 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching templates"
          description="Try clearing your search terms or adjusting the price and platform filters."
        />
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${isFetching ? "opacity-75" : ""}`}
        >
          {items.map((tpl) => {
            const thumb = tpl.media[0]?.url || "/images/service-templates.jpg";
            return (
              <Card
                key={tpl.id}
                className="group flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-card"
              >
                <div>
                  <Link href={`/templates/${tpl.slug}`} className="block bg-[#f5f5f7] p-4">
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-white">
                      <img
                        src={thumb}
                        alt={tpl.media[0]?.alt || tpl.title}
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    </div>
                  </Link>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary">{tpl.platform}</Badge>
                        <Badge variant="outline">{tpl.deliveryType}</Badge>
                      </div>
                      {tpl.ratingCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1d1f]">
                          <Star size={13} className="fill-amber-400 text-amber-400" />
                          {tpl.ratingAvg.toFixed(1)} ({tpl.ratingCount})
                        </span>
                      ) : null}
                    </div>

                    <Link href={`/templates/${tpl.slug}`} className="block">
                      <h2 className="text-lg font-extrabold tracking-tight text-[#1d1d1f] group-hover:text-[#0077ed] transition-colors">
                        {tpl.title}
                      </h2>
                    </Link>

                    <p className="line-clamp-2 text-sm text-[#59595e]">{tpl.summary}</p>

                    <p className="text-xs text-[#59595e]">
                      By{" "}
                      <Link
                        href={`/sellers/${tpl.seller.handle}`}
                        className="font-semibold text-[#1d1d1f] hover:text-[#0077ed]"
                      >
                        {tpl.seller.displayName}
                      </Link>{" "}
                      in{" "}
                      <Link
                        href={`/categories/${tpl.category.slug}`}
                        className="font-semibold text-[#1d1d1f] hover:text-[#0077ed]"
                      >
                        {tpl.category.name}
                      </Link>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-black/6 px-5 py-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-extrabold text-[#1d1d1f]">
                      {tpl.priceCents === 0 ? "Free" : formatCents(tpl.priceCents)}
                    </span>
                    {tpl.compareAtCents && tpl.compareAtCents > tpl.priceCents ? (
                      <span className="text-xs text-[#59595e] line-through">
                        {formatCents(tpl.compareAtCents)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {tpl.demoUrl ? (
                      <a
                        href={tpl.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex size-9 items-center justify-center rounded-full border border-black/12 text-[#1d1d1f] hover:bg-[#f5f5f7]"
                        aria-label={`Live demo for ${tpl.title}`}
                        title="Live Demo"
                      >
                        <ExternalLink size={14} />
                      </a>
                    ) : null}
                    <Link href={`/templates/${tpl.slug}`}>
                      <Button size="sm">View</Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => updateUrlParams({ page: String(page - 1) })}
          >
            <ChevronLeft size={14} />
            Previous
          </Button>
          <span className="text-xs font-semibold text-[#59595e]">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= meta.totalPages}
            onClick={() => updateUrlParams({ page: String(page + 1) })}
          >
            Next
            <ChevronRight size={14} />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
