/**
 * Every live DevMinds product, in the canonical order of the DevMinds brand kit
 * (brand-kit/products.json). This module is the only place the list lives: the
 * "More from DevMinds" footer reads it, and so must anything else that lists products.
 * It is static on purpose — the footer must not depend on a network request.
 * To sync: update this array and the icons in ../assets/products together.
 */
export interface DevmindsProduct {
  slug: string;
  name: string;
  /** One-line, user-facing summary of what the product does. */
  descriptor: string;
  url: string;
}

export const DEVMINDS_PRODUCTS = [
  { slug: 'portfolio', name: 'DevMinds Portfolio & CMS', descriptor: 'Digital product studio', url: 'https://devminds.net/' },
  { slug: 'noor', name: 'Noor — Senior Software Engineer', descriptor: '3D engineering portfolio', url: 'https://noor.devminds.net/' },
  { slug: 'ourworks', name: 'DevMinds Works', descriptor: 'Case studies & shipped work', url: 'https://ourworks.devminds.net/' },
  { slug: 'marketplace', name: 'DevMinds Marketplace', descriptor: 'Buy, sell & rent online', url: 'https://marketplace.devminds.net/' },
  { slug: 'jobs', name: 'DevMinds Jobs', descriptor: 'Jobs, companies & hiring', url: 'https://jobs.devminds.net/' },
  { slug: 'notes', name: 'DevMinds Notes', descriptor: 'Free note-taking app', url: 'https://notes.devminds.net/' },
  { slug: 'budget-manager', name: 'DevMinds Budget App', descriptor: 'Budget planning & tracking', url: 'https://budget-manager.devminds.net/' },
  { slug: 'date-converter', name: 'DevMinds Date Converter', descriptor: 'Every calendar, one moment.', url: 'https://date-converter.devminds.net/' },
  // The deployed hostname really is spelled "resturant"; do not "fix" it.
  { slug: 'restaurant-maps', name: 'Restaurant Maps', descriptor: 'Find restaurants on a map', url: 'https://resturant-maps.devminds.net/' },
  { slug: 'ai-meta-cleaner', name: 'AI Meta Cleaner', descriptor: 'Image metadata scrubber', url: 'https://ai-meta-cleaner.devminds.net/' },
  { slug: 'kinetic', name: 'KineticAI', descriptor: 'AI fitness & form coach', url: 'https://kinetic.devminds.net/' },
  { slug: 'freelanceos', name: 'FreelanceOS', descriptor: 'Contracts, receipts & scope', url: 'https://freelanceos.devminds.net/' },
  { slug: 'viralmatrix', name: 'ViralMatrix AI', descriptor: 'Videos to vertical shorts', url: 'https://viralmatrix.devminds.net/' },
  { slug: 'careerforge', name: 'CareerForge AI', descriptor: 'AI resume builder', url: 'https://careerforge.devminds.net/' },
  { slug: 'talabat', name: 'Talabat Clone', descriptor: 'Food delivery UI demo', url: 'https://talabatclone.vercel.app/' },
  { slug: 'calc', name: 'Basic Calculator', descriptor: 'Simple online calculator', url: 'https://calc-seven-rho.vercel.app/' },
] as const satisfies readonly DevmindsProduct[];

export type DevmindsProductSlug = (typeof DEVMINDS_PRODUCTS)[number]['slug'];

/** The footer always shows the products in exactly this many rows, at every breakpoint. */
export const PRODUCT_GRID_ROWS = 2;

/**
 * Desktop column count derived from the list length, so a newly added product keeps
 * the grid at PRODUCT_GRID_ROWS rows instead of spilling into a third.
 */
export function productGridColumns(productCount: number): number {
  return Math.max(1, Math.ceil(productCount / PRODUCT_GRID_ROWS));
}
