/**
 * Product icons, imported statically so Next.js fingerprints them once under /_next/static
 * for every app that renders the footer — one copy of each SVG in the repo, no per-app
 * public/ duplicates. Light variants are the blue mark, dark variants the orange mark.
 */
import type { StaticImageData } from 'next/image';
import type { DevmindsProductSlug } from '../data/devminds-products';

import portfolioLight from './products/portfolio-icon-light.svg';
import portfolioDark from './products/portfolio-icon-dark.svg';
import noorLight from './products/noor-icon-light.svg';
import noorDark from './products/noor-icon-dark.svg';
import ourworksLight from './products/ourworks-icon-light.svg';
import ourworksDark from './products/ourworks-icon-dark.svg';
import marketplaceLight from './products/marketplace-icon-light.svg';
import marketplaceDark from './products/marketplace-icon-dark.svg';
import jobsLight from './products/jobs-icon-light.svg';
import jobsDark from './products/jobs-icon-dark.svg';
import notesLight from './products/notes-icon-light.svg';
import notesDark from './products/notes-icon-dark.svg';
import budgetManagerLight from './products/budget-manager-icon-light.svg';
import budgetManagerDark from './products/budget-manager-icon-dark.svg';
import dateConverterLight from './products/date-converter-icon-light.svg';
import dateConverterDark from './products/date-converter-icon-dark.svg';
import restaurantMapsLight from './products/restaurant-maps-icon-light.svg';
import restaurantMapsDark from './products/restaurant-maps-icon-dark.svg';
import aiMetaCleanerLight from './products/ai-meta-cleaner-icon-light.svg';
import aiMetaCleanerDark from './products/ai-meta-cleaner-icon-dark.svg';
import kineticLight from './products/kinetic-icon-light.svg';
import kineticDark from './products/kinetic-icon-dark.svg';
import freelanceosLight from './products/freelanceos-icon-light.svg';
import freelanceosDark from './products/freelanceos-icon-dark.svg';
import viralmatrixLight from './products/viralmatrix-icon-light.svg';
import viralmatrixDark from './products/viralmatrix-icon-dark.svg';
import careerforgeLight from './products/careerforge-icon-light.svg';
import careerforgeDark from './products/careerforge-icon-dark.svg';
import talabatLight from './products/talabat-icon-light.svg';
import talabatDark from './products/talabat-icon-dark.svg';
import calcLight from './products/calc-icon-light.svg';
import calcDark from './products/calc-icon-dark.svg';

export interface ProductIcon {
  light: StaticImageData;
  dark: StaticImageData;
}

export const PRODUCT_ICONS: Record<DevmindsProductSlug, ProductIcon> = {
  portfolio: { light: portfolioLight, dark: portfolioDark },
  noor: { light: noorLight, dark: noorDark },
  ourworks: { light: ourworksLight, dark: ourworksDark },
  marketplace: { light: marketplaceLight, dark: marketplaceDark },
  jobs: { light: jobsLight, dark: jobsDark },
  notes: { light: notesLight, dark: notesDark },
  'budget-manager': { light: budgetManagerLight, dark: budgetManagerDark },
  'date-converter': { light: dateConverterLight, dark: dateConverterDark },
  'restaurant-maps': { light: restaurantMapsLight, dark: restaurantMapsDark },
  'ai-meta-cleaner': { light: aiMetaCleanerLight, dark: aiMetaCleanerDark },
  kinetic: { light: kineticLight, dark: kineticDark },
  freelanceos: { light: freelanceosLight, dark: freelanceosDark },
  viralmatrix: { light: viralmatrixLight, dark: viralmatrixDark },
  careerforge: { light: careerforgeLight, dark: careerforgeDark },
  talabat: { light: talabatLight, dark: talabatDark },
  calc: { light: calcLight, dark: calcDark },
};
