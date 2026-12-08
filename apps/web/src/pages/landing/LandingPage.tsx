
import { useState } from "react";
import { useExperience } from "../../context/ExperienceContext";

import type { LandingInterest } from "./types";

import { LandingHeader } from "./components/LandingHeader";
import { LandingHero } from "./components/LandingHero";
import { LandingManifesto } from "./components/LandingManifesto";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { LandingFinalCallToAction } from "./components/LandingFinalCallToAction";
import { LandingFooter } from "./components/LandingFooter";

export function LandingPage() {
  const { user, initializing } = useExperience();

  const [activeInterest, setActiveInterest] =
    useState<LandingInterest | null>(null);

  // Evita mostrar botones de visitante mientras
  // se comprueba si hay una sesión guardada.
  if (initializing) {
    return (
      <div
        role="status"
        className="min-h-screen grid place-items-center bg-[#19141c] text-[#fff9f0]"
      >
        Verificando tu sesión...
      </div>
    );
  }

  const hasSession = Boolean(user);
  const profileComplete = Boolean(user?.onboardingComplete);

  return (
    <div className="landing-page overflow-hidden bg-[color:#19141c] text-[color:#fffcf7]">
      <LandingHeader
        user={hasSession}
        complete={profileComplete}
      />

      <main>
        <LandingHero
          user={hasSession}
          activeInterest={activeInterest}
          onInterestChange={setActiveInterest}
        />

        <LandingManifesto />

        <HowItWorksSection />

        <LandingFinalCallToAction
          activeInterest={activeInterest}
          user={hasSession}
        />
      </main>

      <LandingFooter user={hasSession} />
    </div>
  );
}
