import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ClipboardCheck,
  Code2,
  GraduationCap,
  Headphones,
  Headset,
  HeartHandshake,
  Layers,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoMosaicHero } from "@/components/marketing/video-mosaic-hero";
import { FeaturedTrainings } from "@/components/marketing/featured-trainings";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { CountUp } from "@/components/motion/count-up";
import { cn } from "@/lib/utils";

const SERVICES = [
  {
    icon: Headset,
    title: "IT Support & Help Desk",
    description:
      "Reliable IT support for startups, small businesses, and growing organizations. We help you set up, manage, and maintain your systems — ensuring smooth daily operations while you focus on growth.",
    href: "/services#support",
  },
  {
    icon: ShieldCheck,
    title: "Cybersecurity Solutions",
    description:
      "Practical cybersecurity solutions focused on awareness, prevention, and resilience. From foundational security training to vulnerability assessments, we help organizations understand risks and take the right first steps toward protection.",
    href: "/services#security",
  },
  {
    icon: Code2,
    title: "Custom Software & Digital Services",
    description:
      "Custom-built digital solutions tailored to your needs — including web applications, digital branding support, and technology advisory services designed to help startups and businesses establish a strong digital presence.",
    href: "/services#software",
  },
];

const STEPS = [
  { icon: UserPlus, title: "Register", body: "Fill out the free registration form and tell us which training fits your goals." },
  { icon: ClipboardCheck, title: "Verify and pay", body: "Confirm your email and pay the one-time administrative & certificate fee." },
  { icon: Layers, title: "Get placed", body: "Our team reviews registrations and places you in a beginner, intermediate or advanced class." },
  { icon: GraduationCap, title: "Get certified", body: "Complete the program and certify for a token fee." },
];

const WHY_CHOOSE_US = [
  {
    icon: TrendingUp,
    title: "Growing with purpose",
    description:
      "As a startup, we are building our reputation through transparency, consistency, and results. Every project and training session contributes to a growing foundation of trust.",
  },
  {
    icon: Users,
    title: "Expert Team",
    description:
      "Our team is made up of skilled IT and cybersecurity practitioners committed to continuous learning, industry best practices, and real-world problem solving.",
  },
  {
    icon: HeartHandshake,
    title: "Community Commitment",
    description:
      "At the heart of Gomnitech is our free cybersecurity training initiative. Our goal is to train 1,000 individuals, equipping them with practical skills, mentorship, and a clear pathway into the tech industry.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description:
      "We prioritize responsiveness and support, ensuring our clients and learners can reach us when it matters most — because reliability builds trust.",
  },
];

export default function HomePage() {
  return (
    <main className="flex-1">
      <VideoMosaicHero />

      {/* Stats */}
      <section className="relative z-10 -mt-8 px-4 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-[0_20px_60px_-25px_rgb(11_17_36/0.35)] md:grid-cols-3">
          <div className="bg-card p-6 text-center sm:p-8">
            <div className="text-3xl font-bold text-primary sm:text-4xl">
              <CountUp to={1000} />
            </div>
            <p className="mt-1 font-semibold text-foreground">Learners Targeted</p>
            <p className="mt-1 text-sm text-muted-foreground">Through our free cybersecurity community program</p>
          </div>
          <div className="bg-card p-6 text-center sm:p-8">
            <div className="text-2xl font-bold text-secondary sm:text-3xl">Startup with a Clear Vision</div>
            <p className="mt-2 text-sm text-muted-foreground">Built by passionate IT &amp; security professionals</p>
          </div>
          <div className="bg-card p-6 text-center sm:p-8">
            <div className="text-3xl font-bold text-primary sm:text-4xl">
              <CountUp to={100} suffix="%" />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Commitment to learning, improving, and scaling responsibly
            </p>
          </div>
        </div>
      </section>

      <div className="h-16 md:h-20" />

      <FeaturedTrainings />

      {/* How it works */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="How it works"
            title={
              <>
                From application to <em>certification</em>
              </>
            }
          />
          <div className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div
              aria-hidden
              className="absolute left-[12%] right-[12%] top-10 hidden h-px bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0 lg:block"
            />
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 0.12}>
                <div className="relative flex flex-col items-center text-center">
                  <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-blue-600 text-white shadow-xl shadow-primary/30">
                    <step.icon className="h-8 w-8" />
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white ring-4 ring-background">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2 max-w-[240px] text-sm text-muted-foreground">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Core services */}
      <section className="bg-canvas py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="What we do"
            title={
              <>
                Our Core <em>Services</em>
              </>
            }
            description="As a modern tech startup, we focus on delivering essential technology services that help organizations get started, stay secure, and grow with confidence. Our solutions are practical, scalable, and designed to evolve alongside your business."
          />
          <div className="grid gap-6 md:grid-cols-3">
            {SERVICES.map((service, i) => (
              <Reveal key={service.title} delay={i * 0.1} className="h-full">
                <TiltCard className="h-full rounded-2xl">
                  <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-7 shadow-[0_10px_40px_-18px_rgb(11_17_36/0.2)] [transform-style:preserve-3d]">
                    <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-600 shadow-lg shadow-primary/30 [transform:translateZ(30px)]">
                      <service.icon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="mb-3 text-xl font-bold text-foreground">{service.title}</h3>
                    <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
                    <Link
                      href={service.href}
                      className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-secondary"
                    >
                      Learn more <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            title={
              <>
                Why Choose <em>Gomnitech?</em>
              </>
            }
            description="We are committed to providing practical, trustworthy technology services and training."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((item, i) => {
              // Cycles the dashboard's card tints so the two halves of the product
              // share a palette instead of the marketing side being all-white.
              const tint = [
                { card: "bg-tint-indigo", chip: "bg-on-indigo/10 text-on-indigo", head: "text-on-indigo" },
                { card: "bg-tint-teal", chip: "bg-on-teal/10 text-on-teal", head: "text-on-teal" },
                { card: "bg-tint-violet", chip: "bg-on-violet/10 text-on-violet", head: "text-on-violet" },
                { card: "bg-tint-coral", chip: "bg-on-coral/10 text-on-coral", head: "text-on-coral" },
              ][i % 4];

              return (
                <Reveal key={item.title} delay={i * 0.08} className="h-full">
                  <div
                    className={cn(
                      "h-full rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1",
                      tint.card
                    )}
                  >
                    <div className={cn("mb-5 flex h-12 w-12 items-center justify-center rounded-2xl", tint.chip)}>
                      <item.icon className="h-6 w-6" />
                    </div>
                    <h3 className={cn("mb-2 font-bold", tint.head)}>{item.title}</h3>
                    <p className="text-sm leading-relaxed text-foreground/70">{item.description}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-20 sm:px-6 md:pb-28">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-blue-700 to-ink px-6 py-16 text-white sm:px-12 md:py-20">
            <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.06]" />
            <Image
              src="/brand/mark-white.svg"
              alt=""
              width={260}
              height={260}
              aria-hidden
              className="animate-float absolute -right-10 -top-10 hidden opacity-15 md:block"
            />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
                Let&apos;s Build Something Meaningful Together
              </h2>
              <p className="mt-5 text-base text-white/80 sm:text-lg">
                Whether you&apos;re a business looking for reliable tech support or an individual seeking a path into
                cybersecurity, Gomnitech Solutions is ready to grow with you.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" variant="secondary" className="h-12 rounded-full px-7">
                  <Link href="/contact">Contact Our Team</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-white/30 bg-white/5 px-7 text-white hover:bg-white hover:text-primary"
                >
                  <Link href="/apply">Apply for Training</Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
