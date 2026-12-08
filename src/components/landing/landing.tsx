"use client";

import * as React from "react";
import { LandingNavbar } from "./navbar";
import { Hero } from "./hero";
import { Features } from "./features";
import { Roles } from "./roles";
import { HowItWorks } from "./how-it-works";
import { CTA, Footer } from "./cta";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <LandingNavbar />
      <Hero />
      <Features />
      <Roles />
      <HowItWorks />
      <CTA />
      <Footer />
    </div>
  );
}
