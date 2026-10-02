import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Code2, Headset, ShieldCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/marketing/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils";

interface Service {
  id: string;
  icon: LucideIcon;
  title: string;
  paragraphs: string[];
  items: string[];
  cta: string;
  image: string;
  accent: "primary" | "secondary";
}

const SERVICES: Service[] = [
  {
    id: "support",
    icon: Headset,
    title: "IT Support & Help Desk",
    paragraphs: [
      "Reliable IT support is the backbone of efficient digital operations. We provide structured IT assistance that helps organizations maintain stability, reduce downtime, and keep systems running smoothly.",
      "Our focus is on practical support — from resolving everyday technical issues to managing core systems and infrastructure as your organization grows.",
    ],
    items: [
      "Help Desk & Technical Support",
      "System Setup & Administration",
      "Network Configuration & Management",
      "Infrastructure Monitoring & Maintenance",
    ],
    cta: "Get Started",
    image: "/videos/soc-team-poster.jpg",
    accent: "primary",
  },
  {
    id: "security",
    icon: ShieldCheck,
    title: "Cybersecurity Services & Training",
    paragraphs: [
      "Cyber threats continue to grow in scale and complexity. Our cybersecurity services help organizations understand their risks, strengthen defenses, and build security awareness through practical and professional solutions.",
      "Alongside our professional security services, we run community-focused cybersecurity training initiatives aimed at building skills, awareness, and long-term digital resilience.",
    ],
    items: [
      "Security Awareness Training & Community Programs",
      "Professional Penetration Testing",
      "Governance, Risk & Compliance (GRC)",
      "Security Operations & Monitoring Support",
    ],
    cta: "Secure Your Business",
    image: "/assets/images/trainings/security-operations.jpg",
    accent: "secondary",
  },
  {
    id: "software",
    icon: Code2,
    title: "Custom Software & Digital Services",
    paragraphs: [
      "No two organizations are the same. We design and build tailored digital solutions that support your goals, improve efficiency, and grow alongside your operations.",
      "From web applications to digital presence management and grant support, our services focus on usability, scalability, and long-term value.",
    ],
    items: [
      "Custom Web & Application Development",
      "Social Media Setup & Content Support",
      "Grant Application & Digital Consulting",
      "Digital Platforms & Growth Solutions",
    ],
    cta: "Build Your Solution",
    image: "/assets/images/trainings/career-accelerator.jpg",
    accent: "primary",
  },
];

export default function ServicesPage() {
  return (
    <main className="flex-1">
      <PageHero
        eyebrow="What we do"
        title={
          <>
            Our <em>Services</em>
          </>
        }
        description="Practical technology services designed to support individuals, startups, and growing organizations across IT, cybersecurity, and digital solutions."
        image="/videos/soc-room-poster.jpg"
      >
        <div className="mt-8 flex flex-wrap gap-2">
          {SERVICES.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/80 backdrop-blur transition-colors hover:bg-white hover:text-ink"
            >
              <s.icon className="h-4 w-4" />
              {s.title}
            </a>
          ))}
        </div>
      </PageHero>

      {SERVICES.map((service, index) => {
        const reversed = index % 2 === 1;
        return (
          <section
            key={service.id}
            id={service.id}
            className={cn("scroll-mt-24 py-20 md:py-28", index % 2 === 1 && "bg-surface")}
          >
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
              <Reveal className={cn(reversed && "lg:order-2")}>
                <div
                  className={cn(
                    "mb-6 inline-flex rounded-xl p-3",
                    service.accent === "primary" ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
                  )}
                >
                  <service.icon className="h-7 w-7" />
                </div>
                <h2 className="mb-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{service.title}</h2>
                <div className="space-y-4 leading-relaxed text-muted-foreground">
                  {service.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                  {service.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-foreground/90">
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full",
                          service.accent === "primary" ? "bg-secondary/15 text-secondary" : "bg-primary/10 text-primary"
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  size="lg"
                  variant={service.accent === "secondary" ? "secondary" : "default"}
                  className="mt-8 rounded-full px-7"
                >
                  <Link href="/contact">
                    {service.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </Reveal>

              <Reveal delay={0.15} className={cn(reversed && "lg:order-1")}>
                <TiltCard intensity={8} className="rounded-3xl">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-2xl shadow-ink/30 [transform-style:preserve-3d]">
                    <Image
                      src={service.image}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 100vw, 600px"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
                    <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-white backdrop-blur-md [transform:translateZ(50px)]">
                      <service.icon className="h-5 w-5" />
                      <span className="text-sm font-semibold">{service.title}</span>
                    </div>
                  </div>
                </TiltCard>
              </Reveal>
            </div>
          </section>
        );
      })}

      <section className="px-4 pb-20 sm:px-6 md:pb-28">
        <Reveal>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-ink px-6 py-16 text-center text-white sm:px-12">
            <div aria-hidden className="grid-lines absolute inset-0" />
            <div aria-hidden className="absolute left-1/2 top-0 h-64 w-[600px] -translate-x-1/2 rounded-full bg-primary/40 blur-[100px]" />
            <div className="relative">
              <h2 className="text-3xl font-bold sm:text-4xl">Ready to Take the Next Step?</h2>
              <p className="mx-auto mt-4 max-w-xl text-white/70 sm:text-lg">
                Let&apos;s talk about how Gomnitech Solutions can support your technology, security, and growth goals.
              </p>
              <Button asChild size="lg" variant="secondary" className="mt-8 h-12 rounded-full px-7">
                <Link href="/contact">Schedule a Consultation</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
