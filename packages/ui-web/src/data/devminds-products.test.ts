import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVMINDS_PRODUCTS, PRODUCT_GRID_ROWS, productGridColumns } from './devminds-products.ts';

// Pinned copy of the brand kit's order (brand-kit/products.json). A failure here means the
// footer drifted from the kit: re-sync the data module and icons, then update this list.
const KIT_SLUGS = [
  'portfolio',
  'noor',
  'ourworks',
  'marketplace',
  'jobs',
  'notes',
  'budget-manager',
  'date-converter',
  'restaurant-maps',
  'ai-meta-cleaner',
  'kinetic',
  'freelanceos',
  'viralmatrix',
  'careerforge',
  'talabat',
  'calc',
];

test('footer lists all 16 brand-kit products in kit order', () => {
  assert.deepEqual(
    DEVMINDS_PRODUCTS.map((product) => product.slug),
    KIT_SLUGS,
  );
});

test('every product has a name, a descriptor and an absolute https URL', () => {
  for (const product of DEVMINDS_PRODUCTS) {
    assert.ok(product.name.trim(), `${product.slug} has no name`);
    assert.ok(product.descriptor.trim(), `${product.slug} has no descriptor`);
    assert.equal(new URL(product.url).protocol, 'https:', `${product.slug} URL is not https`);
  }
});

test('desktop grid lays the 16 products out as 8 columns by exactly 2 rows', () => {
  const columns = productGridColumns(DEVMINDS_PRODUCTS.length);
  assert.equal(columns, 8);
  assert.equal(Math.ceil(DEVMINDS_PRODUCTS.length / columns), PRODUCT_GRID_ROWS);
  assert.equal(PRODUCT_GRID_ROWS, 2);
});

test('a growing list widens the grid instead of adding a third row', () => {
  for (const count of [1, 15, 17, 24]) {
    assert.equal(Math.ceil(count / productGridColumns(count)) <= PRODUCT_GRID_ROWS, true, `count ${count}`);
  }
});
