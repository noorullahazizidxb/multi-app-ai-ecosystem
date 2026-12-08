'use client';

import * as React from 'react';
import { cn } from '../lib/utils';
import { PRODUCT_ICONS, type ProductIcon } from '../assets/product-icons';
import {
  DEVMINDS_PRODUCTS,
  productGridColumns,
  type DevmindsProductSlug,
} from '../data/devminds-products';

export interface DevmindsProductsProps {
  /** The product rendering this footer; its tile is marked aria-current instead of hidden. */
  currentSlug?: DevmindsProductSlug;
  className?: string;
}

const HEADING_ID = 'devminds-products-heading';

// Derived from --text rather than --text-muted: the nord-frost preset's muted token sits
// below 4.5:1 on its surfaces, while 70% text clears AA (≥5.2:1) in all ten presets.
const SECONDARY_TEXT_CLASS = 'text-xs text-text/70';

/*
 * Below lg the list is a two-row track that scrolls sideways (bleeding to the container
 * edges, with an end-edge fade as the scroll cue); from lg it becomes a static grid whose
 * column count comes from the data, so the tiles always sit in exactly two rows.
 * The padding on the track keeps focus rings and the hover lift from being clipped.
 */
const TRACK_CLASS = cn(
  'grid grid-flow-col grid-rows-[repeat(2,auto)] auto-cols-[9.75rem] gap-2.5',
  '-mx-4 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-ps-4 ps-4 pe-12 py-1.5',
  '[mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)]',
  'rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-3rem),transparent)]',
  'lg:mx-0 lg:grid-flow-row lg:auto-cols-auto lg:grid-cols-[repeat(var(--product-columns),minmax(0,1fr))]',
  'lg:overflow-visible lg:snap-none lg:px-0 lg:[mask-image:none] lg:rtl:[mask-image:none]',
);

/*
 * Mandatory snapping overrides the browser's own focus scrolling: a half-visible tile
 * gets snapped back off-screen. Aligning the keyboard-focused tile to its own snap
 * position (scroll-padding included) keeps focus visible. A no-op once the grid is static.
 */
function revealFocusedTile(event: React.FocusEvent<HTMLUListElement>) {
  const target = event.target;
  if (target instanceof HTMLElement && target.matches(':focus-visible')) {
    target.scrollIntoView({ block: 'nearest', inline: 'start' });
  }
}

const TILE_CLASS = cn(
  'group flex h-full min-h-11 snap-start flex-col gap-2.5 rounded-xl border border-border bg-surface p-3 text-start',
  'hover:border-primary/50 hover:bg-bg',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
  'aria-[current=page]:border-primary/60 aria-[current=page]:bg-primary/5 aria-[current=page]:ring-1 aria-[current=page]:ring-primary/40',
  'motion-safe:transition-[translate,scale,border-color,background-color] motion-safe:duration-200',
  'motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98]',
);

export function DevmindsProducts({ currentSlug, className }: DevmindsProductsProps) {
  const gridStyle: React.CSSProperties & Record<'--product-columns', number> = {
    '--product-columns': productGridColumns(DEVMINDS_PRODUCTS.length),
  };

  return (
    <nav aria-labelledby={HEADING_ID} className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id={HEADING_ID} className="text-sm font-semibold tracking-tight text-text">
          More from DevMinds
        </h2>
        <span className={SECONDARY_TEXT_CLASS}>{DEVMINDS_PRODUCTS.length} apps</span>
      </div>

      <ul role="list" className={TRACK_CLASS} style={gridStyle} onFocus={revealFocusedTile}>
        {DEVMINDS_PRODUCTS.map((product) => (
          <li key={product.slug} className="min-w-0">
            <a
              href={product.url}
              rel="noopener"
              aria-current={product.slug === currentSlug ? 'page' : undefined}
              className={TILE_CLASS}
            >
              <ProductMark icon={PRODUCT_ICONS[product.slug]} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-text">
                  {product.name}
                </span>
                <span className={cn('line-clamp-2 leading-snug', SECONDARY_TEXT_CLASS)}>
                  {product.descriptor}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/*
 * Both variants are rendered and the theme's `dark:` variant picks one, so the swap is
 * pure CSS (no hydration flash). The hidden variant is display:none, which keeps a lazy
 * image from being fetched at all. The mark is decorative: the tile text names the link.
 */
function ProductMark({ icon }: { icon: ProductIcon }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-bg motion-safe:transition-colors group-hover:border-primary/40"
    >
      <ProductImage image={icon.light} className="dark:hidden" />
      <ProductImage image={icon.dark} className="hidden dark:block" />
    </span>
  );
}

// A plain img rather than next/image: SVGs bypass the image optimizer anyway, and the
// intrinsic width/height from the static import reserve the space (no layout shift).
function ProductImage({ image, className }: { image: ProductIcon['light']; className: string }) {
  return (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn('h-6 w-auto', className)}
    />
  );
}
