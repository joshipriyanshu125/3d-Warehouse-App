import bcrypt from 'bcryptjs';
import { createId, resetStore, store } from '../store/memory.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const CATALOG = [
  { sku: 'PKG-BOX-01', name: 'Cardboard Box (M)', category: 'Industrial', unitsPerPallet: 48, share: 0.21 },
  { sku: 'CON-PLT-02', name: 'Plastic Container', category: 'Home Goods', unitsPerPallet: 32, share: 0.14 },
  { sku: 'PPE-HLM-03', name: 'Safety Helmet', category: 'Industrial', unitsPerPallet: 24, share: 0.04, low: true },
  { sku: 'PKG-TAP-04', name: 'Packing Tape', category: 'Industrial', unitsPerPallet: 60, share: 0.13 },
  { sku: 'ELC-LED-05', name: 'LED Panel 60x60', category: 'Electronics', unitsPerPallet: 24, share: 0.12 },
  { sku: 'HOM-CHR-06', name: 'Office Chair', category: 'Home Goods', unitsPerPallet: 12, share: 0.06, low: true },
  { sku: 'PPE-GLV-07', name: 'Nitrile Gloves', category: 'Industrial', unitsPerPallet: 48, share: 0.09 },
  { sku: 'CLD-PEA-08', name: 'Frozen Peas 10 kg', category: 'Food & Bev', unitsPerPallet: 40, share: 0.08 },
  { sku: 'CLD-WTR-09', name: 'Spring Water 24-pack', category: 'Food & Bev', unitsPerPallet: 36, share: 0.05, low: true },
  { sku: 'ELC-SNS-10', name: 'Smart Home Controllers', category: 'Electronics', unitsPerPallet: 30, share: 0.04 },
  { sku: 'APR-HOD-11', name: 'Performance Hoodies', category: 'Apparel', unitsPerPallet: 36, share: 0.025 },
  { sku: 'ELC-DCK-12', name: 'USB-C Docking Stations', category: 'Electronics', unitsPerPallet: 24, share: 0.015 },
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
      capacityPallets: 1600,
      usedPallets: 1412,
      dockCount: 6,
      forkliftCount: 3,
      scene: { variant: 'hub', rotation: 0 },
      stats: {
        otd30d: 96.6,
        otdDelta: 0.4,
        onTimeDeliveries: 113,
        totalDeliveries: 117,
        stockTrend: [1302, 1324, 1298, 1355, 1370, 1392, 1412],
        truckTrend: [1, 2, 1, 2, 3, 1, 2],
        otdTrend: [95.8, 96.0, 95.9, 96.2, 96.1, 96.4, 96.6],
        capacityTrend: [81.4, 82.8, 81.1, 84.7, 85.6, 87.0, 88.3],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'loading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'available' },
      { code: 'BAY-3', label: 'Bay 3', status: 'unloading' },
      { code: 'BAY-4', label: 'Bay 4', status: 'maintenance' },
      { code: 'BAY-5', label: 'Bay 5', status: 'available' },
      { code: 'BAY-6', label: 'Bay 6', status: 'available' },
    ],
    forklifts: [
      {
        code: 'FL-01',
        name: 'Toyota 8FBE18',
        operator: 'Jungho Kang',
        status: 'loading',
        battery: 76,
        speed: 0.8,
        movesToday: 29,
        truck: 'TRK-2051',
        dock: 'Bay 1',
      },
      {
        code: 'FL-02',
        name: 'Hyster J2.0XN',
        operator: 'Riley Park',
        status: 'charging',
        battery: 34,
        speed: 0,
        movesToday: 14,
        truck: null,
        dock: null,
      },
      {
        code: 'FL-03',
        name: 'Jungheinrich EFG',
        operator: 'Sam Haddad',
        status: 'unloading',
        battery: 88,
        speed: 1.1,
        movesToday: 22,
        truck: 'TRK-2100',
        dock: 'Bay 3',
      },
    ],
    trucks: [
      {
        code: 'TRK-2051',
        carrier: 'WareTrack',
        carrierColor: '#2563EB',
        type: 'outbound',
        status: 'loading',
        progress: 45,
        etaMinutes: 12,
        dock: 'Bay 1',
        shipment: 'SHP-78442',
        driver: 'Dana Whitfield',
        origin: 'Riverside Hub, CA',
        destination: 'Philadelphia, PA',
        plate: 'WT-2051',
        trailer: 'WTL-8842',
      },
      {
        code: 'TRK-2100',
        carrier: 'Bluepeak',
        carrierColor: '#0F766E',
        type: 'inbound',
        status: 'unloading',
        progress: 62,
        etaMinutes: 8,
        dock: 'Bay 3',
        shipment: 'SHP-78460',
        driver: 'Marco Silva',
        origin: 'Oakland, CA',
        destination: 'Riverside Hub, CA',
        plate: 'BP-2100',
        trailer: 'BPL-6100',
      },
      {
        code: 'TRK-2287',
        carrier: 'Summit Freight',
        carrierColor: '#0EA5E9',
        type: 'inbound',
        status: 'en_route',
        progress: 60,
        etaMinutes: 2,
        dock: null,
        shipment: 'SHP-78463',
        driver: 'Luis Ortega',
        origin: 'San Bernardino, CA',
        destination: 'Riverside Hub, CA',
        plate: 'SF-2287',
        trailer: 'SFT-1187',
      },
      {
        code: 'TRK-2093',
        carrier: 'Northstar',
        carrierColor: '#F59E0B',
        type: 'outbound',
        status: 'departed',
        progress: 35,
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
        etaMinutes: 28,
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
        etaMinutes: 18,
        dock: null,
        shipment: 'SHP-78471',
        driver: 'Nia Foster',
        origin: 'Phoenix, AZ',
        destination: 'Riverside Hub, CA',
        plate: 'OR-2088',
        trailer: 'ONR-2088',
        notes: 'Traffic delay on I-10 near Palm Springs.',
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
        progress: 45,
        priority: 'high',
        value: 18450,
        etaMinutes: 12,
        lines: [
          { sku: 'PKG-BOX-01', name: 'Cardboard Box (M)', qty: 240 },
          { sku: 'ELC-LED-05', name: 'LED Panel 60x60', qty: 96 },
        ],
      },
      {
        code: 'SHP-78460',
        customer: 'Cascade Outfitters',
        origin: 'Oakland, CA',
        destination: 'Riverside Hub, CA',
        carrier: 'Bluepeak',
        truck: 'TRK-2100',
        status: 'loading',
        progress: 62,
        priority: 'standard',
        value: 12750,
        etaMinutes: 8,
        lines: [{ sku: 'CON-PLT-02', name: 'Plastic Container', qty: 180 }],
      },
      {
        code: 'SHP-78463',
        customer: 'Bayline Logistics',
        origin: 'San Bernardino, CA',
        destination: 'Riverside Hub, CA',
        carrier: 'Summit Freight',
        truck: 'TRK-2287',
        status: 'in_transit',
        progress: 60,
        priority: 'high',
        value: 22400,
        etaMinutes: 2,
        lines: [{ sku: 'ELC-SNS-10', name: 'Smart Home Controllers', qty: 300 }],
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
        lines: [{ sku: 'HOM-CHR-06', name: 'Office Chair', qty: 72 }],
      },
      {
        code: 'SHP-78455',
        customer: 'Golden State Grocers',
        origin: 'Los Angeles, CA',
        destination: 'Riverside Hub, CA',
        carrier: 'Roadway',
        truck: 'TRK-2077',
        status: 'confirmed',
        progress: 10,
        priority: 'standard',
        value: 4180,
        etaMinutes: 240,
        lines: [{ sku: 'CLD-PEA-08', name: 'Frozen Peas 10 kg', qty: 250 }],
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
        etaMinutes: 18,
        lines: [{ sku: 'PPE-HLM-03', name: 'Safety Helmet', qty: 160 }],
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
        lines: [{ sku: 'PKG-TAP-04', name: 'Packing Tape', qty: 120 }],
      },
    ],
    activities: [
      { type: 'forklift', title: 'FL-01 started loading', message: 'Jungho Kang is loading TRK-2051 at Bay 1.', minutesAgo: 8, entityType: 'forklift', entityCode: 'FL-01' },
      { type: 'truck', title: 'TRK-2287 entered the geofence', message: 'Summit Freight is 2 minutes from Gate A.', minutesAgo: 14, entityType: 'truck', entityCode: 'TRK-2287' },
      { type: 'shipment', title: 'SHP-78442 picked', message: '240 cartons staged at D-01-1 for loading.', minutesAgo: 55, entityType: 'shipment', entityCode: 'SHP-78442' },
      { type: 'dock', title: 'Bay 4 maintenance active', message: 'Dock leveler inspection underway.', minutesAgo: 95, entityType: 'dock', entityCode: 'BAY-4' },
      { type: 'inventory', title: 'Low stock: Safety Helmet', message: 'PPE-HLM-03 dropped below reorder threshold.', minutesAgo: 140, entityType: 'inventory', entityCode: 'PPE-HLM-03' },
    ],
    notifications: [
      { type: 'warning', title: 'Low stock: Safety Helmet', message: 'PPE-HLM-03 is below its reorder point.', minutesAgo: 22, unread: true, link: '/inventory' },
      { type: 'info', title: 'TRK-2287 arriving in 2 min', message: 'Summit Freight is approaching Gate A.', minutesAgo: 6, unread: true, link: '/shipments' },
      { type: 'critical', title: 'Bay 4 maintenance window', message: 'Dock leveler inspection in progress.', minutesAgo: 45, unread: true, link: '/' },
    ],
  },
  {
    site: {
      code: 'WH-02',
      name: 'Northgate DC',
      city: 'Portland',
      region: 'OR',
      address: '4500 Northgate Way',
      accent: '#2563EB',
      capacityPallets: 4000,
      usedPallets: 3310,
      dockCount: 5,
      forkliftCount: 3,
      scene: { variant: 'dc', rotation: 0 },
      stats: {
        otd30d: 98.2,
        otdDelta: 0.4,
        onTimeDeliveries: 2410,
        totalDeliveries: 2454,
        stockTrend: [3090, 3140, 3185, 3210, 3255, 3280, 3310],
        truckTrend: [3, 4, 3, 5, 4, 3, 3],
        otdTrend: [97.4, 97.6, 97.8, 97.9, 98.0, 98.1, 98.2],
        capacityTrend: [77.3, 78.5, 79.6, 80.3, 81.4, 82.0, 82.8],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'unloading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'loading' },
      { code: 'BAY-3', label: 'Bay 3', status: 'available' },
      { code: 'BAY-4', label: 'Bay 4', status: 'available' },
      { code: 'BAY-5', label: 'Bay 5', status: 'maintenance' },
    ],
    forklifts: [
      { code: 'FL-05', name: 'Crown RC5500', operator: 'Maya Singh', status: 'loading', battery: 76, speed: 1.0, movesToday: 34, truck: 'TRK-1727', dock: 'Bay 2' },
      { code: 'FL-06', name: 'Yale GLP050', operator: 'Dylan Reyes', status: 'unloading', battery: 82, speed: 0.9, movesToday: 26, truck: 'TRK-2548', dock: 'Bay 1' },
      { code: 'FL-07', name: 'Toyota 8FBE20', operator: 'Harper Lane', status: 'moving', battery: 58, speed: 1.3, movesToday: 41, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-2548', carrier: 'Bluepeak', carrierColor: '#2563EB', type: 'inbound', status: 'unloading', progress: 72, etaMinutes: 6, dock: 'Bay 1', shipment: 'SHP-90022', driver: 'Ethan Cole', origin: 'Seattle, WA', destination: 'Northgate DC, OR', plate: 'BP-2548', trailer: 'BPL-2548' },
      { code: 'TRK-1727', carrier: 'Nordline', carrierColor: '#0F766E', type: 'outbound', status: 'loading', progress: 58, etaMinutes: 14, dock: 'Bay 2', shipment: 'SHP-90021', driver: 'Ava Thompson', origin: 'Northgate DC, OR', destination: 'Chicago, IL', plate: 'NL-1727', trailer: 'NLD-1727' },
      { code: 'TRK-3188', carrier: 'Coastal Air', carrierColor: '#0EA5E9', type: 'inbound', status: 'en_route', progress: 50, etaMinutes: 3, dock: null, shipment: 'SHP-90023', driver: 'Sofia Marin', origin: 'Tacoma, WA', destination: 'Northgate DC, OR', plate: 'CA-3188', trailer: 'CAT-9188' },
      { code: 'TRK-3202', carrier: 'Northstar', carrierColor: '#F59E0B', type: 'outbound', status: 'departed', progress: 40, etaMinutes: 95, dock: null, shipment: 'SHP-90024', driver: 'Liam Grant', origin: 'Northgate DC, OR', destination: 'Dallas, TX', plate: 'NS-3202', trailer: 'NST-8202' },
    ],
    shipments: [
      { code: 'SHP-90021', customer: 'Meridian Retail', origin: 'Northgate DC, OR', destination: 'Chicago, IL', carrier: 'Nordline', truck: 'TRK-1727', status: 'loading', progress: 58, priority: 'high', value: 31200, etaMinutes: 14, lines: [{ sku: 'ELC-LED-05', name: 'LED Panel 60x60', qty: 600 }] },
      { code: 'SHP-90022', customer: 'Pacific Imports', origin: 'Seattle, WA', destination: 'Northgate DC, OR', carrier: 'Bluepeak', truck: 'TRK-2548', status: 'in_transit', progress: 72, priority: 'standard', value: 18600, etaMinutes: 6, lines: [{ sku: 'HOM-CHR-06', name: 'Office Chair', qty: 120 }] },
      { code: 'SHP-90023', customer: 'Sierra Medical', origin: 'Tacoma, WA', destination: 'Northgate DC, OR', carrier: 'Coastal Air', truck: 'TRK-3188', status: 'in_transit', progress: 50, priority: 'critical', value: 45800, etaMinutes: 3, lines: [{ sku: 'PPE-GLV-07', name: 'Nitrile Gloves', qty: 320 }] },
    ],
    activities: [
      { type: 'forklift', title: 'FL-05 loading TRK-1727', message: 'Maya Singh is staging pallets at Bay 2.', minutesAgo: 10, entityType: 'forklift', entityCode: 'FL-05' },
      { type: 'shipment', title: 'SHP-90022 unloading at Bay 1', message: 'Bluepeak Freight is unloading 120 units.', minutesAgo: 19, entityType: 'shipment', entityCode: 'SHP-90022' },
    ],
    notifications: [
      { type: 'critical', title: 'SHP-90023 priority inbound', message: 'Coastal Air arriving at Gate A in 3 minutes.', minutesAgo: 15, unread: true, link: '/shipments' },
    ],
  },
  {
    site: {
      code: 'WH-03',
      name: 'Eastport Cold Chain',
      city: 'Newark',
      region: 'NJ',
      address: '890 Harbor Cold Pkwy',
      accent: '#0EA5E9',
      capacityPallets: 1200,
      usedPallets: 900,
      dockCount: 3,
      forkliftCount: 2,
      scene: { variant: 'cold', rotation: 0 },
      stats: {
        otd30d: 99.0,
        otdDelta: 0.4,
        onTimeDeliveries: 980,
        totalDeliveries: 990,
        stockTrend: [810, 825, 845, 860, 875, 890, 900],
        truckTrend: [2, 2, 1, 3, 2, 2, 3],
        otdTrend: [98.4, 98.5, 98.6, 98.8, 98.9, 98.9, 99.0],
        capacityTrend: [67.5, 68.8, 70.4, 71.7, 72.9, 74.2, 75.0],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'available' },
      { code: 'BAY-2', label: 'Bay 2', status: 'unloading' },
      { code: 'BAY-3', label: 'Bay 3', status: 'reserved' },
    ],
    forklifts: [
      { code: 'FL-07', name: 'Toyota 8FBE15', operator: 'Jordan Lee', status: 'unloading', battery: 76, speed: 0.8, movesToday: 29, truck: 'TRK-2248', dock: 'Bay 2' },
      { code: 'FL-08', name: 'Yale GLP040', operator: 'Casey Morgan', status: 'moving', battery: 91, speed: 1.1, movesToday: 18, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-2248', carrier: 'WareTrack', carrierColor: '#2563EB', type: 'inbound', status: 'unloading', progress: 55, etaMinutes: 10, dock: 'Bay 2', shipment: 'SHP-78445', driver: 'Tessa Ward', origin: 'Boston, MA', destination: 'Eastport Cold Chain, NJ', plate: 'WT-2248', trailer: 'WTL-2248' },
      { code: 'TRK-2603', carrier: 'Bluepeak', carrierColor: '#0EA5E9', type: 'inbound', status: 'docking', progress: 40, etaMinutes: 1, dock: 'Bay 3', shipment: 'SHP-78472', driver: 'Kai Bennett', origin: 'Philadelphia, PA', destination: 'Eastport Cold Chain, NJ', plate: 'BP-2603', trailer: 'BPL-2603' },
      { code: 'TRK-4177', carrier: 'Northstar', carrierColor: '#F59E0B', type: 'outbound', status: 'en_route', progress: 72, etaMinutes: 4, dock: null, shipment: 'SHP-95012', driver: 'Rory Hayes', origin: 'Eastport Cold Chain, NJ', destination: 'Baltimore, MD', plate: 'NS-4177', trailer: 'NST-4177' },
    ],
    shipments: [
      { code: 'SHP-78445', customer: 'Harbor Fresh Foods', origin: 'Boston, MA', destination: 'Eastport Cold Chain, NJ', carrier: 'WareTrack', truck: 'TRK-2248', status: 'loading', progress: 55, priority: 'high', value: 19800, etaMinutes: 10, lines: [{ sku: 'CLD-PEA-08', name: 'Frozen Peas 10 kg', qty: 360 }] },
      { code: 'SHP-78472', customer: 'Harbor & Co.', origin: 'Philadelphia, PA', destination: 'Eastport Cold Chain, NJ', carrier: 'Bluepeak', truck: 'TRK-2603', status: 'in_transit', progress: 78, priority: 'standard', value: 14600, etaMinutes: 4, lines: [{ sku: 'CLD-WTR-09', name: 'Spring Water 24-pack', qty: 240 }] },
      { code: 'SHP-95012', customer: 'Chesapeake Grocers', origin: 'Eastport Cold Chain, NJ', destination: 'Baltimore, MD', carrier: 'Northstar', truck: 'TRK-4177', status: 'in_transit', progress: 72, priority: 'standard', value: 13200, etaMinutes: 45, lines: [{ sku: 'PPE-GLV-07', name: 'Nitrile Gloves', qty: 180 }] },
    ],
    activities: [
      { type: 'truck', title: 'TRK-2603 reversing into Bay 3', message: 'Bluepeak cold-chain unit docking at Bay 3.', minutesAgo: 3, entityType: 'truck', entityCode: 'TRK-2603' },
      { type: 'forklift', title: 'FL-07 unloading Bay 2', message: 'Jordan Lee moving frozen goods to cold zone E.', minutesAgo: 12, entityType: 'forklift', entityCode: 'FL-07' },
    ],
    notifications: [
      { type: 'info', title: 'TRK-2603 docking at Bay 3', message: 'Reversing into refrigerated bay 3.', minutesAgo: 3, unread: true, link: '/' },
    ],
  },
  {
    site: {
      code: 'WH-04',
      name: 'Southfield Cross-Dock',
      city: 'Detroit',
      region: 'MI',
      address: '2140 Southfield Loop',
      accent: '#2563EB',
      capacityPallets: 1100,
      usedPallets: 610,
      dockCount: 4,
      forkliftCount: 4,
      scene: { variant: 'crossdock', rotation: 0 },
      stats: {
        otd30d: 96.2,
        otdDelta: 0.4,
        onTimeDeliveries: 740,
        totalDeliveries: 769,
        stockTrend: [560, 575, 582, 595, 600, 605, 610],
        truckTrend: [3, 4, 2, 4, 3, 4, 4],
        otdTrend: [95.4, 95.6, 95.7, 95.9, 96.0, 96.1, 96.2],
        capacityTrend: [50.9, 52.3, 52.9, 54.1, 54.5, 55.0, 55.5],
      },
    },
    docks: [
      { code: 'IN-1', label: 'In 1', status: 'unloading' },
      { code: 'IN-2', label: 'In 2', status: 'reserved' },
      { code: 'OUT-1', label: 'Out 1', status: 'available' },
      { code: 'OUT-2', label: 'Out 2', status: 'loading' },
    ],
    forklifts: [
      { code: 'FL-10', name: 'Jungheinrich EFG', operator: 'Ollie Hayes', status: 'unloading', battery: 84, speed: 1.2, movesToday: 38, truck: 'TRK-2205', dock: 'In 1' },
      { code: 'FL-11', name: 'Toyota 8FBE18', operator: 'Chloe Price', status: 'loading', battery: 79, speed: 1.0, movesToday: 27, truck: 'TRK-1228', dock: 'Out 2' },
      { code: 'FL-12', name: 'Toyota 8FBE18', operator: 'Aiden Cho', status: 'charging', battery: 81, speed: 0, movesToday: 24, truck: null, dock: null },
      { code: 'FL-13', name: 'Crown RC5500', operator: 'Nora Vance', status: 'moving', battery: 64, speed: 1.4, movesToday: 31, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-2205', carrier: 'Warehouse Freight', carrierColor: '#2563EB', type: 'inbound', status: 'unloading', progress: 38, etaMinutes: 13, dock: 'In 1', shipment: 'SHP-78450', driver: 'Noah Evans', origin: 'Toledo, OH', destination: 'Southfield Cross-Dock, MI', plate: 'OH-9464', trailer: 'WHF-2205' },
      { code: 'TRK-1228', carrier: 'Nordline Logistics', carrierColor: '#0F766E', type: 'outbound', status: 'loading', progress: 65, etaMinutes: 10, dock: 'Out 2', shipment: 'SHP-78452', driver: 'Hana Kim', origin: 'Southfield Cross-Dock, MI', destination: 'Providence, RI', plate: 'NL-1228', trailer: 'NLL-1228' },
      { code: 'TRK-2207', carrier: 'Nordline Logistics', carrierColor: '#0EA5E9', type: 'inbound', status: 'docking', progress: 35, etaMinutes: 1, dock: 'In 2', shipment: 'SHP-78456', driver: 'Liam Cruz', origin: 'Cleveland, OH', destination: 'Southfield Cross-Dock, MI', plate: 'NL-2207', trailer: 'NLL-2207' },
      { code: 'TRK-2481', carrier: 'WareTrack', carrierColor: '#F59E0B', type: 'inbound', status: 'en_route', progress: 78, etaMinutes: 3, dock: null, shipment: 'SHP-78459', driver: 'Jules Haddad', origin: 'Ann Arbor, MI', destination: 'Southfield Cross-Dock, MI', plate: 'WT-2481', trailer: 'WTL-2481' },
    ],
    shipments: [
      { code: 'SHP-78450', customer: 'Oakridge Market', origin: 'Toledo, OH', destination: 'Southfield Cross-Dock, MI', carrier: 'Warehouse Freight', truck: 'TRK-2205', status: 'loading', progress: 38, priority: 'high', value: 24500, etaMinutes: 13, lines: [{ sku: 'PKG-BOX-01', name: 'Cardboard Box (M)', qty: 350 }] },
      { code: 'SHP-78452', customer: 'Harbor & Co.', origin: 'Southfield Cross-Dock, MI', destination: 'Providence, RI', carrier: 'Nordline Logistics', truck: 'TRK-1228', status: 'loading', progress: 65, priority: 'standard', value: 18900, etaMinutes: 10, lines: [{ sku: 'ELC-LED-05', name: 'LED Panel 60x60', qty: 140 }] },
      { code: 'SHP-78456', customer: 'Denville Grocers', origin: 'Cleveland, OH', destination: 'Southfield Cross-Dock, MI', carrier: 'Nordline Logistics', truck: 'TRK-2207', status: 'in_transit', progress: 88, priority: 'standard', value: 14300, etaMinutes: 2, lines: [{ sku: 'CLD-WTR-09', name: 'Spring Water 24-pack', qty: 240 }] },
      { code: 'SHP-78459', customer: 'Horizon Retail', origin: 'Ann Arbor, MI', destination: 'Southfield Cross-Dock, MI', carrier: 'WareTrack', truck: 'TRK-2481', status: 'in_transit', progress: 78, priority: 'standard', value: 9800, etaMinutes: 3, lines: [{ sku: 'PPE-HLM-03', name: 'Safety Helmet', qty: 80 }] },
    ],
    activities: [
      { type: 'forklift', title: 'FL-10 unloading TRK-2205', message: 'Ollie Hayes transferring 3/8 pallets at In 1.', minutesAgo: 4, entityType: 'forklift', entityCode: 'FL-10' },
      { type: 'truck', title: 'TRK-2207 reversing into In 2', message: 'Nordline Logistics docking at bay In 2.', minutesAgo: 2, entityType: 'truck', entityCode: 'TRK-2207' },
    ],
    notifications: [
      { type: 'info', title: 'TRK-2207 docking at In 2', message: 'Reversing into bay In 2.', minutesAgo: 2, unread: true, link: '/' },
    ],
  },
  {
    site: {
      code: 'WH-05',
      name: 'Westgate Robotics Hub',
      city: 'Austin',
      region: 'TX',
      address: '6100 Westgate Innovation Dr',
      accent: '#3B82F6',
      capacityPallets: 2400,
      usedPallets: 1730,
      dockCount: 6,
      forkliftCount: 3,
      scene: { variant: 'robotics', rotation: 0 },
      stats: {
        otd30d: 95.9,
        otdDelta: 0.4,
        onTimeDeliveries: 1490,
        totalDeliveries: 1554,
        stockTrend: [1610, 1630, 1655, 1680, 1695, 1715, 1730],
        truckTrend: [3, 2, 4, 3, 4, 4, 4],
        otdTrend: [95.0, 95.2, 95.4, 95.5, 95.7, 95.8, 95.9],
        capacityTrend: [67.1, 67.9, 69.0, 70.0, 70.6, 71.5, 72.1],
      },
    },
    docks: [
      { code: 'BAY-1', label: 'Bay 1', status: 'loading' },
      { code: 'BAY-2', label: 'Bay 2', status: 'available' },
      { code: 'BAY-3', label: 'Bay 3', status: 'reserved' },
      { code: 'BAY-4', label: 'Bay 4', status: 'unloading' },
      { code: 'BAY-5', label: 'Bay 5', status: 'available' },
      { code: 'BAY-6', label: 'Bay 6', status: 'available' },
    ],
    forklifts: [
      { code: 'FL-15', name: 'Toyota 8FBE18', operator: 'Mina Shah', status: 'loading', battery: 84, speed: 1.5, movesToday: 29, truck: 'TRK-2338', dock: 'Bay 1' },
      { code: 'FL-16', name: 'Crown RC5500', operator: 'Lucas Meyer', status: 'unloading', battery: 71, speed: 1.2, movesToday: 23, truck: 'TRK-1374', dock: 'Bay 4' },
      { code: 'FL-17', name: 'Hyster J2.5XN', operator: 'Elena Cruz', status: 'charging', battery: 42, speed: 0, movesToday: 11, truck: null, dock: null },
    ],
    trucks: [
      { code: 'TRK-2338', carrier: 'Cargoline', carrierColor: '#2563EB', type: 'outbound', status: 'loading', progress: 52, etaMinutes: 11, dock: 'Bay 1', shipment: 'SHP-78465', driver: 'Owen Brooks', origin: 'Westgate Robotics Hub, TX', destination: 'Houston, TX', plate: 'CG-2338', trailer: 'CGL-2338' },
      { code: 'TRK-1374', carrier: 'WareTrack', carrierColor: '#0EA5E9', type: 'inbound', status: 'unloading', progress: 48, etaMinutes: 14, dock: 'Bay 4', shipment: 'SHP-78466', driver: 'Aria Patel', origin: 'San Antonio, TX', destination: 'Westgate Robotics Hub, TX', plate: 'WT-1374', trailer: 'WTL-1374' },
      { code: 'TRK-2372', carrier: 'Westrock Freight', carrierColor: '#4F46E5', type: 'inbound', status: 'docking', progress: 45, etaMinutes: 1, dock: 'Bay 3', shipment: 'SHP-78468', driver: 'Samir Rao', origin: 'Dallas, TX', destination: 'Westgate Robotics Hub, TX', plate: 'WR-2372', trailer: 'WRF-2372' },
      { code: 'TRK-2390', carrier: 'Northstar', carrierColor: '#F59E0B', type: 'outbound', status: 'en_route', progress: 30, etaMinutes: 5, dock: null, shipment: 'SHP-78469', driver: 'Cole Turner', origin: 'Westgate Robotics Hub, TX', destination: 'El Paso, TX', plate: 'NS-2390', trailer: 'NST-2390' },
    ],
    shipments: [
      { code: 'SHP-78465', customer: 'Lone Star Tech', origin: 'Westgate Robotics Hub, TX', destination: 'Houston, TX', carrier: 'Cargoline', truck: 'TRK-2338', status: 'loading', progress: 52, priority: 'high', value: 28900, etaMinutes: 11, lines: [{ sku: 'ELC-LED-05', name: 'LED Panel 60x60', qty: 410 }] },
      { code: 'SHP-78466', customer: 'Alamo Distribution', origin: 'San Antonio, TX', destination: 'Westgate Robotics Hub, TX', carrier: 'WareTrack', truck: 'TRK-1374', status: 'loading', progress: 48, priority: 'standard', value: 16400, etaMinutes: 14, lines: [{ sku: 'PKG-BOX-01', name: 'Cardboard Box (M)', qty: 500 }] },
      { code: 'SHP-78468', customer: 'Berville Grocers', origin: 'Dallas, TX', destination: 'Westgate Robotics Hub, TX', carrier: 'Westrock Freight', truck: 'TRK-2372', status: 'in_transit', progress: 85, priority: 'standard', value: 19200, etaMinutes: 2, lines: [{ sku: 'PPE-GLV-07', name: 'Nitrile Gloves', qty: 380 }] },
    ],
    activities: [
      { type: 'forklift', title: 'FL-15 loading TRK-2338 at Bay 1', message: 'Mina Shah staging autonomous pallet rack.', minutesAgo: 5, entityType: 'forklift', entityCode: 'FL-15' },
      { type: 'truck', title: 'TRK-2372 reversing into Bay 3', message: 'Westrock Freight backing into Bay 3.', minutesAgo: 2, entityType: 'truck', entityCode: 'TRK-2372' },
    ],
    notifications: [
      { type: 'info', title: 'TRK-2372 docking at Bay 3', message: 'Westrock Freight reversing into Bay 3.', minutesAgo: 2, unread: true, link: '/' },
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
    const lowStock = Boolean(item.low);
    const reorderPoint = lowStock ? Math.ceil(quantity * 1.25) : Math.round(quantity * 0.42);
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
  const existingSites = store.sites.length;
  if (existingSites > 0 && !force) {
    return { skipped: true, sites: existingSites };
  }

  if (force) {
    resetStore();
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash('Demo1234!', 10);
  const adminHash = await bcrypt.hash('Admin123!', 10);

  store.users.push(
    {
      id: createId(),
      name: 'Maya Chen',
      email: 'admin@waretrack.demo',
      passwordHash: adminHash,
      role: 'admin',
      title: 'Platform Administrator',
      avatarColor: '#1D4ED8',
      refreshTokenHash: undefined,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      name: 'Alex Chen',
      email: 'manager@waretrack.demo',
      passwordHash,
      role: 'manager',
      title: 'Operations Manager',
      avatarColor: '#0EA5E9',
      refreshTokenHash: undefined,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId(),
      name: 'Sam Haddad',
      email: 'operator@waretrack.demo',
      passwordHash,
      role: 'operator',
      title: 'Forklift Operator',
      avatarColor: '#F59E0B',
      refreshTokenHash: undefined,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    }
  );

  const counts = { sites: 0, docks: 0, trucks: 0, forklifts: 0, inventory: 0, shipments: 0, activities: 0, notifications: 0 };

  for (const config of SITE_CONFIGS) {
    const site = {
      status: 'active',
      timezone: 'America/Los_Angeles',
      ...config.site,
      id: createId(),
      createdAt: now,
      updatedAt: now,
    };
    store.sites.push(site);
    counts.sites += 1;

    const docks = config.docks.map((dock) => ({
      id: createId(),
      siteId: site.id,
      code: dock.code,
      label: dock.label,
      status: dock.status || 'available',
      truckId: null,
      shipmentId: null,
      createdAt: now,
      updatedAt: now,
    }));
    store.docks.push(...docks);
    counts.docks += docks.length;
    const dockByLabel = new Map(docks.map((dock) => [dock.label, dock]));
    const dockByCode = new Map(docks.map((dock) => [dock.code, dock]));

    const inventory = buildInventory(config.site.usedPallets).map((item) => ({
      id: createId(),
      siteId: site.id,
      ...item,
      createdAt: now,
      updatedAt: now,
    }));
    store.inventory.push(...inventory);
    counts.inventory += inventory.length;

    const truckDocs = config.trucks.map(({ dock, shipment, ...truck }) => ({
      carrierColor: '#2563EB',
      progress: 0,
      etaMinutes: 0,
      driver: '',
      origin: '',
      destination: '',
      plate: '',
      trailer: '',
      notes: '',
      ...truck,
      id: createId(),
      siteId: site.id,
      dockId: dock ? dockByLabel.get(dock)?.id || null : null,
      shipmentId: null,
      createdAt: now,
      updatedAt: now,
    }));
    store.trucks.push(...truckDocs);
    counts.trucks += truckDocs.length;
    const truckByCode = new Map(truckDocs.map((truck) => [truck.code, truck]));

    const shipmentDocs = config.shipments.map(({ truck, ...shipment }) => ({
      ...buildShipmentDoc(shipment, now),
      id: createId(),
      siteId: site.id,
      truckId: truck ? truckByCode.get(truck)?.id || null : null,
      createdAt: now,
      updatedAt: now,
    }));
    store.shipments.push(...shipmentDocs);
    counts.shipments += shipmentDocs.length;
    const shipmentByCode = new Map(shipmentDocs.map((shipment) => [shipment.code, shipment]));

    for (const def of config.trucks) {
      if (!def.shipment) continue;
      const truck = truckByCode.get(def.code);
      const shipment = shipmentByCode.get(def.shipment);
      if (truck && shipment) {
        truck.shipmentId = shipment.id;
      }
    }

    for (const dock of docks) {
      const truck = truckDocs.find((item) => item.dockId === dock.id);
      if (truck) {
        dock.truckId = truck.id;
        dock.shipmentId = truck.shipmentId || null;
      }
    }

    const forklifts = config.forklifts.map(({ truck, dock, ...forklift }) => ({
      operator: 'Unassigned',
      status: 'idle',
      battery: 100,
      speed: 0,
      movesToday: 0,
      position: { x: 0, z: 0 },
      ...forklift,
      id: createId(),
      siteId: site.id,
      assignedTruckId: truck ? truckByCode.get(truck)?.id || null : null,
      dockId: dock ? dockByLabel.get(dock)?.id || null : null,
      createdAt: now,
      updatedAt: now,
    }));
    store.forklifts.push(...forklifts);
    counts.forklifts += forklifts.length;

    const activities = config.activities.map((activity) => {
      const createdAt = new Date(now.getTime() - activity.minutesAgo * MINUTE);
      return {
        id: createId(),
        siteId: site.id,
        type: activity.type || 'system',
        title: activity.title,
        message: activity.message || '',
        entityType: activity.entityType || null,
        entityId: activity.entityCode
          ? truckByCode.get(activity.entityCode)?.id ||
            shipmentByCode.get(activity.entityCode)?.id ||
            dockByCode.get(activity.entityCode)?.id ||
            dockByLabel.get(activity.entityCode)?.id ||
            null
          : null,
        createdAt,
        updatedAt: createdAt,
      };
    });
    if (activities.length) {
      store.activities.push(...activities);
      counts.activities += activities.length;
    }

    const notifications = config.notifications.map((notification) => {
      const createdAt = new Date(now.getTime() - notification.minutesAgo * MINUTE);
      return {
        id: createId(),
        siteId: site.id,
        userId: null,
        type: notification.type || 'info',
        title: notification.title,
        message: notification.message || '',
        read: !notification.unread,
        link: notification.link || null,
        createdAt,
        updatedAt: createdAt,
      };
    });
    if (notifications.length) {
      store.notifications.push(...notifications);
      counts.notifications += notifications.length;
    }
  }

  return { skipped: false, ...counts };
}
