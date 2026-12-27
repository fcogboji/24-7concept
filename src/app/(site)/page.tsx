import Link from "next/link";
import Image from "next/image";
import { DemoWidget } from "@/components/demo-widget";
import { PricingSection } from "@/components/pricing-section";
import { getPublicAppUrl } from "@/lib/public-app-url";
import { widgetDemoScriptUrl } from "@/lib/widget-embed-snippet";
import { LegalFooterLinks } from "@/components/legal-footer-links";
import { BrandLogo, BTN_FOREST, BTN_GOLD } from "@/components/brand-logo";
import { MarketingHeader } from "@/components/marketing-header";
import { HeroMockup } from "@/components/landing/hero-mockup";
import { IndustriesShowcase } from "@/components/landing/industries-showcase";
import { DemoVideoSection } from "@/components/landing/demo-video-section";
import { CustomerFlowSection } from "@/components/landing/customer-flow-section";
import { getDemoVideo, getPromoBannerText } from "@/lib/site-settings";
import { BRAND, LAND } from "@/lib/brand";

const STEPS = [
  { number: "1", title: "Answers straight away", body: "Phone calls and website chats, day or night.", bar: LAND.green },
  { number: "2", title: "Captures the lead", body: "You get contact details and a summary of the enquiry.", bar: LAND.green },
  { number: "3", title: "Books the appointment", body: "With reminders, when you switch booking on.", bar: BRAND.orange },
] as const;

const BENEFITS = [
  "AI chat — never miss an enquiry",
  "Lead capture — turn visitors into customers",
  "Appointment booking — fill your calendar",
  "Analytics — track performance and ROI",
] as const;

function Arrow() {
  return <span aria-hidden className="ml-1 text-lg leading-none">→</span>;
}

function Check() {
  return <span className="mr-2 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">✓</span>;
}

export default async function HomePage() {
  const appUrl = await getPublicAppUrl();
  const demoWidgetScriptSrc = widgetDemoScriptUrl(appUrl);
  const [promoBannerText, { video, label: videoLabel }] = await Promise.all([
    getPromoBannerText(),
    getDemoVideo(),
  ]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#fbfdfc] text-slate-900">
      <MarketingHeader promoText={promoBannerText} />
      <main>
        <section className="relative overflow-hidden bg-[#132a4a]">
          <div className="pointer-events-none absolute -right-24 top-8 h-[34rem] w-[34rem] rounded-full bg-teal-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-32 bottom-0 h-[26rem] w-[26rem] rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-6 lg:pb-20 lg:pt-16">
            <div className="relative z-10">
              <h1 className="max-w-xl font-[family-name:var(--font-fraunces)] text-[2.75rem] font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-[3.5rem]">
                Busy on a job?<br />
                <span className="italic" style={{ color: BRAND.orange }}>We&apos;ve got the phone.</span>
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">
                Your AI receptionist answers calls and website chats 24/7, takes the details and books the appointment.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/register" className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-bold ${BTN_GOLD}`}>Start your 14-day free trial <Arrow /></Link>
                {video && <Link href="#how-it-works" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-6 text-sm font-bold text-white transition hover:bg-white/10">Watch how it works</Link>}
              </div>
              <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-white/60">
                <span>No card needed</span><span aria-hidden>·</span><span>5-minute setup</span><span aria-hidden>·</span><span>Cancel anytime</span>
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-[460px]" id="demo-section">
              <div className="absolute inset-8 rounded-[3rem] bg-teal-400/20 blur-2xl" />
              <div className="relative"><HeroMockup /></div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="max-w-2xl font-[family-name:var(--font-fraunces)] text-3xl font-bold leading-tight text-[#132a4a] sm:text-4xl">
            You keep working. <span style={{ color: LAND.green }}>We do the front desk.</span>
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-6">
            {STEPS.map((step) => (
              <div key={step.number}>
                <div className="h-1 w-full rounded-full" style={{ backgroundColor: step.bar }} />
                <p className="mt-4 font-[family-name:var(--font-fraunces)] text-2xl font-bold text-[#132a4a]">{step.number}</p>
                <h3 className="mt-1 font-bold text-[#132a4a]">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <CustomerFlowSection />

        {video && (
          <DemoVideoSection
            embedUrl={video.embedUrl}
            thumbnailUrl={video.thumbnailUrl}
            label={videoLabel}
          />
        )}

        <IndustriesShowcase />

        <section id="features" className="mx-auto grid max-w-6xl gap-7 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="max-w-lg font-[family-name:var(--font-fraunces)] text-3xl font-bold leading-tight text-[#132a4a] sm:text-4xl">Powerful features for real business growth</h2>
            <ul className="mt-5 space-y-3">{BENEFITS.map((benefit) => <li key={benefit} className="flex items-center text-sm font-medium text-slate-700"><Check />{benefit}</li>)}</ul>
            <Link href="#pricing" className={`mt-6 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white ${BTN_FOREST}`}>Explore plans <Arrow /></Link>
          </div>
          <div className="grid overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-[0_18px_50px_-28px_rgba(15,45,50,.3)] sm:grid-cols-[1fr_.8fr]">
            <blockquote className="p-6 sm:p-7"><span className="font-serif text-5xl leading-none text-teal-600">“</span><p className="mt-1 text-lg font-medium leading-relaxed text-[#132a4a]">Faztino helps us capture more enquiries and make it easier for customers to book, even after hours.</p><footer className="mt-5 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-800">SM</span><span><strong className="block text-sm text-[#132a4a]">Sarah Mitchell</strong><span className="text-xs text-slate-500">Local business owner</span></span><span className="ml-auto text-amber-400">★★★★★</span></footer></blockquote>
            <div className="relative min-h-52 bg-gradient-to-br from-teal-800 via-teal-700 to-slate-800"><Image src="/robot-support-call.png" alt="Faztino AI assistant handling a customer call" fill sizes="(max-width: 640px) 100vw, 40vw" className="object-contain p-5" /><span className="absolute bottom-4 right-4 rounded-full bg-teal-700/90 px-4 py-2 text-xs font-bold text-white shadow-lg">More leads. More bookings.</span></div>
          </div>
        </section>

        <div className="landing-pricing-compact"><PricingSection /></div>

        <section className="mx-auto max-w-6xl px-4 pb-8 pt-2 sm:px-6">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-teal-800 via-teal-700 to-teal-900 px-6 py-9 text-white sm:px-10 sm:py-11">
            <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(ellipse_at_center,rgba(94,234,212,.3),transparent_65%)] sm:block" />
            <div className="relative z-10 max-w-xl"><h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-bold sm:text-4xl">Never miss another call.</h2><p className="mt-2 text-white/85">Start your free trial today and see the difference.</p><Link href="/register" className="mt-5 inline-flex min-h-12 items-center rounded-full bg-white px-7 font-bold text-[#132a4a] shadow-lg">Start Free Trial <Arrow /></Link></div>
          </div>
        </section>
        <footer className="border-t border-slate-100 bg-white px-4 py-8 text-center sm:px-6"><div className="flex justify-center"><BrandLogo variant="footer" /></div><p className="mt-2 text-sm text-slate-500">The AI assistant that captures leads and books appointments for local businesses.</p><div className="mt-4"><LegalFooterLinks className="text-slate-400" /></div></footer>
      </main>
      <DemoWidget scriptSrc={demoWidgetScriptSrc} />
    </div>
  );
}
