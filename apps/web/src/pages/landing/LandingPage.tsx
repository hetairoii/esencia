/** Composición de las secciones públicas. La lógica de tarjetas vive en LandingHero. */
import { useState } from 'react';
import { useExperience } from '../../context/ExperienceContext';
import type { LandingInterest } from './types';
import { LandingHeader } from './components/LandingHeader';
import { LandingHero } from './components/LandingHero';
import { LandingManifesto } from './components/LandingManifesto';
import { HowItWorksSection } from './components/HowItWorksSection';
import { LandingFinalCallToAction } from './components/LandingFinalCallToAction';
import { LandingFooter } from './components/LandingFooter';

export function LandingPage() {
  const { user } = useExperience();
  const [activeInterest, setActiveInterest] = useState<LandingInterest | null>(null);

  return (
    <div className="landing-page overflow-hidden bg-[color:#19141c] text-[color:#fffcf7]">
      <LandingHeader user={Boolean(user)} />
      <main>
        <LandingHero
          user={Boolean(user)}
          activeInterest={activeInterest}
          onInterestChange={setActiveInterest}
        />
        <LandingManifesto />
        <HowItWorksSection />
        <LandingFinalCallToAction activeInterest={activeInterest} />
      </main>
      <LandingFooter />
    </div>
  );
}
