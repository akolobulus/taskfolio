import { useEffect, useRef } from 'react';
import { ArrowRight, Lock, RefreshCw, Server, Smartphone } from 'lucide-react';
import {
  checkoffProgressLottie,
  organizeListsLottie,
} from '../lib/lottieAnimations';
import { LottieVisual } from './LottieVisual';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onNavigateTeam: () => void;
}

export function LandingPage({ onNavigateAuth, onNavigateTeam }: LandingPageProps) {
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const syncVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mediaQuery) return;

    const syncMotion = (reduced: boolean) => {
      for (const video of [heroVideoRef.current, syncVideoRef.current]) {
        if (!video) continue;
        if (reduced) {
          video.pause();
        } else {
          void video.play().catch(() => {});
        }
      }
    };

    syncMotion(mediaQuery.matches);
    const handleChange = (e: MediaQueryListEvent) => syncMotion(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xs px-4 sm:px-8 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          Taskfolio
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#workflow"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            How it helps
          </a>
          <a
            href="#capabilities"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Reliability
          </a>
          <a
            href="#security"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Privacy
          </a>
          <a
            href="#faq"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
          <button
            type="button"
            onClick={onNavigateTeam}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Team
          </button>
        </nav>

        <button
          type="button"
          onClick={() => onNavigateAuth('login')}
          className="min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Log in
        </button>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.1] [text-wrap:balance] text-[clamp(2.25rem,4vw,3.5rem)]">
                Stop carrying every half-finished task in your head.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                When work deadlines, groceries, and personal reminders are scattered across sticky notes, open tabs, and your own memory, something important always slips through. Taskfolio gives everything one calm, private home—synced across every device you use.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Start your first list
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('login')}
                  className="min-h-[44px] inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  Already have an account? Log in
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6">
                <div className="rounded-lg bg-white border border-slate-200/80 dark:border-slate-800 overflow-hidden flex items-center justify-center">
                  <video
                    ref={heroVideoRef}
                    src="/assets/aistudio/Businessman_making_to_do_list_f711e1d2.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-label="Illustration animation of a person checking off items on a to-do list notepad"
                    className="w-full max-w-[380px] aspect-square object-contain block"
                  />
                </div>
                <p className="mt-3.5 text-xs text-slate-500 dark:text-slate-400">
                  Keep urgent deadlines visible while completed work clears neatly out of your way.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Empathetic Problem-Solving Workflow */}
        <section
          id="workflow"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-20">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                Built for the way real days actually unfold
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                You should not have to learn a complicated project board just to get through your week. Every view is designed to lower mental clutter and help you focus on what needs attention right now.
              </p>
            </div>

            {/* Step 01 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  01. Separate work, errands, and personal plans so nothing feels tangled
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Lumping grocery runs next to client deadlines makes every list feel overwhelming. Give each area of your day its own space, rename lists whenever priorities shift, and see at a glance how many open tasks are left.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Deleting an old list always asks for confirmation first so important notes are never wiped by a stray click.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-4 sm:p-5">
                  <LottieVisual
                    animationData={organizeListsLottie}
                    label="Animation depicting switching between lists in the sidebar to view each list's tasks"
                    className="w-full max-w-md mx-auto aspect-[18/11]"
                  />
                </div>
              </div>
            </div>

            {/* Step 02 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-4 sm:p-5">
                  <LottieVisual
                    animationData={checkoffProgressLottie}
                    label="Animation depicting checking off a task, striking through its text, and moving it below remaining open tasks"
                    className="w-full max-w-md mx-auto aspect-[18/11]"
                  />
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2 space-y-3">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  02. Clear finished work out of sight and catch deadlines before they catch you
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Staring at an unchanging wall of chores drains your energy. Check off a task to strike it through and move it cleanly below what is still open, drag urgent priorities to the top, or filter down to only what remains.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Optional due dates gently flag overdue open tasks so time-sensitive items never get buried.
                </p>
              </div>
            </div>

            {/* Step 03 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  03. Remember what you wrote on your laptop when you are standing in the store
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  A to-do list trapped on one computer fails the moment you step away from your desk. Every list and task saves directly to your account in Cloud Firestore, so logging in on your phone or another browser shows the exact same list.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your session stays signed in across page refreshes until you choose to log out.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white p-4 sm:p-5 flex items-center justify-center">
                  <video
                    ref={syncVideoRef}
                    src="/assets/aistudio/communication-app-animation-gif-download-9166524_6a3b859d.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    aria-label="Animation depicting tasks syncing between a laptop computer and a mobile phone"
                    className="w-full max-w-[340px] aspect-square object-contain block"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Reliability & Privacy Guarantees */}
        <section
          id="capabilities"
          className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19]"
        >
          <div id="security" className="max-w-6xl mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                A quiet workspace you can actually trust
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Personal tasks often include private errands, plans, and reminders. Taskfolio protects your peace of mind without adding friction.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-2.5">
                <Server className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Never lose a list to a cleared browser
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your lists, task order, due dates, and open counts are persisted in Cloud Firestore—not fragile local storage—so closing a tab never wipes out your week.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-2.5">
                <Lock className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Keep personal plans strictly private
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Signed-out visitors cannot view or reach any list data, and server-side security rules verify your user ID on every request so nobody else can read or edit your tasks.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-2.5">
                <RefreshCw className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Pick up instantly without re-logging in
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Sessions persist across refreshes until you sign out, and if you ever forget a password or prefer one-click Google sign-in, recovery takes seconds.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-2.5">
                <Smartphone className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Comfortable on quick errands or late nights
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Use slide-over list navigation on a phone, keyboard editing and arrow-key reordering on desktop, and switch between light and dark themes in your profile settings.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: FAQ & Closing CTA */}
        <section
          id="faq"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-12">
            <div className="space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Questions people usually ask first
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Plain answers about how your lists, privacy, and devices work together.
              </p>
            </div>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              <div className="py-5 space-y-1.5">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  If I add tasks on my laptop, will they already be on my phone?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Yes. Every list and item is saved directly under your account on the server, so signing in from another phone or browser brings up the exact same state immediately.
                </dd>
              </div>
              <div className="py-5 space-y-1.5">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Can anyone else view or alter my lists by guessing a link?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  No. Signed-out visitors are routed straight to login, and Firestore security rules enforce per-user ownership on every read, query, and edit—blocking unauthorized URLs or requests.
                </dd>
              </div>
              <div className="py-5 space-y-1.5">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  What if I check off a task by mistake?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  One tap on the checkbox brings it straight back into your open tasks and updates your list's open count automatically.
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Ready for a clearer head today?
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Create your account in under a minute and get your open tasks into one calm, reliable place.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateAuth('signup')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Create free account
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
            Taskfolio
          </span>
          <div className="flex items-center gap-5 text-sm text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={onNavigateTeam}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Team
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Log in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
