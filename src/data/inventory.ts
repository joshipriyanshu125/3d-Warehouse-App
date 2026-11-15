import type { InventoryCategory, InventoryItem, IsoDateString, Vec3 } from './types';

interface InventorySeed {
  sku: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  pallets: number;
  unitsPerPallet: number;
  reorderPoint: number;
  countedAt: IsoDateString;
}

interface SiteInventorySeed {
  siteId: string;
  siteKey: string;
  items: InventorySeed[];
}

const inventoryBySite: SiteInventorySeed[] = [
  {
    siteId: 'site-riverside',
    siteKey: 'wh01',
    items: [
      { sku: 'ELEC-9012', name: 'Bluetooth sensor tags', category: 'Electronics', quantity: 4200, pallets: 70, unitsPerPallet: 60, reorderPoint: 1890, countedAt: '2026-11-14T17:20:00.000Z' },
      { sku: 'ELEC-8841', name: 'Smart home controllers', category: 'Electronics', quantity: 8670, pallets: 289, unitsPerPallet: 30, reorderPoint: 3902, countedAt: '2026-11-14T17:20:00.000Z' },
      { sku: 'ELEC-7720', name: 'USB-C docking stations', category: 'Electronics', quantity: 5064, pallets: 211, unitsPerPallet: 24, reorderPoint: 2279, countedAt: '2026-11-13T21:40:00.000Z' },
      { sku: 'APRL-3402', name: 'Insulated jackets', category: 'Apparel', quantity: 522, pallets: 29, unitsPerPallet: 18, reorderPoint: 575, countedAt: '2026-11-15T14:10:00.000Z' },
      { sku: 'APRL-3310', name: 'Performance hoodies', category: 'Apparel', quantity: 5760, pallets: 160, unitsPerPallet: 36, reorderPoint: 2592, countedAt: '2026-11-14T16:05:00.000Z' },
      { sku: 'APRL-3399', name: 'Trail running shoes', category: 'Apparel', quantity: 2832, pallets: 118, unitsPerPallet: 24, reorderPoint: 1274, countedAt: '2026-11-13T19:30:00.000Z' },
      { sku: 'HOME-5621', name: 'Ceramic cookware sets', category: 'Home Goods', quantity: 2322, pallets: 129, unitsPerPallet: 18, reorderPoint: 1045, countedAt: '2026-11-14T15:15:00.000Z' },
      { sku: 'HOME-5614', name: 'Linen bedding sets', category: 'Home Goods', quantity: 1968, pallets: 82, unitsPerPallet: 24, reorderPoint: 900, countedAt: '2026-11-12T20:10:00.000Z' },
      { sku: 'HOME-5602', name: 'Vacuum flasks', category: 'Home Goods', quantity: 380, pallets: 19, unitsPerPallet: 20, reorderPoint: 420, countedAt: '2026-11-15T15:05:00.000Z' },
      { sku: 'INDU-4401', name: 'Hydraulic hose kits', category: 'Industrial', quantity: 1450, pallets: 58, unitsPerPallet: 25, reorderPoint: 640, countedAt: '2026-11-13T18:25:00.000Z' },
      { sku: 'INDU-4428', name: 'Power drill sets', category: 'Industrial', quantity: 960, pallets: 40, unitsPerPallet: 24, reorderPoint: 480, countedAt: '2026-11-14T13:50:00.000Z' },
      { sku: 'FOOD-2210', name: 'Cold-chain meal kits', category: 'Food & Beverage', quantity: 7152, pallets: 149, unitsPerPallet: 48, reorderPoint: 3218, countedAt: '2026-11-15T12:30:00.000Z' },
      { sku: 'PPE-1105', name: 'Safety helmets', category: 'PPE', quantity: 3120, pallets: 124, unitsPerPallet: 25, reorderPoint: 1300, countedAt: '2026-11-14T18:05:00.000Z' },
    ],
  },
  {
    siteId: 'site-northgate',
    siteKey: 'wh02',
    items: [
      { sku: 'ELEC-9130', name: 'Industrial barcode scanners', category: 'Electronics', quantity: 2350, pallets: 94, unitsPerPallet: 25, reorderPoint: 900, countedAt: '2026-11-14T16:40:00.000Z' },
      { sku: 'ELEC-8835', name: 'Rugged field tablets', category: 'Electronics', quantity: 780, pallets: 39, unitsPerPallet: 20, reorderPoint: 400, countedAt: '2026-11-13T20:15:00.000Z' },
      { sku: 'ELEC-7762', name: 'Network switches', category: 'Electronics', quantity: 1640, pallets: 82, unitsPerPallet: 20, reorderPoint: 650, countedAt: '2026-11-14T11:25:00.000Z' },
      { sku: 'APRL-3450', name: 'Hi-vis work vests', category: 'Apparel', quantity: 4800, pallets: 160, unitsPerPallet: 30, reorderPoint: 2100, countedAt: '2026-11-15T09:40:00.000Z' },
      { sku: 'APRL-3375', name: 'Cut-resistant gloves', category: 'Apparel', quantity: 10200, pallets: 204, unitsPerPallet: 50, reorderPoint: 3800, countedAt: '2026-11-14T18:30:00.000Z' },
      { sku: 'APRL-3322', name: 'Waterproof shell jackets', category: 'Apparel', quantity: 540, pallets: 27, unitsPerPallet: 20, reorderPoint: 600, countedAt: '2026-11-15T13:10:00.000Z' },
      { sku: 'HOME-5640', name: 'Storage bin sets', category: 'Home Goods', quantity: 2880, pallets: 96, unitsPerPallet: 30, reorderPoint: 1200, countedAt: '2026-11-13T15:50:00.000Z' },
      { sku: 'HOME-5685', name: 'Steel shelving units', category: 'Home Goods', quantity: 540, pallets: 27, unitsPerPallet: 20, reorderPoint: 260, countedAt: '2026-11-12T17:35:00.000Z' },
      { sku: 'INDU-4470', name: 'Welding rod packs', category: 'Industrial', quantity: 1750, pallets: 70, unitsPerPallet: 25, reorderPoint: 700, countedAt: '2026-11-14T14:20:00.000Z' },
      { sku: 'INDU-4495', name: 'Lubricant drums', category: 'Industrial', quantity: 430, pallets: 43, unitsPerPallet: 10, reorderPoint: 200, countedAt: '2026-11-13T12:45:00.000Z' },
      { sku: 'FOOD-2245', name: 'Arabica coffee beans', category: 'Food & Beverage', quantity: 6240, pallets: 156, unitsPerPallet: 40, reorderPoint: 2400, countedAt: '2026-11-14T19:10:00.000Z' },
      { sku: 'FOOD-2280', name: 'Electrolyte drink mix', category: 'Food & Beverage', quantity: 3360, pallets: 84, unitsPerPallet: 40, reorderPoint: 1500, countedAt: '2026-11-15T08:55:00.000Z' },
      { sku: 'PPE-1130', name: 'Safety goggles', category: 'PPE', quantity: 2520, pallets: 84, unitsPerPallet: 30, reorderPoint: 1100, countedAt: '2026-11-14T10:05:00.000Z' },
    ],
  },
  {
    siteId: 'site-southline',
    siteKey: 'wh03',
    items: [
      { sku: 'ELEC-9105', name: 'IoT gateways', category: 'Electronics', quantity: 1120, pallets: 56, unitsPerPallet: 20, reorderPoint: 450, countedAt: '2026-11-14T15:30:00.000Z' },
      { sku: 'ELEC-8740', name: 'Thermal label printers', category: 'Electronics', quantity: 660, pallets: 33, unitsPerPallet: 20, reorderPoint: 250, countedAt: '2026-11-13T18:50:00.000Z' },
      { sku: 'ELEC-7790', name: 'PoE injectors', category: 'Electronics', quantity: 2280, pallets: 76, unitsPerPallet: 30, reorderPoint: 980, countedAt: '2026-11-14T13:35:00.000Z' },
      { sku: 'APRL-3488', name: 'All-weather work pants', category: 'Apparel', quantity: 2940, pallets: 98, unitsPerPallet: 30, reorderPoint: 1320, countedAt: '2026-11-15T11:20:00.000Z' },
      { sku: 'APRL-3355', name: 'Insulated work boots', category: 'Apparel', quantity: 1740, pallets: 87, unitsPerPallet: 20, reorderPoint: 780, countedAt: '2026-11-14T17:45:00.000Z' },
      { sku: 'APRL-3412', name: 'Cooling shirts', category: 'Apparel', quantity: 3960, pallets: 132, unitsPerPallet: 30, reorderPoint: 1680, countedAt: '2026-11-14T12:10:00.000Z' },
      { sku: 'HOME-5672', name: 'Modular desk lamps', category: 'Home Goods', quantity: 1440, pallets: 72, unitsPerPallet: 20, reorderPoint: 600, countedAt: '2026-11-13T16:25:00.000Z' },
      { sku: 'HOME-5698', name: 'Bamboo organizer sets', category: 'Home Goods', quantity: 2160, pallets: 72, unitsPerPallet: 30, reorderPoint: 900, countedAt: '2026-11-14T09:30:00.000Z' },
      { sku: 'INDU-4410', name: 'Air compressor units', category: 'Industrial', quantity: 160, pallets: 8, unitsPerPallet: 20, reorderPoint: 180, countedAt: '2026-11-15T14:45:00.000Z' },
      { sku: 'INDU-4455', name: 'Cable reel drums', category: 'Industrial', quantity: 890, pallets: 44, unitsPerPallet: 20, reorderPoint: 380, countedAt: '2026-11-13T14:05:00.000Z' },
      { sku: 'FOOD-2262', name: 'Freeze-dried fruit packs', category: 'Food & Beverage', quantity: 5040, pallets: 126, unitsPerPallet: 40, reorderPoint: 2200, countedAt: '2026-11-14T20:40:00.000Z' },
      { sku: 'FOOD-2299', name: 'Sparkling water cases', category: 'Food & Beverage', quantity: 8640, pallets: 216, unitsPerPallet: 40, reorderPoint: 3600, countedAt: '2026-11-15T07:50:00.000Z' },
      { sku: 'PPE-1166', name: 'Respirator mask kits', category: 'PPE', quantity: 3120, pallets: 104, unitsPerPallet: 30, reorderPoint: 1380, countedAt: '2026-11-14T16:10:00.000Z' },
      { sku: 'PPE-1184', name: 'Arc-flash face shields', category: 'PPE', quantity: 280, pallets: 14, unitsPerPallet: 20, reorderPoint: 120, countedAt: '2026-11-13T11:55:00.000Z' },
    ],
  },
];

const RACK_CODES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
const RACK_X = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5] as const;
const RACK_Z = -4.4;

export const inventory: InventoryItem[] = inventoryBySite.flatMap(({ siteId, siteKey, items }) =>
  items.map((item, index) => {
    const rack = index % RACK_CODES.length;
    const level = Math.floor(index / RACK_CODES.length) + 1;
    const position: Vec3 = [RACK_X[rack], 0.55 + (level - 1) * 1.25, RACK_Z];
    const { countedAt, ...fields } = item;

    return {
      ...fields,
      id: `inv-${siteKey}-${item.sku}`,
      siteId,
      location: `${RACK_CODES[rack]}-01-${level}`,
      position,
      lastCountedAt: countedAt,
      updatedAt: countedAt,
    };
  })
);
