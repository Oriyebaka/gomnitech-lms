import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";

const COLUMNS = [
  {
    title: "Quick Links",
    links: [
      { href: "/about", label: "About Us" },
      { href: "/trainings", label: "Free Training" },
      { href: "/apply", label: "Apply" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Services",
    links: [
      { href: "/services#support", label: "IT Support & Help Desk" },
      { href: "/services#security", label: "Cybersecurity Solutions" },
      { href: "/services#software", label: "Software Development" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-ink-foreground">
      <div aria-hidden className="brand-pattern absolute inset-0 opacity-[0.03]" />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image
              src="/brand/logo-horizontal-white.png"
              alt="Gomnitech Solutions Ltd."
              width={319}
              height={100}
              className="h-9 w-auto"
            />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
              Delivering technology services with impact and integrity.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h5 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-white">{col.title}</h5>
              <ul className="space-y-3 text-sm text-white/60">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="transition-colors hover:text-secondary">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h5 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-white">Contact Us</h5>
            <a
              href="mailto:info@gomnitechsolutions.com"
              className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-secondary"
            >
              <Mail className="h-4 w-4 text-secondary" />
              info@gomnitechsolutions.com
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Gomnitech Solutions Ltd. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/" className="hover:text-secondary">
              Home
            </Link>
            <Link href="/trainings" className="hover:text-secondary">
              Training
            </Link>
            <Link href="/contact" className="hover:text-secondary">
              Contact
            </Link>
            {/* The only login entry point in the public nav — deliberately
                low-visibility (CLAUDE.md section 9): new accounts are invite
                only, so this is here only for students who already have one. */}
            <Link href="/login" className="hover:text-secondary">
              Student login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
