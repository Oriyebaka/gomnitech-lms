import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { env } from "../src/lib/env";

async function seedSuperAdmin() {
  if (!env.SEED_SUPER_ADMIN_EMAIL || !env.SEED_SUPER_ADMIN_PASSWORD) {
    console.warn(
      "Skipping SUPER_ADMIN seed: SEED_SUPER_ADMIN_EMAIL / SEED_SUPER_ADMIN_PASSWORD not set in backend/.env"
    );
    return;
  }

  const passwordHash = await bcrypt.hash(env.SEED_SUPER_ADMIN_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: { email: env.SEED_SUPER_ADMIN_EMAIL },
    update: {},
    create: {
      name: "Gomnitech Admin",
      email: env.SEED_SUPER_ADMIN_EMAIL,
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
      lastLoginAt: null,
      archivedAt: null,
    },
  });

  console.log(`SUPER_ADMIN ready: ${admin.email}`);
  return admin;
}

async function seedTrainings() {
  const trainings = [
    {
      title: "Cybersecurity Fundamentals",
      slug: "cybersecurity-fundamentals",
      description:
        "An entry-level course covering the core concepts of cybersecurity: threats, safe practices, basic network and account hygiene. No prior experience required.",
      level: "BEGINNER" as const,
      capacity: 50,
      coverImage: "/assets/images/trainings/cybersecurity.jpg",
      startDate: new Date("2026-11-02"),
    },
    {
      title: "Network Security Essentials",
      slug: "network-security-essentials",
      description:
        "Builds on the fundamentals with hands-on coverage of network defense: firewalls, VPNs, intrusion detection and secure network design.",
      level: "INTERMEDIATE" as const,
      capacity: 40,
      coverImage: "/assets/images/trainings/network-security.jpg",
      startDate: new Date("2026-11-16"),
    },
    {
      title: "Advanced Penetration Testing",
      slug: "advanced-penetration-testing",
      description:
        "A practical, offensive-security track for experienced learners: reconnaissance, exploitation, privilege escalation and reporting, aligned with real engagements.",
      level: "ADVANCED" as const,
      capacity: 25,
      coverImage: "/assets/images/trainings/ethical-hacking.jpg",
      startDate: new Date("2026-12-07"),
    },
  ];

  const created = [];
  for (const training of trainings) {
    const record = await prisma.training.upsert({
      where: { slug: training.slug },
      update: {
        description: training.description,
        coverImage: training.coverImage,
        startDate: training.startDate,
        capacity: training.capacity,
      },
      create: {
        title: training.title,
        slug: training.slug,
        description: training.description,
        level: training.level,
        coverImage: training.coverImage,
        startDate: training.startDate,
        capacity: training.capacity,
        isActive: true,
        archivedAt: null,
      },
    });
    created.push(record);
  }

  console.log(`Trainings ready: ${created.map((t) => t.slug).join(", ")}`);
  return created;
}

async function seedAssessment(trainingId: string) {
  const existing = await prisma.assessment.findFirst({
    where: { title: "Cybersecurity Fundamentals — Entrance Assessment", trainingId },
  });

  if (existing) {
    console.log("Sample assessment already present, skipping.");
    return existing;
  }

  const assessment = await prisma.assessment.create({
    data: {
      title: "Cybersecurity Fundamentals — Entrance Assessment",
      trainingId,
      level: "BEGINNER",
      passMark: 60,
      durationMinutes: 30,
      isActive: true,
      showExplanations: true,
      archivedAt: null,
    },
  });

  const questions: Array<{
    text: string;
    options: string[];
    correctIndex: number;
    order: number;
    explanation?: string;
  }> = [
    {
      text: "What does the term 'phishing' refer to?",
      options: [
        "A technique to speed up network traffic",
        "A fraudulent attempt to obtain sensitive information by pretending to be trustworthy",
        "A type of firewall configuration",
        "A method of encrypting files",
      ],
      correctIndex: 1,
      order: 1,
      explanation:
        "Phishing uses deceptive messages, often email, to trick people into revealing credentials or other sensitive data.",
    },
    {
      text: "Which of these is the strongest password?",
      options: ["password123", "Tr0ub4dor&3xplor3!", "qwerty", "123456789"],
      correctIndex: 1,
      order: 2,
      explanation: "Longer passwords mixing character types and avoiding common words resist guessing and brute force attacks.",
    },
    {
      text: "What is two-factor authentication (2FA)?",
      options: [
        "Using two different passwords for one account",
        "Logging in from two devices at once",
        "Verifying identity using two different factors, such as a password and a one-time code",
        "A firewall rule that blocks two IP addresses",
      ],
      correctIndex: 2,
      order: 3,
    },
    {
      text: "What is the primary purpose of a firewall?",
      options: [
        "To speed up internet connections",
        "To monitor and control incoming and outgoing network traffic based on rules",
        "To back up files automatically",
        "To compress large files",
      ],
      correctIndex: 1,
      order: 4,
    },
    {
      text: "Why should software and operating systems be kept up to date?",
      options: [
        "Updates are purely cosmetic",
        "Updates often patch known security vulnerabilities",
        "Updates always add new unrelated features",
        "Updates are only needed once a year",
      ],
      correctIndex: 1,
      order: 5,
    },
  ];

  await prisma.question.createMany({
    data: questions.map((q) => ({
      assessmentId: assessment.id,
      text: q.text,
      options: q.options,
      correctIndex: q.correctIndex,
      order: q.order,
      explanation: q.explanation ?? null,
      archivedAt: null,
    })),
  });

  console.log(`Sample assessment created with ${questions.length} questions.`);
  return assessment;
}

async function main() {
  await seedSuperAdmin();
  const trainings = await seedTrainings();
  const beginnerTraining = trainings.find((t) => t.slug === "cybersecurity-fundamentals");
  if (beginnerTraining) {
    await seedAssessment(beginnerTraining.id);
  }
}

main()
  .then(async () => {
    console.log("Seed complete.");
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  });
