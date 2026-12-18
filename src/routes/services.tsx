import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowUpRight, Clock3, Search, Sparkles, X } from "lucide-react";
import { servicesQuery, pageMeta } from "@/lib/salon-queries";
import {
  filterAndSortServices,
  formatDuration,
  formatPrice,
  getServiceCategories,
  type ServiceSortOption,
} from "@/lib/salon";
import { getServiceMedia } from "@/lib/salon-media";
import { SalonHeader, SalonFooter } from "@/components/salon-layout";
import { Reservation } from "@/components/reservation";

export const Route = createFileRoute("/services")({
  validateSearch: (search: Record<string, unknown>): { category?: string } =>
    typeof search["category"] === "string" ? { category: search["category"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    pageMeta(
      "Services & Prices — BookIt Hair Studio",
      "Discover haircuts, styling, color, and hair treatments at BookIt Hair Studio. Browse durations and prices and book your next appointment.",
    ),
  component: Services,
  errorComponent: ({ error }) => (
    <div className="page-error">
      <h1>Service menu unavailable</h1>
      <p>{error instanceof Error ? error.message : "Please try again."}</p>
    </div>
  ),
  notFoundComponent: () => <p>Service menu not found.</p>,
});

function Services() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { category } = Route.useSearch();
  const navigate = Route.useNavigate();

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ServiceSortOption>("featured");

  const categories = useMemo(() => getServiceCategories(services), [services]);
  const visibleServices = useMemo(
    () => filterAndSortServices(services, { category, query, sort }),
    [services, category, query, sort],
  );

  const book = (id: number | null = null) => {
    setSelected(id);
    setOpen(true);
  };

  const resetFilters = () => {
    setQuery("");
    setSort("featured");
    void navigate({ search: {} });
  };

  return (
    <>
      <SalonHeader onBook={() => book()} />
      <main id="main-content" className="interior-page">
        <span className="eyebrow">CARE THAT’S TAILORED TO YOU</span>
        <h1>
          Our service <em>menu.</em>
        </h1>
        <p className="page-intro">
          A fresh perspective, a familiar favorite, or a little well-deserved care.
        </p>

        <div className="services-toolbar">
          <div className="category-tabs" role="group" aria-label="Service categories">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={(category ?? "All services") === c}
                onClick={() =>
                  void navigate({ search: c === "All services" ? {} : { category: c } })
                }
              >
                {c}
              </button>
            ))}
          </div>

          <div className="services-controls">
            <label className="search-input-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search services"
                placeholder="Search cuts, color, treatments…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  className="search-clear"
                  onClick={() => setQuery("")}
                >
                  <X size={14} />
                </button>
              )}
            </label>

            <label className="sort-select-wrap">
              <span className="sr-only">Sort services</span>
              <select
                aria-label="Sort services"
                value={sort}
                onChange={(e) => setSort(e.target.value as ServiceSortOption)}
              >
                <option value="featured">Featured order</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="duration-asc">Shortest duration</option>
              </select>
            </label>
          </div>
        </div>

        <p className="services-count-note">
          Showing {visibleServices.length} of {services.length}{" "}
          {services.length === 1 ? "service" : "services"}
        </p>

        {visibleServices.length === 0 ? (
          <div className="empty-appointments">
            <Sparkles size={30} />
            <h3>No services match your filter.</h3>
            <p>Try clearing your search or switching back to all service categories.</p>
            <button type="button" className="button primary-button" onClick={resetFilters}>
              Show all services
            </button>
          </div>
        ) : (
          <div className="full-service-list">
            {visibleServices.map((s) => {
              const media = getServiceMedia(s.image_key);
              return (
                <article key={s.id} className="service-list-row">
                  <img
                    src={media.url}
                    alt={media.alt}
                    className="service-list-thumb"
                    loading="lazy"
                  />
                  <div className="service-list-body">
                    <span className="eyebrow">{s.category}</span>
                    <h2>{s.name}</h2>
                    <p>{s.description}</p>
                    <span className="duration">
                      <Clock3 size={14} />
                      {formatDuration(s.duration_minutes)}
                    </span>
                  </div>
                  <div className="service-list-action">
                    <strong>{formatPrice(s.price)}</strong>
                    <button
                      type="button"
                      className="button primary-button"
                      onClick={() => book(s.id)}
                    >
                      Book {s.name}
                      <ArrowUpRight size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <section className="services-consult-banner">
          <div>
            <span className="eyebrow">NOT SURE WHERE TO START?</span>
            <h2>Every visit begins with a conversation.</h2>
            <p>
              Reserve the service closest to what you have in mind, and we’ll refine the details
              together during your consultation.
            </p>
          </div>
          <button type="button" className="button primary-button" onClick={() => book()}>
            Reserve a visit
            <ArrowUpRight size={16} />
          </button>
        </section>

        <p className="sample-note">
          Preview menu. Final services and prices are awaiting salon confirmation.
        </p>
      </main>
      <SalonFooter />
      <Reservation open={open} onOpenChange={setOpen} services={services} initialId={selected} />
    </>
  );
}
