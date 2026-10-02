import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/marketing/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";

export default function ContactPage() {
  return (
    <main className="flex-1">
      <PageHero
        eyebrow="Get in touch"
        title={
          <>
            Contact <em>Us</em>
          </>
        }
        description="Whether you need IT support, want to talk through a cybersecurity need, or have a question about free training, we'd like to hear from you."
        image="/videos/soc-room-poster.jpg"
      />

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
        <Reveal className="h-full">
          <TiltCard intensity={6} className="h-full rounded-3xl">
            <div className="flex h-full flex-col rounded-3xl border border-border bg-card p-8 shadow-[0_20px_60px_-25px_rgb(11_17_36/0.3)]">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Briefcase className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Business &amp; general enquiries</h2>
              <p className="mt-3 flex-1 text-muted-foreground">
                IT support, cybersecurity services, custom software, or anything else. We respond to most enquiries
                within one business day.
              </p>
              <a
                href="mailto:info@gomnitechsolutions.com"
                className="mt-8 inline-flex items-center gap-3 self-start rounded-full border border-border bg-surface px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white"
              >
                <Mail className="h-4 w-4" />
                info@gomnitechsolutions.com
              </a>
            </div>
          </TiltCard>
        </Reveal>

        <Reveal delay={0.12} className="h-full">
          <TiltCard intensity={6} className="h-full rounded-3xl">
            <div className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-blue-700 to-ink p-8 text-white shadow-2xl shadow-primary/30">
              <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.06]" />
              <div className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                <GraduationCap className="h-7 w-7" />
              </div>
              <h2 className="relative text-2xl font-bold">Interested in free training?</h2>
              <p className="relative mt-3 flex-1 text-white/80">
                Training applications go through our application page, so you can track your status and take the
                entrance assessment.
              </p>
              <Button asChild size="lg" variant="secondary" className="relative mt-8 self-start rounded-full px-6">
                <Link href="/apply">
                  Apply for training
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </TiltCard>
        </Reveal>
      </section>
    </main>
  );
}
