import Image from "next/image";
import { Check, Eye, Target, Zap } from "lucide-react";
import { PageHero } from "@/components/marketing/page-hero";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { cn } from "@/lib/utils";

const FOUNDATION = [
  {
    icon: Zap,
    title: "Our Mission",
    description:
      "To provide accessible, practical technology solutions while empowering individuals with the skills and knowledge needed to thrive in a digital world.",
    accent: false,
  },
  {
    icon: Eye,
    title: "Our Vision",
    description:
      "To grow into a trusted technology partner known for impact, innovation, and community-driven digital transformation.",
    accent: true,
  },
  {
    icon: Target,
    title: "Our Values",
    description:
      "Transparency, continuous learning, accountability, collaboration, and a strong commitment to meaningful impact.",
    accent: false,
  },
];

const WHY_PARTNER = [
  {
    title: "Growth-Focused Team",
    description:
      "A committed team building experience through real projects, continuous improvement, and hands-on problem solving.",
  },
  {
    title: "Client-First Approach",
    description:
      "We listen first, understand your needs, and deliver solutions that align with your current stage and future goals.",
  },
  {
    title: "Community-Driven Impact",
    description:
      "Our free cybersecurity training initiative reflects our belief that education is the foundation of sustainable growth.",
  },
  {
    title: "Security-Minded Thinking",
    description: "We embed security awareness and best practices into everything we build, teach, and support.",
  },
];

export default function AboutPage() {
  return (
    <main className="flex-1">
      <PageHero
        eyebrow="About us"
        title={
          <>
            About <em>Gomnitech</em>
          </>
        }
        description="We are a growing technology startup focused on solving real problems, building digital capacity, and creating access to cybersecurity knowledge for the next generation."
        image="/videos/soc-team-poster.jpg"
      />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Who we are</p>
            <h2 className="mb-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Who We Are</h2>
            <div className="space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Gomnitech Solutions is a purpose-driven technology startup offering essential IT services, practical
                cybersecurity solutions, and custom digital products for individuals, startups, and growing
                organizations. We were created to bridge the gap between technology access and real-world application.
              </p>
              <p>
                Our focus is simple: build reliable systems, improve digital security awareness, and help people and
                businesses take confident steps into the digital space. Whether it&apos;s setting up IT infrastructure,
                assessing security risks, or developing tailored software solutions, we approach every project with
                clarity, responsibility, and growth in mind.
              </p>
              <p>
                Beyond service delivery, Gomnitech is deeply committed to education and community impact. Our free
                cybersecurity training initiative is designed to equip 1,000 individuals with practical, job-ready
                knowledge — creating opportunities, strengthening communities, and contributing to a safer digital
                ecosystem.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <TiltCard intensity={8} className="rounded-3xl">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-blue-700 to-ink p-10 text-white shadow-2xl shadow-primary/30 sm:p-12 [transform-style:preserve-3d]">
                <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.07]" />
                <Image
                  src="/brand/mark-white.svg"
                  alt=""
                  width={110}
                  height={110}
                  aria-hidden
                  className="relative mb-8 opacity-40 [transform:translateZ(40px)]"
                />
                <h3 className="relative text-2xl font-bold [transform:translateZ(30px)]">Building With Purpose</h3>
                <p className="relative mt-4 text-white/80 [transform:translateZ(20px)]">
                  Combining technology, education, and community impact to create sustainable digital growth.
                </p>
              </div>
            </TiltCard>
          </Reveal>
        </div>
      </section>

      <section className="bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            title={
              <>
                Our <em>Foundation</em>
              </>
            }
          />
          <div className="grid gap-6 md:grid-cols-3">
            {FOUNDATION.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.1} className="h-full">
                <TiltCard className="h-full rounded-2xl">
                  <div className="h-full rounded-2xl border border-border bg-card p-7 shadow-[0_10px_40px_-18px_rgb(11_17_36/0.2)]">
                    <div
                      className={cn(
                        "mb-6 flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-lg",
                        item.accent
                          ? "bg-gradient-to-br from-secondary to-teal-600 shadow-secondary/30"
                          : "bg-gradient-to-br from-primary to-blue-600 shadow-primary/30"
                      )}
                    >
                      <item.icon className="h-7 w-7" />
                    </div>
                    <h3 className="mb-3 text-xl font-bold text-foreground">{item.title}</h3>
                    <p className="leading-relaxed text-muted-foreground">{item.description}</p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
        <SectionHeading
          title={
            <>
              Why Partner with <em>Gomnitech?</em>
            </>
          }
        />
        <div className="grid gap-6 md:grid-cols-2">
          {WHY_PARTNER.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <div className="flex gap-5 rounded-2xl border border-border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg">
                <div
                  className={cn(
                    "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl",
                    i % 2 === 0 ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
                  )}
                >
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="mb-1.5 text-lg font-bold text-foreground">{item.title}</h3>
                  <p className="text-muted-foreground">{item.description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}
