export type Role = 'admin' | 'manager' | 'operator';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  avatarColor: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  user: User;
  accessToken: string;
}

export interface SiteStats {
  otd30d: number;
  otdDelta: number;
  onTimeDeliveries: number;
  totalDeliveries: number;
  stockTrend: number[];
  truckTrend: number[];
  otdTrend: number[];
  capacityTrend: number[];
}

export type SiteVariant = 'hub' | 'dc' | 'depot' | 'cold' | 'crossdock' | 'robotics';

export interface Site {
  id: string;
  code: string;
  name: string;
  city: string;
  region: string;
  address: string;
  accent: string;
  capacityPallets: number;
  usedPallets: number;
  capacityPercent: number;
  dockCount: number;
  docksOccupied?: number;
  forkliftCount: number;
  status: 'active' | 'maintenance' | 'paused';
  timezone: string;
  scene: { variant: SiteVariant; rotation: number };
  stats: SiteStats;
  stockUnits?: number;
  trucksOnSite?: number;
  inboundTrucks?: number;
  activeShipments?: number;
  lowStockCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type DockStatus = 'available' | 'reserved' | 'loading' | 'unloading' | 'maintenance';

export interface Dock {
  id: string;
  code: string;
  label: string;
  status: DockStatus;
  truck: {
    id: string;
    code: string;
    carrier: string;
    status: TruckStatus;
    type: 'inbound' | 'outbound';
    progress: number;
  } | null;
  shipment: { id: string; code: string } | null;
}

export type ForkliftStatus = 'idle' | 'loading' | 'unloading' | 'moving' | 'charging' | 'maintenance';

export interface Forklift {
  id: string;
  code: string;
  name: string;
  operator: string;
  status: ForkliftStatus;
  battery: number;
  speed: number;
  movesToday: number;
  position: { x: number; z: number };
  dock: { id: string; code: string; label: string } | null;
  assignedTruck: { id: string; code: string; carrier: string; status: TruckStatus } | null;
}

export type TruckStatus =
  | 'scheduled'
  | 'en_route'
  | 'on_site'
  | 'docking'
  | 'loading'
  | 'unloading'
  | 'departed'
  | 'delayed';

export interface Truck {
  id: string;
  code: string;
  carrier: string;
  carrierColor: string;
  type: 'inbound' | 'outbound';
  status: TruckStatus;
  progress: number;
  etaMinutes: number;
  driver: string;
  origin: string;
  destination: string;
  plate: string;
  trailer: string;
  notes: string;
  dock: { id: string; code: string; label: string } | null;
  shipment: { id: string; code: string } | null;
}

export type ShipmentStatus =
  | 'confirmed'
  | 'picked'
  | 'loading'
  | 'in_transit'
  | 'delivered'
  | 'delayed';

export type StageStatus = 'done' | 'active' | 'upcoming' | 'late';

export interface ShipmentStage {
  key: string;
  label: string;
  status: StageStatus;
  at?: string | null;
  eta?: string | null;
}

export interface ShipmentLine {
  sku: string;
  name: string;
  qty: number;
}

export interface Shipment {
  id: string;
  code: string;
  customer: string;
  origin: string;
  destination: string;
  carrier: string;
  status: ShipmentStatus;
  progress: number;
  priority: 'standard' | 'high' | 'critical';
  value: number;
  eta: string | null;
  deliveredAt: string | null;
  onTime: boolean | null;
  stages: ShipmentStage[];
  lines: ShipmentLine[];
  truck: { id: string; code: string; carrier: string } | null;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  pallets: number;
  unitsPerPallet: number;
  location: string;
  reorderPoint: number;
  lowStock: boolean;
  fillPercent: number;
  lastCountedAt: string;
}

export interface Category {
  name: string;
  pallets: number;
  percent: number;
  color: string;
}

export interface ActivityItem {
  id: string;
  type: 'truck' | 'forklift' | 'shipment' | 'dock' | 'inventory' | 'system';
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
}

export interface OverviewSummary {
  stockPallets: number;
  stockUnits: number;
  trucksOnSite: number;
  inboundTrucks: number;
  onTimeDelivery: number;
  otdDelta: number;
  capacityPercent: number;
  capacityPallets: number;
  docksAvailable: number;
  docksInUse?: number;
  docksTotal: number;
  forkliftsActive: number;
  forkliftsTotal: number;
  activeShipments: number;
  lowStockCount: number;
  totalTrucks: number;
  outboundToday?: number;
  putawaysToday?: number;
}

export interface Overview {
  site: Site;
  summary: OverviewSummary;
  trends: {
    stock: number[];
    trucks: number[];
    otd: number[];
    capacity: number[];
  };
  docks: Dock[];
  forklifts: Forklift[];
  trucks: Truck[];
  shipments: Shipment[];
  inventory: InventoryItem[];
  categories: Category[];
  activity: ActivityItem[];
  meta: { generatedAt: string };
}

export type SelectionKind =
  | 'warehouse'
  | 'dock'
  | 'truck'
  | 'forklift'
  | 'shipment'
  | 'inventory'
  | 'charger';

export interface Selection {
  kind: SelectionKind;
  id: string;
}

export interface SearchResult {
  kind: SelectionKind | 'site';
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  siteId: string;
  siteCode: string;
}

export interface AppNotification {
  id: string;
  siteId: string | null;
  type: 'info' | 'success' | 'warning' | 'critical';
  title: string;
  message: string;
  read: boolean;
  link: string | null;
  createdAt: string;
}

export interface InventoryResponse {
  items: InventoryItem[];
  summary: { pallets: number; units: number; lowStock: number; skus: number };
}

export interface ShipmentsResponse {
  shipments: Shipment[];
  counts: Partial<Record<ShipmentStatus, number>>;
  total: number;
}
