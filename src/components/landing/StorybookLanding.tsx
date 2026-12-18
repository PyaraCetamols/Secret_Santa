import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Gift, ListChecks, Lock, Moon, ShieldCheck, Snowflake, Sparkles, Users } from 'lucide-react';

const STEPS = [
  {
    num: 'Chapter I',
    title: 'Create your event',
    body: 'Set your budget, add a date, and invite your favourite people.',
  },
  {
    num: 'Chapter II',
    title: 'Let the magic happen',
    body: 'Everyone joins, adds their wishlist, and gets a secret assignment.',
  },
  {
    num: 'Chapter III',
    title: "Make someone's Christmas",
    body: "Discover who you're gifting and surprise them with something special.",
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Fair Secret Draw',
    body: 'Everyone gets one person to surprise. No one gets themselves, and the assignments stay secret.',
  },
  {
    icon: ListChecks,
    title: 'Personal Wishlists',
    body: 'Share gift ideas to make choosing the perfect present easier.',
  },
  {
    icon: Lock,
    title: 'Keep It Secret',
    body: "Your assignment stays private. The organiser doesn't get to spoil the surprise.",
  },
  {
    icon: Users,
    title: 'Everyone Together',
    body: "Bring friends, family, or colleagues together, even when they're miles apart.",
  },
];

export function StorybookLanding() {
  return (
    <main className="sb-main">
      {/* In-page anchor strip */}
      <nav
        aria-label="Landing sections"
        className="flex flex-wrap items-center gap-6 pb-6 mb-10 border-b border-[#F4E7CF]/15 text-[10px] font-medium tracking-[0.2em] uppercase text-[#F4E7CF]/65"
      >
        <a href="#how-it-works" className="hover:text-[#E3C07F] transition-colors">
          How It Works
        </a>
        <a href="#features" className="hover:text-[#E3C07F] transition-colors">
          Features
        </a>
        <a href="#about" className="hover:text-[#E3C07F] transition-colors">
          The Story
        </a>
        <a href="#privacy" className="hover:text-[#E3C07F] transition-colors">
          Privacy
        </a>
      </nav>

      {/* Section 1: Hero */}
      <section className="hero pb-10 border-b border-[#F4E7CF]/15">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="starline">
            <Moon className="w-3.5 h-3.5 text-[#E3C07F]" />
            <span>A Christmas Storybook</span>
          </p>
          <h1 className="sb-h1">
            Make this Christmas a little <em>more magical.</em>
          </h1>
          <p className="text-base text-[#F4E7CF]/75 max-w-xl mb-8 leading-relaxed">
            Bring your friends, family, or colleagues together for a Secret Santa celebration,
            wherever everyone may be. We&apos;ll take care of the draw, so you can focus on the
            joy of giving.
          </p>
          <div className="actions">
            <Link to="/create-event" className="btn btn-cream">
              <Gift className="w-4 h-4" />
              Create a Secret Santa
            </Link>
            <Link to="/join" className="btn btn-ghost">
              Join an Event
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="window"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <img
            alt="Snow-covered village at night with lit windows"
            src="/assets/storybook-village.svg"
          />
          <span className="sill" aria-hidden="true" />
        </motion.div>
      </section>

      {/* Section 2: How It Works */}
      <section id="how-it-works" className="py-16 border-b border-[#F4E7CF]/15 scroll-mt-8">
        <div className="sect mb-10">
          <h2>A little magic in three simple steps.</h2>
          <span>How It Works</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map((step) => (
            <div key={step.num} className="sb-surface">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#E3C07F] block mb-2">
                {step.num}
              </span>
              <h3 className="font-['Fraunces'] text-2xl font-normal m-0 mb-2.5 text-[#F4E7CF]">
                {step.title}
              </h3>
              <p className="text-sm text-[#F4E7CF]/70 m-0 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Features */}
      <section id="features" className="py-16 border-b border-[#F4E7CF]/15 scroll-mt-8">
        <div className="sect mb-10">
          <h2>Everything you need for a little Christmas magic.</h2>
          <span>Four Chapters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="sb-surface flex items-start gap-4 hover:border-[#E3C07F]/50 transition-colors"
              >
                <span className="w-10 h-10 rounded-full border border-[#E3C07F]/55 flex items-center justify-center text-[#E3C07F] shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-['Fraunces'] text-xl font-normal m-0 mb-1.5 text-[#F4E7CF]">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#F4E7CF]/70 m-0 leading-relaxed">{feat.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Emotional Christmas Section */}
      <section id="about" className="py-16 border-b border-[#F4E7CF]/15 scroll-mt-8">
        <div className="letter-card max-w-3xl mx-auto text-center !py-12 !px-8">
          <span className="seal" aria-hidden="true">
            SS
          </span>
          <p className="k">Winter&apos;s warmth</p>
          <h2 className="font-['Fraunces'] text-3xl sm:text-5xl font-light italic m-0 mb-4 text-[#22201A]">
            A little surprise. A lot of Christmas joy.
          </h2>
          <div className="flex items-center justify-center gap-3 my-4">
            <span className="h-px w-16 bg-[#22201A]/20" />
            <Snowflake className="w-3.5 h-3.5 text-[#8A6A2F]" />
            <span className="h-px w-16 bg-[#22201A]/20" />
          </div>
          <p className="text-base text-[#6E6A5C] max-w-xl mx-auto m-0 leading-relaxed">
            Christmas isn&apos;t just about the gifts. It&apos;s about the people, the laughter,
            and the little moments that bring everyone closer.
          </p>
        </div>
      </section>

      {/* Section 5: Privacy and Trust */}
      <section id="privacy" className="py-16 border-b border-[#F4E7CF]/15 scroll-mt-8">
        <div className="sb-surface max-w-3xl mx-auto flex flex-col sm:flex-row items-center gap-6">
          <div className="w-14 h-14 rounded-full border border-[#E3C07F]/60 flex items-center justify-center text-[#E3C07F] shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#E3C07F] m-0 mb-1">
              Privacy &amp; Trust
            </p>
            <h2 className="font-['Fraunces'] text-3xl font-normal m-0 mb-2">
              The secret stays secret.
            </h2>
            <p className="text-sm text-[#F4E7CF]/75 m-0 leading-relaxed">
              Secret Santa, Sorted keeps assignments private, so everyone can enjoy the excitement
              of discovering their surprise.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: Final CTA */}
      <section className="py-16 text-center">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#E3C07F] mb-3">
          Turn the page
        </p>
        <h2 className="font-['Fraunces'] text-4xl sm:text-5xl font-light m-0 mb-3">
          Ready to make someone&apos;s Christmas?
        </h2>
        <p className="text-base text-[#F4E7CF]/70 max-w-lg mx-auto mb-8">
          Bring your favourite people together and let the gift-giving magic begin.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link to="/create-event" className="btn btn-cream">
            Create Your Event
          </Link>
          <Link to="/join" className="btn btn-ghost">
            Join an Event
          </Link>
        </div>
      </section>
    </main>
  );
}
