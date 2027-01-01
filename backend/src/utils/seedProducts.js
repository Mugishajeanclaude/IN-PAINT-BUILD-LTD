const Product = require('../models/Product');

// Default catalogue so the shop is never empty on a fresh database.
// Seeded only when the products collection is empty (see seedProducts below),
// so admin edits, stock levels and deletions survive server restarts.
// Images are the enhanced photos in frontend/public/enhanced/, named after
// the product they belong to.
const defaultProducts = [
  {
    name: 'Premium Interior Wall Paint — 20L',
    slug: 'premium-interior-wall-paint-20l',
    category: 'Paints and coatings',
    shortDescription: 'Washable interior emulsion paint for living rooms, bedrooms and offices.',
    description:
      'Premium emulsion paint for interior walls and ceilings, shown here being poured ready for use. Smooth finish, excellent coverage (about 12–14 m² per litre), washable surface and low odour so rooms can be used again the same day. Available in white and can be tinted to your colour.',
    priceRwf: 85000,
    compareAtPriceRwf: 98000,
    sku: 'INP-PNT-INT-20',
    tags: ['interior', 'emulsion', 'washable'],
    inStock: true,
    stockQty: 24,
    unit: '20L bucket',
    images: ['/enhanced/paint-pour-tray.jpg'],
    featured: true,
    status: 'active',
  },
  {
    name: 'Assorted Colour Paints with Brushes',
    slug: 'assorted-colour-paints-with-brushes',
    category: 'Paints and coatings',
    shortDescription: 'Four ready-to-use colour paints (yellow, red, green, purple) with brushes.',
    description:
      'Handy all-round paint set for touch-ups, crafts, furniture and small jobs: four vivid colours in ready-to-use tins, supplied with brushes. Quick-drying and suitable for wood, metal and walls.',
    priceRwf: 38000,
    compareAtPriceRwf: 45000,
    sku: 'INP-PNT-COL-04',
    tags: ['colour', 'brushes', 'set'],
    inStock: true,
    stockQty: 30,
    unit: 'set of 4 × 1L',
    images: ['/enhanced/paint-cans-brushes.jpg'],
    featured: true,
    status: 'active',
  },
  {
    name: 'Digging Shovel with Wooden Handle',
    slug: 'digging-shovel',
    category: 'Construction tools',
    shortDescription: 'Heavy-duty pointed shovel for digging, mixing and moving aggregates.',
    description:
      'Strong steel-blade digging shovel with a long wooden handle. Built for excavation, mixing mortar and moving sand, soil and aggregates on site. Balanced weight for all-day use.',
    priceRwf: 22000,
    compareAtPriceRwf: 0,
    sku: 'INP-TOOL-SHV-01',
    tags: ['shovel', 'digging', 'site'],
    inStock: true,
    stockQty: 35,
    unit: 'piece',
    images: ['/enhanced/construction-shovel.jpg'],
    featured: false,
    status: 'active',
  },
  {
    name: 'Spirit Level & Tape Measure Set',
    slug: 'spirit-level-tape-measure-set',
    category: 'Construction tools',
    shortDescription: '600mm spirit level plus 5m tape measure for accurate fitting and tiling.',
    description:
      'Essential measuring duo: a 600mm spirit level with clear vials for checking horizontal and vertical alignment, and a robust 5-metre tape measure with belt clip. For tiling, shelving, blockwork and general fitting.',
    priceRwf: 28000,
    compareAtPriceRwf: 34000,
    sku: 'INP-TOOL-LVL-01',
    tags: ['level', 'tape-measure', 'measuring'],
    inStock: true,
    stockQty: 25,
    unit: 'set',
    images: ['/enhanced/spirit-level-tape-measure.jpg'],
    featured: true,
    status: 'active',
  },
  {
    name: 'Claw Hammer — 16oz',
    slug: 'claw-hammer-16oz',
    category: 'Construction tools',
    shortDescription: '16oz claw hammer with cushioned grip for nails, framing and repairs.',
    description:
      'Forged steel claw hammer with curved claw for pulling nails and a shock-absorbing rubber grip for comfortable, controlled strikes. The everyday hammer for carpentry, framing and household repairs.',
    priceRwf: 15000,
    compareAtPriceRwf: 0,
    sku: 'INP-TOOL-HAM-16',
    tags: ['hammer', 'claw', 'carpentry'],
    inStock: true,
    stockQty: 40,
    unit: 'piece',
    images: ['/enhanced/claw-hammer.jpg'],
    featured: false,
    status: 'active',
  },
  {
    name: 'Sledge Hammer — 2kg',
    slug: 'sledge-hammer-2kg',
    category: 'Construction tools',
    shortDescription: '2kg club/sledge hammer with a wooden handle for breaking and demolition.',
    description:
      '2kg sledge hammer with a hardened steel head and shock-resistant wooden handle. For breaking concrete, driving stakes and demolition work where a claw hammer is not enough.',
    priceRwf: 26000,
    compareAtPriceRwf: 0,
    sku: 'INP-TOOL-HAM-2K',
    tags: ['sledge', 'demolition', 'hammer'],
    inStock: true,
    stockQty: 12,
    unit: 'piece',
    images: ['/enhanced/sledge-hammer.jpg'],
    featured: false,
    status: 'active',
  },
  {
    name: 'Common Nails — 2kg Pack',
    slug: 'common-nails-2kg',
    category: 'Building materials',
    shortDescription: '2kg pack of strong common nails for timber, roofing and framing.',
    description:
      'Pack of 2kg bright common nails with strong shanks and flat heads for timber framing, roofing sheets, pallets and general carpentry. Rust-resistant finish suitable for indoor and covered outdoor work.',
    priceRwf: 12000,
    compareAtPriceRwf: 0,
    sku: 'INP-MAT-NAL-2K',
    tags: ['nails', 'timber', 'fasteners'],
    inStock: true,
    stockQty: 80,
    unit: '2kg pack',
    images: ['/enhanced/common-nails.jpg'],
    featured: false,
    status: 'active',
  },
];

async function seedProducts() {
  // Insert the defaults only into an empty catalogue. Re-syncing on every
  // start would resurrect deleted products and overwrite admin edits/stock.
  const count = await Product.countDocuments();
  if (count > 0) return;
  await Product.insertMany(defaultProducts);
  console.log(`Seeded ${defaultProducts.length} default products`);
}

module.exports = { seedProducts, defaultProducts };
