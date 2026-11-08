import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Site } from '../models/Site.js';
import { Dock } from '../models/Dock.js';
import { Truck } from '../models/Truck.js';
import { Forklift } from '../models/Forklift.js';
import { InventoryItem } from '../models/InventoryItem.js';
import { Shipment } from '../models/Shipment.js';
import { Activity } from '../models/Activity.js';
import { Notification } from '../models/Notification.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const CATALOG = [
  { sku: 'ELEC-8841', name: 'Smart home controllers', category: 'Electronics', unitsPerPallet: 30, share: 0.204 },
  { sku: 'ELEC-7720', name: 'USB-C docking stations', category: 'Electronics', unitsPerPallet: 24, share: 0.149 },
  { sku: 'APRL-3310', name: 'Performance hoodies', category: 'Apparel', unitsPerPallet: 36, share: 0.113 },
  { sku: 'HOME-5621', name: 'Ceramic cookware sets', category: 'Home Goods', unitsPerPallet: 18, share: 0.091 },
  { sku: 'IND-4482', name: 'Hydraulic valve kits', category: 'Industrial', unitsPerPallet: 12, share: 0.062 },
  { sku: 'FOOD-2210', name: 'Cold-chain meal kits', category: 'Food & Bev', unitsPerPallet: 48, share: 0.105 },
  { sku: 'APRL-3399', name: 'Trail running shoes', category: 'Apparel', unitsPerPallet: 24, share: 0.084 },
  { sku: 'HOME-5610', name: 'Linen bedding sets', category: 'Home Goods', unitsPerPallet: 20, share: 0.065 },
  { sku: 'ELEC-9012', name: 'Bluetooth sensor tags', category: 'Electronics', unitsPerPallet: 60, share: 0.05 },
  { sku: 'IND-4470', name: 'Safety harnesses', category: 'Industrial', unitsPerPallet: 24, share: 0.043 },
  { sku: 'APRL-3402', name: 'Insulated jackets', category: 'Apparel', unitsPerPallet: 18, share: 0.021 },
  { sku: 'HOME-5602', name: 'Glass storage jars', category: 'Home Goods', unitsPerPallet: 36, share: 0.013 },
];

const CATEGORY_ZONES = {
  Electronics: 'A',
  Apparel: 'B',
  'Home Goods': 'C',
  Industrial: 'D',
  'Food & Bev': 'E',
};

