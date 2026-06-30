"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  HeartHandshake,
  Instagram,
  Landmark,
  Leaf,
  Linkedin,
  LockKeyhole,
  MailCheck,
  MapPin,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  Twitter,
  UserCheck,
  Users,
} from "lucide-react";
import styles from "./page.module.css";

const navigation = [
  { href: "#why", label: "Why SAANJH" },
  { href: "#safety", label: "Safety" },
  { href: "#how-it-works", label: "How it Works" },
  { href: "#faq", label: "FAQ" },
];

const trustPoints = [
  {
    icon: ShieldCheck,
    title: "Verified Members",
    copy: "Real people. Real intentions.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy First",
    copy: "Your data stays private and secure.",
  },
  {
    icon: HeartHandshake,
    title: "Compatibility Focused",
    copy: "Thoughtful matches that truly fit.",
  },
];

const workflowSteps = [
  {
    number: "01",
    icon: ShieldCheck,
    title: "Verified, always",
    copy:
      "Every member goes through trust checks so you connect with genuine people, not guesswork.",
  },
  {
    number: "02",
    icon: UserCheck,
    title: "Profiles with depth",
    copy:
      "Prompts, interests, intent, and life details help you understand the person behind the photo.",
  },
  {
    number: "03",
    icon: Users,
    title: "Curated just for you",
    copy:
      "We use compatibility and intent to bring you a small set of handpicked matches each day.",
  },
  {
    number: "04",
    icon: MessageCircleHeart,
    title: "Safer conversations",
    copy:
      "Chats open with intention, and privacy tools keep reporting and blocking close at hand.",
  },
];

type WaitlistStats = {
  totalEntries: number;
  formattedTotal: string;
  headlineTotal: string;
  citiesPreparing: number;
  foundingInterestScore: string;
};

type WaitlistFormState = {
  fullName: string;
  phoneNumber: string;
  email: string;
  city: string;
  intent: string;
};

type WaitlistSubmitResponse = {
  status: "joined" | "already_joined";
  message: string;
  entry: {
    waitlistId: string;
    fullName: string;
    city: string;
    createdAt: string;
  };
  stats: WaitlistStats;
};

const WAITLIST_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:4000/api/v1";

const defaultWaitlistStats: WaitlistStats = {
  totalEntries: 102387,
  formattedTotal: "1,02,387",
  headlineTotal: "1.0L+",
  citiesPreparing: 54,
  foundingInterestScore: "4.8/5",
};

const faqs = [
  {
    id: "launch",
    question: "When will SAANJH launch?",
    answer:
      "We're opening city by city. Join the waitlist and we'll let you know as soon as early access opens near you.",
  },
  {
    id: "pricing",
    question: "Is SAANJH free to use?",
    answer:
      "The early access release is focused on trust, onboarding, and meaningful matching. Pricing decisions, if any, come later.",
  },
  {
    id: "difference",
    question: "How is SAANJH different?",
    answer:
      "SAANJH is designed around depth, verification, and curated recommendations rather than endless swiping and noisy gamification.",
  },
  {
    id: "safety",
    question: "How do you ensure safety?",
    answer:
      "Verification, reporting, blocking, moderation review, and privacy-first handling are built into the core experience from day one.",
  },
];

function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      className={styles.brandMark}
      viewBox="0 0 64 64"
      fill="none"
    >
      <path
        d="M32 8c4.4 8.8 4.4 15.2 0 24-4.4-8.8-4.4-15.2 0-24Z"
        fill="currentColor"
      />
      <path
        d="M32 56c-4.4-8.8-4.4-15.2 0-24 4.4 8.8 4.4 15.2 0 24Z"
        fill="currentColor"
      />
      <path
        d="M8 32c8.8-4.4 15.2-4.4 24 0-8.8 4.4-15.2 4.4-24 0Z"
        fill="currentColor"
      />
      <path
        d="M56 32c-8.8 4.4-15.2 4.4-24 0 8.8-4.4 15.2-4.4 24 0Z"
        fill="currentColor"
      />
      <path
        d="M17 17c8.1.9 13.1 3.7 18 10-8.1-.9-13.1-3.7-18-10Z"
        fill="currentColor"
      />
      <path
        d="M47 47c-8.1-.9-13.1-3.7-18-10 8.1.9 13.1 3.7 18 10Z"
        fill="currentColor"
      />
      <path
        d="M47 17c-.9 8.1-3.7 13.1-10 18 .9-8.1 3.7-13.1 10-18Z"
        fill="currentColor"
      />
      <path
        d="M17 47c.9-8.1 3.7-13.1 10-18-.9 8.1-3.7 13.1-10 18Z"
        fill="currentColor"
      />
      <circle cx="32" cy="32" r="4.5" fill="currentColor" />
    </svg>
  );
}

