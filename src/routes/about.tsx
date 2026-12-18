import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight, CalendarCheck2, Clock3, Heart, Scissors, Sparkles } from "lucide-react";
import { servicesQuery, pageMeta } from "@/lib/salon-queries";
import { STUDIO_MEDIA } from "@/lib/salon-media";
import { SalonHeader, SalonFooter } from "@/components/salon-layout";
import { Reservation } from "@/components/reservation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    pageMeta(
      "The Studio — BookIt Hair Studio",
      "A welcoming salon experience built around thoughtful attention, beautiful hair, and a little time for yourself at BookIt Hair Studio.",
    ),
  component: About,
  errorComponent: ({ error }) => (
    <div className="page-error">
      <h1>Studio page unavailable</h1>
      <p>{error instanceof Error ? error.message : "Please try again."}</p>
    </div>
  ),
  notFoundComponent: () => <p>Studio not found.</p>,
});

const STUDIO_PILLARS = [
  {
    icon: Scissors,
    title: "Tailored consultation",
    description:
      "Every appointment opens with an unhurried check-in around your texture, daily routine, and long-term goals.",
  },
  {
    icon: Sparkles,
    title: "Considered formulations",
    description:
      "Gentle cleansing, restorative rituals, and luminous color crafted to keep your hair resilient beyond day one.",
  },
  {
    icon: Heart,
    title: "Calm, focused pacing",
    description:
      "Reserved single-slot scheduling ensures your chair time is dedicated entirely to you without double-booking.",
  },
] as const;

const STUDIO_FAQS = [
  {
    id: "faq-overlap",
    question: "How does appointment availability and overlap checking work?",
    answer:
      "When you confirm a reservation, BookIt checks both the future-time rule and existing studio schedule based on the exact service duration. Overlapping slots are automatically prevented so your visit always receives dedicated time.",
  },
  {
    id: "faq-cancel",
    question: "Can I cancel or manage my reservation online?",
    answer:
      "Yes. Sign in to My appointments at any time to review upcoming and past reservations, cancel a booking you can no longer make, or rebook a favorite service in a couple of clicks.",
  },
  {
    id: "faq-duration",
    question: "How long should I plan for my visit?",
    answer:
      "Each service on our menu lists its full studio duration—from 15-minute grooming trims to 120-minute dimensional color sessions—so you know your exact end time before you confirm.",
  },
  {
    id: "faq-details",
    question: "When will studio address and team bios be published?",
    answer:
      "We are finalizing our studio location, opening hours, and stylist introductions. Once confirmed by the salon owner, they will appear right here and on your booking confirmations.",
  },
] as const;

function About() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const [open, setOpen] = useState(false);

  return (
    <>
      <SalonHeader onBook={() => setOpen(true)} />
      <main id="main-content" className="interior-page about-page">
        <span className="eyebrow">THE BOOKIT EXPERIENCE</span>
        <h1>
          A space to feel
          <br />
          like <em>yourself.</em>
        </h1>
        <p className="page-intro">A great hair day begins with feeling understood.</p>

        <div className="about-story">
          <img
            className="studio-photo"
            src={STUDIO_MEDIA.url}
            alt={STUDIO_MEDIA.alt}
            width={STUDIO_MEDIA.width}
            height={STUDIO_MEDIA.height}
            fetchPriority="high"
          />
          <div>
            <h2>
              Thoughtful care.
              <br />
              Beautiful possibilities.
            </h2>
            <p>
              From the first conversation to the finishing touch, our focus is simple: hair that
              feels like you. Explore a menu of cuts, styling, color, and restorative care, and
              choose a moment that fits your day.
            </p>
            <p>
              We’re putting the finishing touches on our studio story. Our location, opening hours,
              and team details will be shared here once confirmed.
            </p>
            <div className="about-actions">
              <button type="button" className="button primary-button" onClick={() => setOpen(true)}>
                Reserve your appointment
                <ArrowUpRight size={16} />
              </button>
              <Link to="/services" className="text-link">
                Explore the menu
              </Link>
            </div>
          </div>
        </div>

        <section className="studio-pillars-section">
          <span className="eyebrow">OUR PHILOSOPHY</span>
          <h2>Crafted around your comfort.</h2>
          <div className="studio-pillars-grid">
            {STUDIO_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article key={pillar.title} className="studio-pillar-card">
                  <div className="studio-pillar-icon">
                    <Icon size={20} strokeWidth={1.5} />
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="studio-etiquette-grid">
          <div className="studio-etiquette-card">
            <CalendarCheck2 size={20} />
            <div>
              <h3>Dedicated studio slots</h3>
              <p>
                Each reservation locks in the full service window so you never feel rushed through
                the chair.
              </p>
            </div>
          </div>
          <div className="studio-etiquette-card">
            <Clock3 size={20} />
            <div>
              <h3>Self-serve cancellations</h3>
              <p>Plans changed? Cancel directly from My appointments anytime before your visit.</p>
            </div>
          </div>
        </section>

        <section className="studio-faq-section">
          <span className="eyebrow">FREQUENTLY ASKED</span>
          <h2>Questions before you book.</h2>
          <Accordion type="single" collapsible className="studio-faq-accordion">
            {STUDIO_FAQS.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="studio-faq-trigger">{item.question}</AccordionTrigger>
                <AccordionContent className="studio-faq-content">{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
      <SalonFooter />
      <Reservation open={open} onOpenChange={setOpen} services={services} initialId={null} />
    </>
  );
}
