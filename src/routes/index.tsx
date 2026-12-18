import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Heart,
  Scissors,
  Sparkles,
} from "lucide-react";
import { servicesQuery, pageMeta } from "@/lib/salon-queries";
import { formatDuration, formatPrice } from "@/lib/salon";
import { HERO_MEDIA, STUDIO_MEDIA, getServiceMedia } from "@/lib/salon-media";
import { Reservation } from "@/components/reservation";
import { SalonHeader, SalonFooter } from "@/components/salon-layout";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    pageMeta(
      "BookIt Hair Studio — Your Next Great Hair Day",
      "Thoughtful cuts, beautiful color, and personalized hair care. Explore BookIt Hair Studio and reserve your next salon appointment.",
    ),
  component: Home,
  errorComponent: ({ error }) => (
    <div className="page-error">
      <h1>We couldn’t load the studio.</h1>
      <p>{error instanceof Error ? error.message : "Please try again."}</p>
      <button type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </div>
  ),
  notFoundComponent: () => <p>Studio not found.</p>,
});

const VISIT_STEPS = [
  {
    step: "01",
    title: "Choose your ritual",
    description:
      "Browse transparent durations, pricing, and tailored treatments from our curated studio menu.",
  },
  {
    step: "02",
    title: "Reserve your moment",
    description:
      "Select a date and preferred time slot with instant availability verification so visits never overlap.",
  },
  {
    step: "03",
    title: "Arrive & unwind",
    description:
      "Settle into a calm, sunlit chair with one-on-one consultation and unhurried attention to detail.",
  },
] as const;