function LeafOrnament({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 220 160"
      fill="none"
    >
      <g opacity="0.8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M32 148c12-42 34-71 66-86" />
        <path d="M98 64c10-12 22-24 38-36" />
        <path d="M77 79c-14-4-29-15-42-32 19-1 35 4 48 17" />
        <path d="M116 48c-16-5-32-18-42-38 22 0 38 10 49 27" />
        <path d="M144 42c5-18 19-33 41-42 0 23-10 39-29 49" />
        <path d="M64 107c-15 0-31-7-48-20 20-6 37-3 51 9" />
        <path d="M101 96c-3-18 4-37 20-56 11 20 11 39 0 58" />
        <path d="M130 77c14 1 29 10 46 28-20 4-37-1-50-14" />
        <path d="M153 94c16 6 31 20 43 45-22-2-38-13-47-31" />
      </g>
    </svg>
  );
}

export default function Home() {
  const [openFaq, setOpenFaq] = useState(faqs[0].id);
  const [formState, setFormState] = useState<WaitlistFormState>({
    fullName: "",
    phoneNumber: "",
    email: "",
    city: "",
    intent: "",
  });
  const [waitlistStats, setWaitlistStats] =
    useState<WaitlistStats>(defaultWaitlistStats);
  const [waitlistResult, setWaitlistResult] =
    useState<WaitlistSubmitResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadWaitlistStats() {
      try {
        const response = await fetch(`${WAITLIST_API_BASE_URL}/waitlist/stats`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as WaitlistStats;
        setWaitlistStats(data);
      } catch {
        if (controller.signal.aborted) {
          return;
        }
      }
    }

    void loadWaitlistStats();

    return () => {
      controller.abort();
    };
  }, []);

  function handleFieldChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    const fieldName = event.target.name as keyof WaitlistFormState;
    const fieldValue = event.target.value;

    setFormState((current) => ({
      ...current,
      [fieldName]: fieldValue,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(`${WAITLIST_API_BASE_URL}/waitlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });
      const data = (await response.json()) as
        | WaitlistSubmitResponse
        | { message?: string };

      if (!response.ok) {
        throw new Error(
          "message" in data && typeof data.message === "string"
            ? data.message
            : "We could not save your waitlist request right now.",
        );
      }

      setWaitlistResult(data as WaitlistSubmitResponse);
      setWaitlistStats((data as WaitlistSubmitResponse).stats);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "We could not save your waitlist request right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const liveStats = [
    { value: "100%", label: "Profiles reviewed before trust badges appear" },
    { value: waitlistStats.headlineTotal, label: "People already on the early-access list" },
    {
      value: `${waitlistStats.citiesPreparing}+`,
      label: "Cities we are preparing for launch",
    },
    {
      value: waitlistStats.foundingInterestScore,
      label: "Early community interest rating",
    },
  ];

  return (
    <main className={styles.page}>
      <LeafOrnament className={styles.leafTopLeft} />
      <LeafOrnament className={styles.leafTopRight} />
      <LeafOrnament className={styles.leafBottomRight} />

      <section className={styles.heroCard}>
        <nav className={styles.nav}>
          <a href="#top" className={styles.brand}>
            <BrandMark />
            <span className={styles.brandText}>SAANJH</span>
          </a>
          <div className={styles.navLinks}>
            {navigation.map((item) => (
              <a key={item.href} href={item.href} className={styles.navLink}>
                {item.label}
              </a>
            ))}
          </div>
          <a href="#waitlist" className={styles.navButton}>
            Join Waitlist
          </a>
        </nav>

        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.heroLead}>
              Meaningful connections. Built on <span>trust.</span>
            </p>
            <p className={styles.heroText}>
              SAANJH is a relationship-first dating app for Indians seeking serious,
              long-term relationships.
            </p>

            <div className={styles.proofList}>
              {trustPoints.map(({ icon: Icon, title, copy }) => (
                <article key={title} className={styles.proofItem}>
                  <Icon className={styles.proofIcon} strokeWidth={1.7} />
                  <div>
                    <h2>{title}</h2>
                    <p>{copy}</p>
                  </div>
                </article>
              ))}
            </div>

            <a href="#waitlist" className={styles.primaryAction}>
              Join the Waitlist
            </a>
            <p className={styles.legalNote}>Early access for our founding community.</p>
          </div>

          <div className={styles.heroMedia}>
            <div className={styles.heroFrame}>
              <Image
                src="/images/hero-scene.png"
                alt="A serene lakeside pavilion at sunrise"
                fill
                className={styles.heroPhoto}
                priority
              />
            </div>
            <div className={styles.highlightCard} id="why">
              <div className={styles.highlightCopy}>
                <h2>Relationships deserve more than swipes.</h2>
                <p>
                  We go beyond surface level. With verified profiles, in-depth
                  onboarding, and curated matches, SAANJH helps you find someone
                  who shares your values and life goals.
                </p>
              </div>
              <div className={styles.highlightImage}>
                <Image
                  src="/images/couple-scene.png"
                  alt="A couple seated by a calm lakeside at sunset"
                  fill
                  className={styles.heroPhoto}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.pressStrip}>
          <span className={styles.pressLabel}>As featured in</span>
          <div className={styles.pressLogos}>
            {["YourStory", "The Hindu", "mint", "Vogue", "The Times", "India Today"].map(
              (label) => (
                <span key={label} className={styles.pressLogo}>
                  {label}
                </span>
              ),
            )}
          </div>
        </div>
      </section>

      <section className={styles.section} id="how-it-works">
        <div className={styles.sectionHeading}>
          <h2>How SAANJH works</h2>
          <p>Designed for people who are ready for something real.</p>
        </div>

        <div className={styles.workflowGrid}>
          <div className={styles.workflowList}>
            {workflowSteps.map(({ icon: Icon, number, title, copy }) => (
              <article key={title} className={styles.workflowItem}>
                <div className={styles.workflowIndex}>{number}</div>
                <div className={styles.workflowIconWrap}>
                  <Icon className={styles.workflowIcon} strokeWidth={1.7} />
                </div>
                <div className={styles.workflowContent}>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </article>
            ))}
          </div>

          <div className={styles.workflowVisuals}>
            <article className={styles.visualCard}>
              <div className={styles.visualMedia}>
                <Image
                  src="/images/verified-member.png"
                  alt="A woman smiling while checking her phone"
                  fill
                  className={styles.heroPhoto}
                />
              </div>
              <span className={styles.visualBadge}>
                <ShieldCheck size={16} strokeWidth={2} />
                Verified profile
              </span>
            </article>

            <article className={styles.profileCard}>
              <h3>About me</h3>
              <div className={styles.pillRow}>
                <span className={styles.pill}>Life partner</span>
                <span className={styles.pill}>Long-term</span>
              </div>
              <p>
                I believe in kindness, growth, and building a life together with care.
              </p>
              <div className={styles.iconRow}>
                <HeartHandshake size={18} strokeWidth={1.8} />
                <Landmark size={18} strokeWidth={1.8} />
                <Leaf size={18} strokeWidth={1.8} />
              </div>
            </article>

            <article className={styles.visualCard}>
              <div className={styles.visualMedia}>
                <Image
                  src="/images/curated-member.png"
                  alt="A smiling man in a muted forest-green overshirt"
                  fill
                  className={styles.heroPhoto}
                />
              </div>
              <span className={styles.matchBadge}>87% compatibility</span>
            </article>

            <article className={styles.messageCard} id="safety">
              <p>{"It's great to connect. Would love to know more about your interests."}</p>
              <div className={styles.messageMeta}>
                <span>Private and respectful</span>
                <LockKeyhole size={16} strokeWidth={1.8} />
              </div>
            </article>
          </div>
        </div>

        <div className={styles.promiseCard}>
          <div className={styles.promiseIcon}>
            <ShieldCheck size={28} strokeWidth={1.8} />
          </div>
          <div className={styles.promiseCopy}>
            <h3>Your safety. Our promise.</h3>
            <p>
              {"We're committed to building a safer experience for India with zero "}
              tolerance for fake profiles, harassment, or misuse.
            </p>
          </div>
          <a href="#faq" className={styles.promiseLink}>
            Learn more about safety
          </a>
        </div>

        <div className={styles.statsGrid}>
          {liveStats.map((stat) => (
            <article key={stat.label} className={styles.statCard}>
              <h3>{stat.value}</h3>
              <p>{stat.label}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} id="waitlist">
        <div className={styles.waitlistGrid}>
          <div className={styles.formCard}>
            <div className={styles.formHeader}>
              <h2>Be one of the first.</h2>
              <p>Join the SAANJH waitlist and get early access when we launch in your city.</p>
            </div>

            {waitlistResult ? (
              <div className={styles.successCard} aria-live="polite">
                <MailCheck size={28} strokeWidth={1.8} />
                <h3>
                  {waitlistResult.status === "already_joined"
                    ? "You're already on the list."
                    : "You're on the list."}
                </h3>
                <p>
                  {waitlistResult.status === "already_joined"
                    ? `We already have your interest saved for ${waitlistResult.entry.city}. We'll reach out when early access opens nearby.`
                    : `We'll reach out when early access opens in ${waitlistResult.entry.city}, along with what to expect first.`}
                </p>
                <span className={styles.successMeta}>
                  {waitlistResult.entry.waitlistId} - {waitlistStats.formattedTotal} early-access
                  requests
                </span>
              </div>
            ) : (
              <form
                className={styles.formGrid}
                onSubmit={handleSubmit}
                aria-busy={isSubmitting}
              >
                <label className={styles.field}>
                  <span>Full name</span>
                  <input
                    className={styles.input}
                    type="text"
                    name="fullName"
                    value={formState.fullName}
                    onChange={handleFieldChange}
                    autoComplete="name"
                    placeholder="Enter your full name"
                    required
                  />
                </label>
                <label className={styles.field}>
                  <span>Phone number</span>
                  <input
                    className={styles.input}
                    type="tel"
                    name="phoneNumber"
                    value={formState.phoneNumber}
                    onChange={handleFieldChange}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+91 Enter your mobile number"
                    required
                  />
                </label>
                <label className={styles.field}>
                  <span>Email address</span>
                  <input
                    className={styles.input}
                    type="email"
                    name="email"
                    value={formState.email}
                    onChange={handleFieldChange}
                    autoComplete="email"
                    placeholder="Enter your email address"
                    required
                  />
                </label>
                <div className={styles.formRow}>
                  <label className={styles.field}>
                    <span>City</span>
                    <select
                      className={styles.select}
                      name="city"
                      value={formState.city}
                      onChange={handleFieldChange}
                      required
                    >
                      <option value="" disabled>
                        Select your city
                      </option>
                      <option value="Bengaluru">Bengaluru</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Mumbai">Mumbai</option>
                      <option value="Pune">Pune</option>
                    </select>
                  </label>
                  <label className={styles.field}>
                    <span>{"I'm looking for"}</span>
                    <select
                      className={styles.select}
                      name="intent"
                      value={formState.intent}
                      onChange={handleFieldChange}
                      required
                    >
                      <option value="" disabled>
                        Select intent
                      </option>
                      <option value="Serious relationship">Serious relationship</option>
                      <option value="Marriage-minded dating">Marriage-minded dating</option>
                      <option value="Life partner">Life partner</option>
                    </select>
                  </label>
                </div>
                {submitError ? (
                  <p className={styles.errorText} aria-live="polite">
                    {submitError}
                  </p>
                ) : null}
                <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                  {isSubmitting ? "Joining..." : "Join the Waitlist"}
                </button>
                <p className={styles.privacyNote}>
                  <LockKeyhole size={14} strokeWidth={1.8} />
                  We respect your privacy. No spam, ever.
                </p>
              </form>
            )}
          </div>

          <aside className={styles.socialCard}>
            <div className={styles.socialHeader}>
              <Sparkles size={18} strokeWidth={1.8} />
              <span>A community that believes in meaningful connections</span>
            </div>
            <div className={styles.avatarRow}>
              {["A", "N", "R", "T", "S", "M"].map((label) => (
                <span key={label} className={styles.avatarCircle}>
                  {label}
                </span>
              ))}
              <span className={styles.waitlistBubble}>
                <strong>{waitlistStats.headlineTotal}</strong>
                <span>on waitlist</span>
              </span>
            </div>
            <blockquote className={styles.quote}>
              {'"Finally, a platform that puts intention and safety first."'}
            </blockquote>
            <p className={styles.quoteAttribution}>Early community member</p>
            <div className={styles.socialMeta}>
              <MapPin size={16} strokeWidth={1.8} />
              <span>Expanding across {waitlistStats.citiesPreparing}+ cities in India.</span>
            </div>
          </aside>
        </div>

        <div className={styles.faqSection} id="faq">
          <div className={styles.sectionHeading}>
            <h2>Frequently asked questions</h2>
            <p>{"More questions? Reach us through the waitlist and we'll reply with care."}</p>
          </div>
          <div className={styles.faqList}>
            {faqs.map((item) => {
              const isOpen = openFaq === item.id;

              return (
                <article key={item.id} className={styles.faqItem}>
                  <button
                    type="button"
                    className={styles.faqTrigger}
                    onClick={() => setOpenFaq(isOpen ? "" : item.id)}
                    aria-expanded={isOpen}
                    aria-controls={`${item.id}-panel`}
                  >
                    <span>{item.question}</span>
                    <ChevronDown className={isOpen ? styles.chevronOpen : ""} size={18} />
                  </button>
                  <div
                    id={`${item.id}-panel`}
                    className={isOpen ? styles.faqPanelOpen : styles.faqPanel}
                  >
                    <p>{item.answer}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <a href="#top" className={styles.brand}>
            <BrandMark />
            <span className={styles.brandText}>SAANJH</span>
          </a>
          <p>Meaningful connections. Built on trust.</p>
        </div>

        <div className={styles.footerGrid}>
          <div>
            <h3>Company</h3>
            <a href="#why">About us</a>
            <a href="#how-it-works">How it works</a>
            <a href="#waitlist">Join waitlist</a>
          </div>
          <div>
            <h3>Safety</h3>
            <a href="#safety">Safety center</a>
            <a href="#faq">Privacy policy</a>
            <a href="#faq">Community guidelines</a>
          </div>
          <div>
            <h3>Support</h3>
            <a href="#faq">Help center</a>
            <a href="#waitlist">Contact us</a>
            <a href="#faq">Report an issue</a>
          </div>
          <div>
            <h3>Follow us</h3>
            <div className={styles.socialLinks}>
              <a href="https://instagram.com" aria-label="Instagram" target="_blank" rel="noreferrer">
                <Instagram size={18} strokeWidth={1.8} />
              </a>
              <a href="https://www.linkedin.com" aria-label="LinkedIn" target="_blank" rel="noreferrer">
                <Linkedin size={18} strokeWidth={1.8} />
              </a>
              <a href="https://x.com" aria-label="Twitter" target="_blank" rel="noreferrer">
                <Twitter size={18} strokeWidth={1.8} />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