const SITE_CONFIGS = [
  {
    site: {
      code: 'WH-01',
      name: 'Riverside Hub',
      city: 'Riverside',
      region: 'CA',
      address: '1450 Riverbend Pkwy',
      accent: '#2563EB',
      capacityPallets: 1800,
      usedPallets: 1412,
      dockCount: 4,
      forkliftCount: 2,
      scene: { variant: 'hub', rotation: 0 },
      stats: {
        otd30d: 96.6,
        otdDelta: 0.4,
        onTimeDeliveries: 1188,
        totalDeliveries: 1230,
        stockTrend: [1302, 1324, 1298, 1355, 1370, 1392, 1412],
        truckTrend: [2, 1, 3, 2, 4, 3, 2],
        otdTrend: [95.8, 96.0, 95.9, 96.2, 96.1, 96.4, 96.6],
        capacityTrend: [72.3, 73.6, 72.1, 75.3, 76.1, 77.3, 78.4],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'loading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'available' },
      { code: 'BAY-3', label: 'Bay 3', status: 'loading' },
      { code: 'BAY-4', label: 'Bay 4', status: 'maintenance' },
    ],
    forklifts: [
      {
        code: 'FL-01',
        name: 'Toyota 8FBE18',
        operator: 'Sam Haddad',
        status: 'loading',
        battery: 75,
        speed: 0.8,
        movesToday: 28,
        truck: 'TRK-2051',
        dock: 'Bay 1',
      },
      {
        code: 'FL-02',
        name: 'Hyster J2.0XN',
        operator: 'Riley Park',
        status: 'charging',
        battery: 32,
        speed: 0,
        movesToday: 14,
        truck: null,
        dock: null,
      },
    ],
    trucks: [
      {
        code: 'TRK-2051',
        carrier: 'WareTrack',
        carrierColor: '#2563EB',
        type: 'outbound',
        status: 'loading',
        progress: 40,
        etaMinutes: 13,
        dock: 'Bay 1',
        shipment: 'SHP-78442',
        driver: 'Dana Whitfield',
        origin: 'Riverside Hub, CA',
        destination: 'Philadelphia, PA',
        plate: 'WT-2051',
        trailer: 'WTL-8842',
      },
      {
        code: 'TRK-2287',
        carrier: 'Bluepeak',
        carrierColor: '#0F766E',
        type: 'inbound',
        status: 'en_route',
        progress: 55,
        etaMinutes: 2,
        dock: null,
        shipment: 'SHP-78463',
        driver: 'Luis Ortega',
        origin: 'San Bernardino, CA',
        destination: 'Riverside Hub, CA',
        plate: 'BP-2287',
        trailer: 'BPL-1187',
      },
      {
        code: 'TRK-2093',
        carrier: 'Northstar',
        carrierColor: '#F59E0B',
        type: 'outbound',
        status: 'departed',
        progress: 68,
        etaMinutes: 120,
        dock: null,
        shipment: 'SHP-78451',
        driver: 'Priya Nair',
        origin: 'Riverside Hub, CA',
        destination: 'Denver, CO',
        plate: 'NS-2093',
        trailer: 'NST-3093',
      },
      {
        code: 'TRK-2077',
        carrier: 'Roadway',
        carrierColor: '#7C3AED',
        type: 'inbound',
        status: 'scheduled',
        progress: 0,
        etaMinutes: 35,
        dock: null,
        shipment: 'SHP-78455',
        driver: 'Owen Brooks',
        origin: 'Los Angeles, CA',
        destination: 'Riverside Hub, CA',
        plate: 'RW-2077',
        trailer: 'RDW-0077',
      },
      {
        code: 'TRK-2088',
        carrier: 'OnRoute',
        carrierColor: '#E11D48',
        type: 'inbound',
        status: 'delayed',
        progress: 80,
        etaMinutes: 35,
        dock: null,
        shipment: 'SHP-78471',
        driver: 'Nia Foster',
        origin: 'Phoenix, AZ',
        destination: 'Riverside Hub, CA',
        plate: 'OR-2088',
        trailer: 'ONR-2088',
        notes: 'Traffic delay on I-10 near Palm Springs.',
      },
      {
        code: 'TRK-2100',
        carrier: 'Summit',
        carrierColor: '#0EA5E9',
        type: 'outbound',
        status: 'loading',
        progress: 25,
        etaMinutes: 22,
        dock: 'Bay 3',
        shipment: 'SHP-78460',
        driver: 'Marco Silva',
        origin: 'Riverside Hub, CA',
        destination: 'Seattle, WA',
        plate: 'SM-2100',
        trailer: 'SMT-6100',
      },
    ],
    shipments: [
      {
        code: 'SHP-78442',
        customer: 'Northwind Retail',
        origin: 'Riverside Hub, CA',
        destination: 'Philadelphia, PA',
        carrier: 'WareTrack',
        truck: 'TRK-2051',
        status: 'loading',
        progress: 40,
        priority: 'high',
        value: 18450,
        etaMinutes: 13,
        lines: [
          { sku: 'ELEC-8841', name: 'Smart home controllers', qty: 240 },
          { sku: 'ELEC-7720', name: 'USB-C docking stations', qty: 96 },
        ],
      },
      {
        code: 'SHP-78451',
        customer: 'Aperture Home',
        origin: 'Riverside Hub, CA',
        destination: 'Denver, CO',
        carrier: 'Northstar',
        truck: 'TRK-2093',
        status: 'in_transit',
        progress: 68,
        priority: 'standard',
        value: 9200,
        etaMinutes: 120,
        lines: [{ sku: 'HOME-5621', name: 'Ceramic cookware sets', qty: 180 }],
      },
      {
        code: 'SHP-78460',
        customer: 'Cascade Outfitters',
        origin: 'Riverside Hub, CA',
        destination: 'Seattle, WA',
        carrier: 'Summit',
        truck: 'TRK-2100',
        status: 'loading',
        progress: 25,
        priority: 'standard',
        value: 12750,
        etaMinutes: 22,
        lines: [{ sku: 'APRL-3310', name: 'Performance hoodies', qty: 420 }],
      },
      {
        code: 'SHP-78436',
        customer: 'Summit Supply',
        origin: 'Riverside Hub, CA',
        destination: 'Portland, OR',
        carrier: 'WareTrack',
        truck: null,
        status: 'delivered',
        progress: 100,
        priority: 'standard',
        value: 6300,
        deliveredMinutesAgo: 120,
        onTime: true,
        lines: [{ sku: 'IND-4482', name: 'Hydraulic valve kits', qty: 60 }],
      },
      {
        code: 'SHP-78455',
        customer: 'Golden State Grocers',
        origin: 'Riverside Hub, CA',
        destination: 'Fresno, CA',
        carrier: 'Roadway',
        truck: 'TRK-2077',
        status: 'confirmed',
        progress: 5,
        priority: 'standard',
        value: 4180,
        etaMinutes: 240,
        lines: [{ sku: 'FOOD-2210', name: 'Cold-chain meal kits', qty: 250 }],
      },
      {
        code: 'SHP-78463',
        customer: 'Bayline Logistics',
        origin: 'San Bernardino, CA',
        destination: 'Riverside Hub, CA',
        carrier: 'Bluepeak',
        truck: 'TRK-2287',
        status: 'in_transit',
        progress: 55,
        priority: 'high',
        value: 22400,
        etaMinutes: 2,
        lines: [{ sku: 'ELEC-9012', name: 'Bluetooth sensor tags', qty: 300 }],
      },
      {
        code: 'SHP-78471',
        customer: 'Palm Desert Goods',
        origin: 'Phoenix, AZ',
        destination: 'Riverside Hub, CA',
        carrier: 'OnRoute',
        truck: 'TRK-2088',
        status: 'delayed',
        progress: 80,
        priority: 'critical',
        value: 15100,
        etaMinutes: 35,
        lines: [{ sku: 'HOME-5610', name: 'Linen bedding sets', qty: 210 }],
      },
    ],
    activities: [
      { type: 'forklift', title: 'FL-01 started loading', message: 'Sam Haddad is loading TRK-2051 at Bay 1.', minutesAgo: 12, entityType: 'forklift', entityCode: 'FL-01' },
      { type: 'truck', title: 'TRK-2287 entered the geofence', message: 'Bluepeak Freight is 2 minutes from Gate A.', minutesAgo: 18, entityType: 'truck', entityCode: 'TRK-2287' },
      { type: 'shipment', title: 'SHP-78442 picked', message: '240 controllers staged at A1-01 for loading.', minutesAgo: 70, entityType: 'shipment', entityCode: 'SHP-78442' },
      { type: 'dock', title: 'Bay 4 scheduled for maintenance', message: 'Dock leveler inspection begins in 30 minutes.', minutesAgo: 120, entityType: 'dock', entityCode: 'BAY-4' },
      { type: 'inventory', title: 'Cycle count completed', message: 'Zone C count finished with 99.8% accuracy.', minutesAgo: 180 },
      { type: 'truck', title: 'TRK-2093 departed', message: 'Northstar Freight left toward Denver, CO.', minutesAgo: 25, entityType: 'truck', entityCode: 'TRK-2093' },
      { type: 'inventory', title: 'Low stock alert', message: 'Insulated jackets dropped below the reorder point.', minutesAgo: 195, entityType: 'inventory', entityCode: 'APRL-3402' },
      { type: 'truck', title: 'TRK-2088 delayed', message: 'Traffic delay on I-10 near Palm Springs.', minutesAgo: 40, entityType: 'truck', entityCode: 'TRK-2088' },
    ],
    notifications: [
      { type: 'warning', title: 'Low stock: Insulated jackets', message: 'APRL-3402 is below its reorder point.', minutesAgo: 22, unread: true, link: '/inventory' },
      { type: 'info', title: 'TRK-2287 arriving in 2 min', message: 'Bluepeak Freight is approaching Gate A.', minutesAgo: 8, unread: true, link: '/shipments' },
      { type: 'critical', title: 'Bay 4 maintenance window', message: 'Dock leveler inspection starts in 30 minutes.', minutesAgo: 45, unread: true, link: '/' },
      { type: 'success', title: 'SHP-78436 delivered on time', message: 'Signed for by Summit Supply.', minutesAgo: 120, unread: false, link: '/shipments' },
    ],
  },
  {
    site: {
      code: 'WH-02',
      name: 'Warehouse DC',
      city: 'Ontario',
      region: 'CA',
      address: '3200 Logistics Way',
      accent: '#0F766E',
      capacityPallets: 3200,
      usedPallets: 2873,
      dockCount: 8,
      forkliftCount: 4,
      scene: { variant: 'dc', rotation: 0 },
      stats: {
        otd30d: 92.1,
        otdDelta: -0.8,
        onTimeDeliveries: 2410,
        totalDeliveries: 2617,
        stockTrend: [2640, 2705, 2690, 2760, 2790, 2840, 2873],
        truckTrend: [4, 3, 5, 4, 6, 5, 3],
        otdTrend: [93.4, 93.1, 92.8, 92.9, 92.5, 92.3, 92.1],
        capacityTrend: [82.5, 84.5, 84.1, 86.3, 87.2, 88.8, 89.8],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'unloading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'loading' },
      { code: 'BAY-3', label: 'Bay 3', status: 'available' },
      { code: 'BAY-4', label: 'Bay 4', status: 'loading' },
      { code: 'BAY-5', label: 'Bay 5', status: 'maintenance' },
      { code: 'BAY-6', label: 'Bay 6', status: 'available' },
      { code: 'BAY-7', label: 'Bay 7', status: 'available' },
      { code: 'BAY-8', label: 'Bay 8', status: 'available' },
    ],
    forklifts: [
      { code: 'FL-21', name: 'Crown RC5500', operator: 'Maya Singh', status: 'unloading', battery: 68, speed: 0.5, movesToday: 34, truck: 'TRK-3144', dock: 'Bay 1' },
      { code: 'FL-22', name: 'Yale GLP050', operator: 'Dylan Reyes', status: 'loading', battery: 81, speed: 0.9, movesToday: 26, truck: 'TRK-3110', dock: 'Bay 2' },
      { code: 'FL-23', name: 'Toyota 8FBE20', operator: 'Harper Lane', status: 'moving', battery: 54, speed: 1.4, movesToday: 41, truck: null, dock: null },
      { code: 'FL-24', name: 'Hyster J2.5XN', operator: 'Noah Kim', status: 'charging', battery: 23, speed: 0, movesToday: 12, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-3110', carrier: 'Pioneer Freight', carrierColor: '#0F766E', type: 'outbound', status: 'loading', progress: 62, etaMinutes: 18, dock: 'Bay 2', shipment: 'SHP-90021', driver: 'Ava Thompson', origin: 'Warehouse DC, CA', destination: 'Chicago, IL', plate: 'PF-3110', trailer: 'PFR-1100' },
      { code: 'TRK-3144', carrier: 'Bluepeak', carrierColor: '#2563EB', type: 'inbound', status: 'unloading', progress: 88, etaMinutes: 0, dock: 'Bay 1', shipment: 'SHP-90022', driver: 'Ethan Cole', origin: 'Long Beach, CA', destination: 'Warehouse DC, CA', plate: 'BP-3144', trailer: 'BPL-3144' },
      { code: 'TRK-3188', carrier: 'Coastal Air', carrierColor: '#0EA5E9', type: 'inbound', status: 'en_route', progress: 47, etaMinutes: 8, dock: null, shipment: 'SHP-90023', driver: 'Sofia Marin', origin: 'San Diego, CA', destination: 'Warehouse DC, CA', plate: 'CA-3188', trailer: 'CAT-9188' },
      { code: 'TRK-3202', carrier: 'Northstar', carrierColor: '#F59E0B', type: 'outbound', status: 'en_route', progress: 45, etaMinutes: 95, dock: null, shipment: 'SHP-90024', driver: 'Liam Grant', origin: 'Warehouse DC, CA', destination: 'Dallas, TX', plate: 'NS-3202', trailer: 'NST-8202' },
      { code: 'TRK-3220', carrier: 'Roadway', carrierColor: '#7C3AED', type: 'inbound', status: 'scheduled', progress: 0, etaMinutes: 50, dock: null, shipment: 'SHP-90025', driver: 'Ella Brooks', origin: 'Las Vegas, NV', destination: 'Warehouse DC, CA', plate: 'RW-3220', trailer: 'RDW-3220' },
      { code: 'TRK-3235', carrier: 'Summit', carrierColor: '#E11D48', type: 'outbound', status: 'loading', progress: 18, etaMinutes: 40, dock: 'Bay 4', shipment: 'SHP-90026', driver: 'Mason Reed', origin: 'Warehouse DC, CA', destination: 'Atlanta, GA', plate: 'SM-3235', trailer: 'SMT-3235' },
    ],
    shipments: [
      { code: 'SHP-90021', customer: 'Meridian Retail', origin: 'Warehouse DC, CA', destination: 'Chicago, IL', carrier: 'Pioneer Freight', truck: 'TRK-3110', status: 'loading', progress: 62, priority: 'high', value: 31200, etaMinutes: 18, lines: [{ sku: 'ELEC-8841', name: 'Smart home controllers', qty: 600 }] },
      { code: 'SHP-90022', customer: 'Pacific Imports', origin: 'Long Beach, CA', destination: 'Warehouse DC, CA', carrier: 'Bluepeak', truck: 'TRK-3144', status: 'in_transit', progress: 88, priority: 'standard', value: 18600, etaMinutes: 5, lines: [{ sku: 'HOME-5610', name: 'Linen bedding sets', qty: 240 }] },
      { code: 'SHP-90023', customer: 'Sierra Medical', origin: 'San Diego, CA', destination: 'Warehouse DC, CA', carrier: 'Coastal Air', truck: 'TRK-3188', status: 'in_transit', progress: 47, priority: 'critical', value: 45800, etaMinutes: 8, lines: [{ sku: 'IND-4470', name: 'Safety harnesses', qty: 120 }] },
      { code: 'SHP-90024', customer: 'Lone Star Supply', origin: 'Warehouse DC, CA', destination: 'Dallas, TX', carrier: 'Northstar', truck: 'TRK-3202', status: 'in_transit', progress: 45, priority: 'standard', value: 16800, etaMinutes: 95, lines: [{ sku: 'APRL-3399', name: 'Trail running shoes', qty: 480 }] },
      { code: 'SHP-90025', customer: 'Desert Home Co.', origin: 'Las Vegas, NV', destination: 'Warehouse DC, CA', carrier: 'Roadway', truck: 'TRK-3220', status: 'confirmed', progress: 5, priority: 'standard', value: 8900, etaMinutes: 50, lines: [{ sku: 'HOME-5621', name: 'Ceramic cookware sets', qty: 150 }] },
      { code: 'SHP-90026', customer: 'Peachtree Goods', origin: 'Warehouse DC, CA', destination: 'Atlanta, GA', carrier: 'Summit', truck: 'TRK-3235', status: 'loading', progress: 18, priority: 'standard', value: 21400, etaMinutes: 40, lines: [{ sku: 'APRL-3310', name: 'Performance hoodies', qty: 720 }] },
      { code: 'SHP-90010', customer: 'Golden Gate Market', origin: 'Warehouse DC, CA', destination: 'San Francisco, CA', carrier: 'Pioneer Freight', truck: null, status: 'delivered', progress: 100, priority: 'standard', value: 11200, deliveredMinutesAgo: 240, onTime: true, lines: [{ sku: 'FOOD-2210', name: 'Cold-chain meal kits', qty: 320 }] },
    ],
    activities: [
      { type: 'shipment', title: 'SHP-90022 arrived at Bay 1', message: 'Bluepeak Freight is being unloaded by FL-21.', minutesAgo: 9, entityType: 'shipment', entityCode: 'SHP-90022' },
      { type: 'forklift', title: 'FL-23 completed a putaway', message: 'Zone B-04 replenished from inbound staging.', minutesAgo: 16, entityType: 'forklift', entityCode: 'FL-23' },
      { type: 'dock', title: 'Bay 5 maintenance started', message: 'Dock seal replacement is underway.', minutesAgo: 38, entityType: 'dock', entityCode: 'BAY-5' },
      { type: 'truck', title: 'TRK-3188 approaching', message: 'Coastal Air is 8 minutes from Gate B.', minutesAgo: 12, entityType: 'truck', entityCode: 'TRK-3188' },
      { type: 'shipment', title: 'SHP-90021 loading at 62%', message: 'Pioneer Freight trailer is filling on schedule.', minutesAgo: 24, entityType: 'shipment', entityCode: 'SHP-90021' },
    ],
    notifications: [
      { type: 'success', title: 'SHP-90010 delivered on time', message: 'Golden Gate Market accepted the delivery.', minutesAgo: 240, unread: false, link: '/shipments' },
      { type: 'critical', title: 'SHP-90023 is priority freight', message: 'Sierra Medical delivery must leave by 13:30.', minutesAgo: 35, unread: true, link: '/shipments' },
      { type: 'warning', title: 'Bay 5 out of service', message: 'Dock seal replacement in progress.', minutesAgo: 38, unread: true, link: '/' },
    ],
  },
  {
    site: {
      code: 'WH-03',
      name: 'Northline Depot',
      city: 'Sacramento',
      region: 'CA',
      address: '780 Northline Rd',
      accent: '#7C3AED',
      capacityPallets: 1200,
      usedPallets: 654,
      dockCount: 3,
      forkliftCount: 2,
      scene: { variant: 'depot', rotation: 0 },
      stats: {
        otd30d: 98.2,
        otdDelta: 1.1,
        onTimeDeliveries: 812,
        totalDeliveries: 827,
        stockTrend: [580, 602, 597, 618, 631, 642, 654],
        truckTrend: [1, 2, 1, 3, 2, 2, 1],
        otdTrend: [97.2, 97.4, 97.6, 97.5, 97.8, 98.0, 98.2],
        capacityTrend: [48.3, 50.2, 49.8, 51.5, 52.6, 53.5, 54.5],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'loading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'available' },
      { code: 'BAY-3', label: 'Bay 3', status: 'available' },
    ],
    forklifts: [
      { code: 'FL-31', name: 'Toyota 8FBE15', operator: 'Jordan Lee', status: 'loading', battery: 88, speed: 0.6, movesToday: 19, truck: 'TRK-4102', dock: 'Bay 1' },
      { code: 'FL-32', name: 'Yale GLP040', operator: 'Casey Morgan', status: 'idle', battery: 94, speed: 0, movesToday: 8, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-4102', carrier: 'WareTrack', carrierColor: '#7C3AED', type: 'outbound', status: 'loading', progress: 55, etaMinutes: 12, dock: 'Bay 1', shipment: 'SHP-95010', driver: 'Tessa Ward', origin: 'Northline Depot, CA', destination: 'Boise, ID', plate: 'WT-4102', trailer: 'WTL-4102' },
      { code: 'TRK-4144', carrier: 'Bluepeak', carrierColor: '#0F766E', type: 'inbound', status: 'en_route', progress: 36, etaMinutes: 12, dock: null, shipment: 'SHP-95011', driver: 'Kai Bennett', origin: 'Stockton, CA', destination: 'Northline Depot, CA', plate: 'BP-4144', trailer: 'BPL-4144' },
      { code: 'TRK-4177', carrier: 'Northstar', carrierColor: '#F59E0B', type: 'outbound', status: 'en_route', progress: 72, etaMinutes: 160, dock: null, shipment: 'SHP-95012', driver: 'Rory Hayes', origin: 'Northline Depot, CA', destination: 'Salt Lake City, UT', plate: 'NS-4177', trailer: 'NST-4177' },
      { code: 'TRK-4190', carrier: 'Roadway', carrierColor: '#E11D48', type: 'inbound', status: 'scheduled', progress: 0, etaMinutes: 42, dock: null, shipment: 'SHP-95013', driver: 'Mina Shah', origin: 'Reno, NV', destination: 'Northline Depot, CA', plate: 'RW-4190', trailer: 'RDW-4190' },
    ],
    shipments: [
      { code: 'SHP-95010', customer: 'Treasure Valley Outfitters', origin: 'Northline Depot, CA', destination: 'Boise, ID', carrier: 'WareTrack', truck: 'TRK-4102', status: 'loading', progress: 55, priority: 'high', value: 9800, etaMinutes: 12, lines: [{ sku: 'APRL-3399', name: 'Trail running shoes', qty: 260 }] },
      { code: 'SHP-95011', customer: 'Delta Distribution', origin: 'Stockton, CA', destination: 'Northline Depot, CA', carrier: 'Bluepeak', truck: 'TRK-4144', status: 'in_transit', progress: 36, priority: 'standard', value: 7600, etaMinutes: 12, lines: [{ sku: 'ELEC-7720', name: 'USB-C docking stations', qty: 180 }] },
      { code: 'SHP-95012', customer: 'Wasatch Retail', origin: 'Northline Depot, CA', destination: 'Salt Lake City, UT', carrier: 'Northstar', truck: 'TRK-4177', status: 'in_transit', progress: 72, priority: 'standard', value: 13200, etaMinutes: 160, lines: [{ sku: 'IND-4482', name: 'Hydraulic valve kits', qty: 90 }] },
      { code: 'SHP-95013', customer: 'Basin Supply', origin: 'Reno, NV', destination: 'Northline Depot, CA', carrier: 'Roadway', truck: 'TRK-4190', status: 'confirmed', progress: 5, priority: 'standard', value: 5400, etaMinutes: 42, lines: [{ sku: 'HOME-5602', name: 'Glass storage jars', qty: 110 }] },
      { code: 'SHP-95004', customer: 'Capitol Grocers', origin: 'Northline Depot, CA', destination: 'San Jose, CA', carrier: 'WareTrack', truck: null, status: 'delivered', progress: 100, priority: 'standard', value: 4900, deliveredMinutesAgo: 180, onTime: true, lines: [{ sku: 'FOOD-2210', name: 'Cold-chain meal kits', qty: 140 }] },
    ],
    activities: [
      { type: 'forklift', title: 'FL-31 loading TRK-4102', message: 'Jordan Lee is staging the Boise load at Bay 1.', minutesAgo: 14, entityType: 'forklift', entityCode: 'FL-31' },
      { type: 'truck', title: 'TRK-4144 is 12 minutes out', message: 'Bluepeak Freight is approaching from Stockton.', minutesAgo: 6, entityType: 'truck', entityCode: 'TRK-4144' },
      { type: 'shipment', title: 'SHP-95004 delivered', message: 'Capitol Grocers received the shipment on time.', minutesAgo: 180, entityType: 'shipment', entityCode: 'SHP-95004' },
      { type: 'inventory', title: 'Replenishment complete', message: 'Zone B-02 restocked with trail shoes.', minutesAgo: 52, entityType: 'inventory', entityCode: 'APRL-3399' },
    ],
    notifications: [
      { type: 'info', title: 'TRK-4144 inbound', message: 'Bluepeak Freight is expected in 12 minutes.', minutesAgo: 6, unread: true, link: '/' },
      { type: 'success', title: 'SHP-95004 delivered on time', message: 'Capitol Grocers accepted the delivery.', minutesAgo: 180, unread: false, link: '/shipments' },
    ],
  },
];

function buildInventory(targetPallets) {
  const pallets = CATALOG.map((item) => Math.max(1, Math.floor(targetPallets * item.share)));
  let diff = targetPallets - pallets.reduce((sum, value) => sum + value, 0);
  let index = 0;
  while (diff !== 0) {
    const i = index % pallets.length;
    if (diff > 0) {
      pallets[i] += 1;
      diff -= 1;
    } else if (pallets[i] > 1) {
      pallets[i] -= 1;
      diff += 1;
    }
    index += 1;
  }

  return CATALOG.map((item, i) => {
    const quantity = pallets[i] * item.unitsPerPallet;
    const lowStock = item.sku === 'APRL-3402' || item.sku === 'HOME-5602';
    const reorderPoint = lowStock ? Math.ceil(quantity * 1.1) : Math.round(quantity * 0.45);
    return {
      sku: item.sku,
      name: item.name,
      category: item.category,
      quantity,
      pallets: pallets[i],
      unitsPerPallet: item.unitsPerPallet,
      location: `${CATEGORY_ZONES[item.category]}-${String(i + 1).padStart(2, '0')}-${(i % 4) + 1}`,
      reorderPoint,
      lastCountedAt: new Date(Date.now() - ((i % 5) + 1) * 24 * HOUR),
    };
  });
}

function buildStages(status, now, etaDate) {
  const keys = [
    { key: 'confirmed', label: 'Order Confirmed' },
    { key: 'picked', label: 'Picked' },
    { key: 'loading', label: 'Loading' },
    { key: 'in_transit', label: 'In Transit' },
    { key: 'delivered', label: 'Delivered' },
  ];
  const activeIndex = { confirmed: 0, picked: 1, loading: 2, in_transit: 3, delivered: 4, delayed: 3 }[status] ?? 0;
  const step = 35 * MINUTE;

  return keys.map((stage, i) => {
    if (status === 'delivered') {
      return {
        ...stage,
        status: 'done',
        at: new Date((etaDate?.getTime() || now.getTime()) - (4 - i) * 45 * MINUTE),
        eta: null,
      };
    }
    if (i < activeIndex) {
      return { ...stage, status: 'done', at: new Date(now.getTime() - (activeIndex - i) * step), eta: null };
    }
    if (i === activeIndex) {
      return {
        ...stage,
        status: status === 'delayed' ? 'late' : 'active',
        at: new Date(now.getTime() - step / 2),
        eta: etaDate || new Date(now.getTime() + 45 * MINUTE),
      };
    }
    return {
      ...stage,
      status: 'upcoming',
      at: null,
      eta: new Date((etaDate?.getTime() || now.getTime()) + (i - activeIndex) * step),
    };
  });
}

function heroStages(now, etaDate) {
  return [
    { key: 'confirmed', label: 'Order Confirmed', status: 'done', at: new Date(now.getTime() - 200 * MINUTE), eta: null },
    { key: 'picked', label: 'Picked', status: 'done', at: new Date(now.getTime() - 70 * MINUTE), eta: null },
    { key: 'loading', label: 'Loading', status: 'active', at: new Date(now.getTime() - 20 * MINUTE), eta: etaDate },
    { key: 'in_transit', label: 'In Transit', status: 'upcoming', at: null, eta: new Date(etaDate.getTime() + 8 * MINUTE) },
    { key: 'delivered', label: 'Delivered', status: 'upcoming', at: null, eta: new Date(etaDate.getTime() + 40 * MINUTE) },
  ];
}

function buildShipmentDoc(shipment, now) {
  const etaDate = shipment.etaMinutes != null ? new Date(now.getTime() + shipment.etaMinutes * MINUTE) : null;
  const deliveredAt = shipment.deliveredMinutesAgo != null ? new Date(now.getTime() - shipment.deliveredMinutesAgo * MINUTE) : null;
  const stages =
    shipment.code === 'SHP-78442' && etaDate
      ? heroStages(now, etaDate)
      : buildStages(shipment.status, now, deliveredAt || etaDate);

  if (shipment.status === 'delivered' && deliveredAt) {
    stages.forEach((stage, i) => {
      stage.status = 'done';
      stage.at = new Date(deliveredAt.getTime() - (4 - i) * 35 * MINUTE);
      stage.eta = null;
    });
  }

  return {
    code: shipment.code,
    customer: shipment.customer,
    origin: shipment.origin,
    destination: shipment.destination,
    carrier: shipment.carrier,
    status: shipment.status,
    progress: shipment.progress ?? 0,
    priority: shipment.priority || 'standard',
    value: shipment.value || 0,
    eta: deliveredAt || etaDate,
    deliveredAt,
    onTime: shipment.onTime ?? null,
    stages,
    lines: shipment.lines || [],
  };
}

export async function seedDatabase({ force = false } = {}) {
  const existingSites = await Site.countDocuments();
  if (existingSites > 0 && !force) {
    return { skipped: true, sites: existingSites };
  }

  if (force) {
    await Promise.all([
      Activity.deleteMany({}),
      Notification.deleteMany({}),
      Shipment.deleteMany({}),
      Truck.deleteMany({}),
      Forklift.deleteMany({}),
      Dock.deleteMany({}),
      InventoryItem.deleteMany({}),
      Site.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash('Demo1234!', 10);
  const adminHash = await bcrypt.hash('Admin123!', 10);

  await User.create([
    {
      name: 'Maya Chen',
      email: 'admin@waretrack.demo',
      passwordHash: adminHash,
      role: 'admin',
      title: 'Platform Administrator',
      avatarColor: '#1D4ED8',
      lastLoginAt: now,
    },
    {
      name: 'Alex Chen',
      email: 'manager@waretrack.demo',
      passwordHash,
      role: 'manager',
      title: 'Operations Manager',
      avatarColor: '#0EA5E9',
      lastLoginAt: now,
    },
    {
      name: 'Sam Haddad',
      email: 'operator@waretrack.demo',
      passwordHash,
      role: 'operator',
      title: 'Forklift Operator',
      avatarColor: '#F59E0B',
      lastLoginAt: now,
    },
  ]);

  const counts = { sites: 0, docks: 0, trucks: 0, forklifts: 0, inventory: 0, shipments: 0, activities: 0, notifications: 0 };

  for (const config of SITE_CONFIGS) {
    const site = await Site.create(config.site);
    counts.sites += 1;

    const docks = await Dock.insertMany(
      config.docks.map((dock) => ({ ...dock, siteId: site._id }))
    );
    counts.docks += docks.length;
    const dockByLabel = new Map(docks.map((dock) => [dock.label, dock]));

    const inventory = await InventoryItem.insertMany(
      buildInventory(config.site.usedPallets).map((item) => ({ ...item, siteId: site._id }))
    );
    counts.inventory += inventory.length;

    const truckDocs = await Truck.insertMany(
      config.trucks.map(({ dock, shipment, ...truck }) => ({
        ...truck,
        siteId: site._id,
        dockId: dock ? dockByLabel.get(dock)?._id || null : null,
      }))
    );
    counts.trucks += truckDocs.length;
    const truckByCode = new Map(truckDocs.map((truck) => [truck.code, truck]));

    const shipmentDocs = await Shipment.insertMany(
      config.shipments.map(({ truck, ...shipment }) => ({
        ...buildShipmentDoc(shipment, now),
        siteId: site._id,
        truckId: truck ? truckByCode.get(truck)?._id || null : null,
      }))
    );
    counts.shipments += shipmentDocs.length;
    const shipmentByCode = new Map(shipmentDocs.map((shipment) => [shipment.code, shipment]));

    for (const def of config.trucks) {
      if (!def.shipment) continue;
      const truck = truckByCode.get(def.code);
      const shipment = shipmentByCode.get(def.shipment);
      if (truck && shipment) {
        truck.shipmentId = shipment._id;
        await truck.save();
      }
    }

    for (const dock of docks) {
      const truck = truckDocs.find((item) => item.dockId?.toString() === dock._id.toString());
      if (truck) {
        dock.truckId = truck._id;
        dock.shipmentId = truck.shipmentId || null;
        await dock.save();
      }
    }

    const forklifts = await Forklift.insertMany(
      config.forklifts.map(({ truck, dock, ...forklift }) => ({
        ...forklift,
        siteId: site._id,
        assignedTruckId: truck ? truckByCode.get(truck)?._id || null : null,
        dockId: dock ? dockByLabel.get(dock)?._id || null : null,
      }))
    );
    counts.forklifts += forklifts.length;

    const activities = config.activities.map((activity) => ({
      siteId: site._id,
      type: activity.type,
      title: activity.title,
      message: activity.message,
      entityType: activity.entityType || null,
      entityId: activity.entityCode
        ? truckByCode.get(activity.entityCode)?._id?.toString() ||
          shipmentByCode.get(activity.entityCode)?._id?.toString() ||
          dockByLabel.get(activity.entityCode)?.code ||
          null
        : null,
      createdAt: new Date(now.getTime() - activity.minutesAgo * MINUTE),
      updatedAt: new Date(now.getTime() - activity.minutesAgo * MINUTE),
    }));
    if (activities.length) {
      await Activity.insertMany(activities);
      counts.activities += activities.length;
    }

    const notifications = config.notifications.map((notification) => ({
      siteId: site._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      read: !notification.unread,
      link: notification.link || null,
      createdAt: new Date(now.getTime() - notification.minutesAgo * MINUTE),
      updatedAt: new Date(now.getTime() - notification.minutesAgo * MINUTE),
    }));
    if (notifications.length) {
      await Notification.insertMany(notifications);
      counts.notifications += notifications.length;
    }
  }

  return { skipped: false, ...counts };
}
