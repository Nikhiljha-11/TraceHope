import Hero from '../components/Hero';
import PlatformPreview from '../components/PlatformPreview';
import HowItWorks from '../components/HowItWorks';
import Features from '../components/Features';
import SafetyTrust from '../components/SafetyTrust';
import CallToAction from '../components/CallToAction';

/**
 * Public Landing Page (route: "/") combining Sections 2–7.
 */
export default function LandingPage() {
  return (
    <>
      <Hero />
      <PlatformPreview />
      <HowItWorks />
      <Features />
      <SafetyTrust />
      <CallToAction />
    </>
  );
}
