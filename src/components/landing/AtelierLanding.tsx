import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Gift, ListChecks, Lock, ShieldCheck, Sparkles, Users } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Create your event',
    body: 'Set your budget, add a date, and invite your favourite people.',
  },
  {
    num: '02',
    title: 'Let the magic happen',
    body: 'Everyone joins, adds their wishlist, and gets a secret assignment.',
  },
  {
    num: '03',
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

export function AtelierLanding() {
  return (
    <main className="at-main">
      {/* In-page anchor strip */}
      <nav
        aria-label="Landing sections"
        className="flex flex-wrap items-center gap-6 pb-6 mb-10 border-b border-[#1B2A22]/15 text-[10.5px] font-medium tracking-[0.2em] uppercase text-[#54695B]"
      >
        <a href="#how-it-works" className="hover:text-[#17402C] transition-colors">
          How It Works
        </a>
        <a href="#features" className="hover:text-[#17402C] transition-colors">
          Features
        </a>
        <a href="#about" className="hover:text-[#17402C] transition-colors">
          The Spirit
        </a>
        <a href="#privacy" className="hover:text-[#17402C] transition-colors">
          Privacy
        </a>
      </nav>

      {/* Section 1: Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pb-16 border-b border-[#1B2A22]/20">
        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="dateline mb-5">
            <span>The Gift Atelier</span>
            <span className="d" aria-hidden="true" />
            <span>Christmas 2026</span>
          </p>
          <h1 className="at-h1 !mb-5">
            Make this Christmas a little <em>more magical.</em>
          </h1>
          <p className="text-base leading-relaxed text-[#54695B] max-w-xl mb-8">
            Bring your friends, family, or colleagues together for a Secret Santa celebration,
            wherever everyone may be. We&apos;ll take care of the draw, so you can focus on the
            joy of giving.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/create-event" className="at-btn">
              <Gift className="w-4 h-4" />
              Create a Secret Santa
            </Link>
            <Link to="/join" className="at-btn-outline">
              Join an Event
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="lg:col-span-5 flex flex-col items-center"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="ticket w-full max-w-sm">
            <span className="seal" aria-hidden="true">
              SS
            </span>
            <img
              src="/assets/atelier-gift.svg"
              alt="Engraved Christmas gift with cranberry ribbon"
              className="w-36 h-36 mx-auto mb-3 object-contain mix-blend-multiply"
            />
            <p className="k">Sealed &amp; Sorted</p>
            <h2>Every parcel kept private</h2>
            <p className="tmeta">
              <span>Wishlists</span>
              <span className="d" />
              <span>Restrictions</span>
              <span className="d" />
              <span>Private Reveal</span>
            </p>
            <div className="hair" />
            <p className="font-['Caveat'] text-xl text-[#54695B] m-0">
              only you open your own envelope
            </p>
          </div>
        </motion.div>
      </section>

      {/* Section 2: How It Works */}
      <section id="how-it-works" className="py-16 border-b border-[#1B2A22]/20 scroll-mt-8">
        <div className="sec mb-10">
          <h2>A little magic in three simple steps.</h2>
          <span>How It Works</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map((step) => (
            <div key={step.num} className="at-card flex flex-col justify-between">
              <div>
                <span className="idx block mb-3">{step.num}</span>
                <h3 className="font-['Playfair_Display'] text-2xl font-medium mb-2.5 m-0">
                  {step.title}
                </h3>
                <p className="text-sm text-[#54695B] m-0 leading-relaxed">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Features */}
      <section id="features" className="py-16 border-b border-[#1B2A22]/20 scroll-mt-8">
        <div className="sec mb-10">
          <h2>Everything you need for a little Christmas magic.</h2>
          <span>Four Essentials</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="at-card flex items-start gap-4 hover:border-[#B08A4A] transition-colors"
              >
                <div className="w-10 h-10 rounded-full border border-[#B08A4A] bg-[#F4EBDC] grid place-items-center text-[#17402C] shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-['Playfair_Display'] text-xl font-medium m-0 mb-1.5">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#54695B] m-0 leading-relaxed">{feat.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Emotional Christmas Section */}
      <section id="about" className="py-16 border-b border-[#1B2A22]/20 scroll-mt-8">
        <div className="bg-[#EDE2CB] border border-[#1B2A22]/15 px-8 py-14 sm:px-14 text-center max-w-4xl mx-auto">
          <p className="k mb-3">Why we gather</p>
          <h2 className="font-['Playfair_Display'] text-3xl sm:text-5xl font-normal italic m-0 mb-4">
            A little surprise. A lot of Christmas joy.
          </h2>
          <p className="text-base text-[#54695B] max-w-2xl mx-auto m-0 leading-relaxed">
            Christmas isn&apos;t just about the gifts. It&apos;s about the people, the laughter,
            and the little moments that bring everyone closer.
          </p>
        </div>
      </section>

      {/* Section 5: Privacy and Trust */}
      <section id="privacy" className="py-16 border-b border-[#1B2A22]/20 scroll-mt-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 flex justify-center">
            <div className="sealed max-w-xs w-full">
              <div className="wax">SS</div>
              <h3>Kept under seal</h3>
              <p>
                Each participant sees only their own recipient and their wishlist — never the full
                list.
              </p>
            </div>
          </div>
          <div className="md:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#54695B]">
              <ShieldCheck className="w-4 h-4 text-[#17402C]" />
              <span>Privacy &amp; Trust</span>
            </div>
            <h2 className="font-['Playfair_Display'] text-3xl sm:text-4xl font-medium m-0">
              The secret stays secret.
            </h2>
            <p className="text-base text-[#54695B] max-w-2xl m-0 leading-relaxed">
              Secret Santa, Sorted keeps assignments private, so everyone can enjoy the excitement
              of discovering their surprise.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: Final CTA */}
      <section className="py-16 text-center">
        <p className="k mb-3">Begin your exchange</p>
        <h2 className="font-['Playfair_Display'] text-4xl sm:text-5xl font-medium m-0 mb-3">
          Ready to make someone&apos;s Christmas?
        </h2>
        <p className="text-base text-[#54695B] max-w-lg mx-auto mb-8">
          Bring your favourite people together and let the gift-giving magic begin.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link to="/create-event" className="at-btn">
            Create Your Event
          </Link>
          <Link to="/join" className="at-btn-outline">
            Join an Event
          </Link>
        </div>
      </section>
    </main>
  );
}
