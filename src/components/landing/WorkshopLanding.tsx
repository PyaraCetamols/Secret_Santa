import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Gift, Link2, ListChecks, Lock, ShieldCheck, Sparkles, Users } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    title: 'Create your event',
    body: 'Set your budget, add a date, and invite your favourite people.',
  },
  {
    num: '2',
    title: 'Let the magic happen',
    body: 'Everyone joins, adds their wishlist, and gets a secret assignment.',
  },
  {
    num: '3',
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

export function WorkshopLanding() {
  return (
    <main className="ws-main">
      {/* In-page anchor strip */}
      <nav
        aria-label="Landing sections"
        className="flex flex-wrap items-center gap-2 mb-8"
      >
        <a
          href="#how-it-works"
          className="h-8 px-3.5 rounded-full inline-flex items-center text-xs font-extrabold border-2 border-[#FFFDF7]/25 text-[#FFFDF7]/85 hover:border-[#F5B940] hover:text-[#F5B940] transition-colors"
        >
          How It Works
        </a>
        <a
          href="#features"
          className="h-8 px-3.5 rounded-full inline-flex items-center text-xs font-extrabold border-2 border-[#FFFDF7]/25 text-[#FFFDF7]/85 hover:border-[#F5B940] hover:text-[#F5B940] transition-colors"
        >
          Features
        </a>
        <a
          href="#about"
          className="h-8 px-3.5 rounded-full inline-flex items-center text-xs font-extrabold border-2 border-[#FFFDF7]/25 text-[#FFFDF7]/85 hover:border-[#F5B940] hover:text-[#F5B940] transition-colors"
        >
          Christmas Joy
        </a>
        <a
          href="#privacy"
          className="h-8 px-3.5 rounded-full inline-flex items-center text-xs font-extrabold border-2 border-[#FFFDF7]/25 text-[#FFFDF7]/85 hover:border-[#F5B940] hover:text-[#F5B940] transition-colors"
        >
          Privacy
        </a>
      </nav>

      {/* Section 1: Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-14 border-b border-[#FFFDF7]/15">
        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#F5B940] text-[#17261E] border-2 border-[#17261E] text-[10.5px] font-extrabold uppercase tracking-wider mb-4">
            North Pole Workshop
          </span>
          <h1 className="ws-h1 !mb-4">Make this Christmas a little more magical.</h1>
          <p className="text-base text-[#FFFDF7]/80 max-w-xl mb-7 leading-relaxed">
            Bring your friends, family, or colleagues together for a Secret Santa celebration,
            wherever everyone may be. We&apos;ll take care of the draw, so you can focus on the
            joy of giving.
          </p>
          <div className="actions">
            <Link to="/create-event" className="btn btn-cran">
              <Gift className="w-4 h-4" />
              Create a Secret Santa
            </Link>
            <Link to="/join" className="btn btn-cream">
              <Link2 className="w-4 h-4" />
              Join an Event
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="lg:col-span-5"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
        >
          <div className="ws-panel p-6 text-center">
            <img
              src="/assets/workshop-parcels.svg"
              alt="Festive wrapped Christmas parcels"
              className="w-full max-w-[260px] mx-auto mb-3"
            />
            <p className="font-['Caveat'] text-2xl text-[#D72C3F] m-0">
              Wrapped, tagged &amp; ready to untie!
            </p>
          </div>
        </motion.div>
      </section>

      {/* Section 2: How It Works */}
      <section id="how-it-works" className="py-14 border-b border-[#FFFDF7]/15 scroll-mt-8">
        <div className="shelfhead mb-6">
          <h2>A little magic in three simple steps.</h2>
          <span>3 simple steps</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((step) => (
            <div key={step.num} className="ws-panel p-6">
              <span className="inline-grid place-items-center w-9 h-9 rounded-full bg-[#D72C3F] text-[#FFFDF7] border-2 border-[#17261E] font-['Fredoka'] text-lg font-semibold mb-3">
                {step.num}
              </span>
              <h3 className="font-['Fredoka'] text-2xl font-medium m-0 mb-2 text-[#17261E]">
                {step.title}
              </h3>
              <p className="text-sm text-[#4E5B50] font-semibold m-0 leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Features */}
      <section id="features" className="py-14 border-b border-[#FFFDF7]/15 scroll-mt-8">
        <div className="shelfhead mb-6">
          <h2>Everything you need for a little Christmas magic.</h2>
          <span>Workshop tools</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl p-5 shadow-[0_6px_0_rgba(0,0,0,0.28)] flex items-start gap-4"
              >
                <span className="w-11 h-11 rounded-xl bg-[#F5B940] border-2 border-[#17261E] grid place-items-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-['Fredoka'] text-xl font-medium m-0 mb-1">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#4E5B50] font-semibold m-0 leading-relaxed">
                    {feat.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 4: Emotional Christmas Section */}
      <section id="about" className="py-14 border-b border-[#FFFDF7]/15 scroll-mt-8">
        <div className="bg-[#07362A] border-[3px] border-[#17261E] rounded-2xl p-8 sm:p-12 text-center max-w-4xl mx-auto shadow-[0_8px_0_rgba(0,0,0,0.3)]">
          <p className="font-['Caveat'] text-2xl text-[#F5B940] m-0 mb-2">
            More than what&apos;s inside the box
          </p>
          <h2 className="font-['Fredoka'] text-3xl sm:text-4xl font-medium m-0 mb-3 text-[#FFFDF7]">
            A little surprise. A lot of Christmas joy.
          </h2>
          <p className="text-base text-[#FFFDF7]/75 max-w-2xl mx-auto m-0 leading-relaxed">
            Christmas isn&apos;t just about the gifts. It&apos;s about the people, the laughter,
            and the little moments that bring everyone closer.
          </p>
        </div>
      </section>

      {/* Section 5: Privacy and Trust */}
      <section id="privacy" className="py-14 border-b border-[#FFFDF7]/15 scroll-mt-8">
        <div className="ws-panel p-7 sm:p-9 flex flex-col md:flex-row items-center gap-6 max-w-4xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-[#D72C3F] text-[#FFFDF7] border-[3px] border-[#17261E] grid place-items-center shrink-0">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h2 className="font-['Fredoka'] text-3xl font-medium m-0 mb-2">
              The secret stays secret.
            </h2>
            <p className="text-sm text-[#4E5B50] font-bold m-0 leading-relaxed">
              Secret Santa, Sorted keeps assignments private, so everyone can enjoy the excitement
              of discovering their surprise.
            </p>
          </div>
        </div>
      </section>

      {/* Section 6: Final CTA */}
      <section className="py-14 text-center">
        <h2 className="font-['Fredoka'] text-4xl sm:text-5xl font-medium m-0 mb-3">
          Ready to make someone&apos;s Christmas?
        </h2>
        <p className="text-base text-[#FFFDF7]/75 max-w-lg mx-auto mb-7">
          Bring your favourite people together and let the gift-giving magic begin.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/create-event" className="btn btn-cran">
            Create Your Event
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/join" className="btn btn-cream">
            Join an Event
          </Link>
        </div>
      </section>
    </main>
  );
}