function Home() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const book = (id: number | null = null) => {
    setSelected(id);
    setOpen(true);
  };

  const featuredServices = services
    .filter((s) => ["cut", "style", "color"].includes(s.image_key))
    .slice(0, 3);
  const featuredIds = new Set(featuredServices.map((s) => s.id));
  const additionalServices = services.filter((s) => !featuredIds.has(s.id));

  return (
    <>
      <SalonHeader onBook={() => book()} />
      <main id="main-content">
        <section className="salon-hero">
          <div className="hero-copy">
            <span className="eyebrow">
              <span /> A LITTLE TIME, JUST FOR YOU
            </span>
            <h1>
              Good hair.
              <br />
              Great <em>feeling.</em>
            </h1>
            <p>
              More than a fresh cut. A moment to unwind,
              <br className="desktop-break" /> a style that’s yours, and confidence that stays.
            </p>
            <div className="hero-actions">
              <button type="button" className="button primary-button" onClick={() => book()}>
                Find your next hair day
                <ArrowUpRight size={18} />
              </button>
              <Link to="/services" className="text-link">
                Explore our services
                <ArrowRight size={17} />
              </Link>
            </div>
            <div className="hero-assurance">
              <Check size={15} />
              <span>Easy online booking</span>
              <span className="assurance-dot">·</span>
              <span>Personalized care</span>
              <span className="assurance-dot">·</span>
              <span>Manage visits anytime</span>
            </div>
          </div>

          <div className="hero-visual">
            <img
              className="hero-portrait"
              src={HERO_MEDIA.url}
              alt={HERO_MEDIA.alt}
              width={HERO_MEDIA.width}
              height={HERO_MEDIA.height}
              fetchPriority="high"
            />
            <div className="photo-caption">
              <Scissors size={20} />
              <div>
                <strong>Your style. Our craft.</strong>
                <span>THOUGHTFUL HAIR, BEAUTIFULLY DONE.</span>
              </div>
            </div>
            <span className="vertical-caption">THE ART OF FEELING LIKE YOU</span>
          </div>
        </section>

        <div className="values-strip">
          <span>
            <Scissors size={18} />
            Expert hands
          </span>
          <i />
          <span>
            <Sparkles size={18} />
            Thoughtful products
          </span>
          <i />
          <span>
            <Heart size={18} />A moment for you
          </span>
          <i />
          <span>
            <CalendarDays size={18} />
            Book in a few clicks
          </span>
        </div>

        <section className="services-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE SERVICE MENU</span>
              <h2>
                A little refresh.
                <br />A whole new <em>you.</em>
              </h2>
            </div>
            <div>
              <p>
                From your everyday signature to something new,
                <br />
                find the service that feels right for you.
              </p>
              <Link to="/services" className="text-link">
                View all services
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>

          <div className="service-grid">
            {featuredServices.map((service, index) => {
              const media = getServiceMedia(service.image_key);
              return (
                <article className="editorial-service" key={service.id}>
                  <button
                    type="button"
                    aria-label={`Book ${service.name}`}
                    className="service-image"
                    onClick={() => book(service.id)}
                  >
                    <img
                      src={media.url}
                      alt={media.alt}
                      width={media.width}
                      height={media.height}
                      loading="lazy"
                    />
                    <span className="image-index">0{index + 1}</span>
                    <span className="service-image-arrow">
                      <ArrowUpRight size={22} />
                    </span>
                  </button>
                  <div className="service-heading">
                    <h3>{service.name}</h3>
                    <span>{formatPrice(service.price)}</span>
                  </div>
                  <p>{service.description}</p>
                  <div className="service-bottom">
                    <span>
                      <Clock3 size={13} />
                      {formatDuration(service.duration_minutes)}
                    </span>
                    <button type="button" onClick={() => book(service.id)}>
                      Book service
                      <ArrowUpRight size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {additionalServices.length > 0 && (
            <div className="additional-menu-strip">
              <div className="additional-menu-header">
                <span className="eyebrow">ALSO ON THE STUDIO MENU</span>
                <Link to="/services" className="text-link">
                  Full menu ({services.length})
                  <ArrowRight size={15} />
                </Link>
              </div>
              <div className="additional-menu-grid">
                {additionalServices.map((service) => (
                  <div key={service.id} className="additional-menu-card">
                    <div>
                      <span className="additional-menu-category">{service.category}</span>
                      <h3>{service.name}</h3>
                      <p>{service.description}</p>
                    </div>
                    <div className="additional-menu-meta">
                      <span>
                        <Clock3 size={13} />
                        {formatDuration(service.duration_minutes)}
                      </span>
                      <strong>{formatPrice(service.price)}</strong>
                      <button type="button" className="text-link" onClick={() => book(service.id)}>
                        Reserve
                        <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="sample-note">
            Preview service menu · Final services and prices to be confirmed by the salon.
          </p>
        </section>

        <section className="experience-steps-section">
          <div className="experience-steps-inner">
            <div className="experience-steps-header">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>
                Your visit, <em>effortlessly</em> planned.
              </h2>
            </div>
            <div className="experience-steps-grid">
              {VISIT_STEPS.map((item) => (
                <article key={item.step} className="experience-step-card">
                  <span className="experience-step-num">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="studio-teaser">
          <img
            className="studio-photo"
            src={STUDIO_MEDIA.url}
            alt={STUDIO_MEDIA.alt}
            width={STUDIO_MEDIA.width}
            height={STUDIO_MEDIA.height}
            loading="lazy"
          />
          <div>
            <span className="eyebrow">WELCOME TO YOUR HAPPY PLACE</span>
            <h2>
              Good company.
              <br />
              Even better <em>hair.</em>
            </h2>
            <p>
              We believe the best salon experience feels as good as it looks. A welcoming space,
              thoughtful attention, and hair that feels unmistakably like you.
            </p>
            <Link to="/about" className="text-link">
              Get to know the studio
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>

        <section className="booking-banner">
          <span className="eyebrow">YOUR NEXT GREAT HAIR DAY STARTS HERE</span>
          <h2>
            Let’s make time for <em>you.</em>
          </h2>
          <button type="button" className="button primary-button" onClick={() => book()}>
            Book an appointment
            <ArrowUpRight size={18} />
          </button>
        </section>
      </main>
      <SalonFooter />
      <Reservation open={open} onOpenChange={setOpen} services={services} initialId={selected} />
    </>
  );
}
