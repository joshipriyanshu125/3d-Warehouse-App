import type { Dock, Site } from './types';

export const sites: Site[] = [
  {
    id: 'site-riverside',
    code: 'WH-01',
    name: 'Riverside Hub',
    city: 'Riverside',
    region: 'CA',
    country: 'US',
    address: '1800 Riverside Parkway, Riverside, CA 92501',
    timezone: 'America/Los_Angeles',
    accent: '#f59e0b',
    status: 'active',
    position: [-64, 0, 0],
    rotationY: 0,
    warehouse: { width: 44, depth: 24, height: 9 },
    capacityPallets: 1800,
    createdAt: '2025-03-04T08:00:00.000Z',
    updatedAt: '2026-11-15T18:39:00.000Z',
  },
  {
    id: 'site-northgate',
    code: 'WH-02',
    name: 'Northgate Distribution',
    city: 'Portland',
    region: 'OR',
    country: 'US',
    address: '4500 Northgate Way, Portland, OR 97217',
    timezone: 'America/Los_Angeles',
    accent: '#fb923c',
    status: 'active',
    position: [0, 0, 0],
    rotationY: 0,
    warehouse: { width: 44, depth: 24, height: 9 },
    capacityPallets: 2250,
    createdAt: '2025-05-19T08:00:00.000Z',
    updatedAt: '2026-11-15T18:39:00.000Z',
  },
  {
    id: 'site-southline',
    code: 'WH-03',
    name: 'Southline Fulfillment',
    city: 'Phoenix',
    region: 'AZ',
    country: 'US',
    address: '9200 Southline Road, Phoenix, AZ 85043',
    timezone: 'America/Phoenix',
    accent: '#eab308',
    status: 'active',
    position: [64, 0, 0],
    rotationY: 0,
    warehouse: { width: 44, depth: 24, height: 9 },
    capacityPallets: 1500,
    createdAt: '2025-08-11T08:00:00.000Z',
    updatedAt: '2026-11-15T18:39:00.000Z',
  },
];

const dockX = [-13.5, -8.1, -2.7, 2.7, 8.1, 13.5] as const;
const siteDocks: Array<{
  siteId: string;
  prefix: string;
  rows: Array<Omit<Dock, 'id' | 'siteId' | 'code' | 'name' | 'position' | 'rotationY'>>;
}> = [
  {
    siteId: 'site-riverside',
    prefix: 'wh01',
    rows: [
      { status: 'loading', truckId: 'truck-wh01-01', shipmentId: 'shipment-78442', updatedAt: '2026-11-15T18:39:30.000Z' },
      { status: 'unloading', truckId: 'truck-wh01-02', shipmentId: 'shipment-78463', updatedAt: '2026-11-15T18:38:15.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:12:00.000Z' },
      { status: 'maintenance', truckId: null, shipmentId: null, updatedAt: '2026-11-15T17:55:00.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:20:00.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:31:00.000Z' },
    ],
  },
  {
    siteId: 'site-northgate',
    prefix: 'wh02',
    rows: [
      { status: 'unloading', truckId: 'truck-wh02-01', shipmentId: 'shipment-78451', updatedAt: '2026-11-15T18:39:20.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:08:00.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:25:00.000Z' },
      { status: 'loading', truckId: 'truck-wh02-02', shipmentId: 'shipment-78460', updatedAt: '2026-11-15T18:39:05.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:02:00.000Z' },
      { status: 'maintenance', truckId: null, shipmentId: null, updatedAt: '2026-11-15T16:40:00.000Z' },
    ],
  },
  {
    siteId: 'site-southline',
    prefix: 'wh03',
    rows: [
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:30:00.000Z' },
      { status: 'loading', truckId: 'truck-wh03-01', shipmentId: 'shipment-78476', updatedAt: '2026-11-15T18:39:40.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:22:00.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:33:00.000Z' },
      { status: 'unloading', truckId: 'truck-wh03-02', shipmentId: 'shipment-78481', updatedAt: '2026-11-15T18:38:55.000Z' },
      { status: 'available', truckId: null, shipmentId: null, updatedAt: '2026-11-15T18:15:00.000Z' },
    ],
  },
];

export const docks: Dock[] = siteDocks.flatMap(({ siteId, prefix, rows }) =>
  rows.map((row, index) => ({
    ...row,
    id: `dock-${prefix}-${String(index + 1).padStart(2, '0')}`,
    siteId,
    code: `B${index + 1}`,
    name: `Bay ${index + 1}`,
    position: [dockX[index], 0, 2.4],
    rotationY: 0,
  }))
);
