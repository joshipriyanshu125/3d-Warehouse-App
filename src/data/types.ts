/**
 * Domain model for the WareTrack demo floor.
 *
 * Every child record carries a `siteId`. Child positions are local to the site
 * origin so the same layout can be reused for every warehouse; add `Site.position`
 * to place a site on the wider map.
 */

export type IsoDateString = string;

export type Vec3 = [x: number, y: number, z: number];

export type SiteStatus = 'active' | 'maintenance' | 'paused';

export type DockStatus = 'available' | 'loading' | 'unloading' | 'maintenance';

export type TruckDirection = 'inbound' | 'outbound';

export type TruckStatus =
  | 'scheduled'
  | 'en_route'
  | 'on_site'
  | 'loading'
  | 'unloading'
  | 'departed'
  | 'delayed';

export type ForkliftStatus =
  | 'idle'
  | 'loading'
  | 'unloading'
  | 'moving'
  | 'charging'
  | 'maintenance';

export type InventoryCategory =
  | 'Electronics'
  | 'Apparel'
  | 'Home Goods'
  | 'Industrial'
  | 'Food & Beverage'
  | 'PPE';

export type ShipmentDirection = 'inbound' | 'outbound';

export type ShipmentStatus =
  | 'scheduled'
  | 'loading'
  | 'unloading'
  | 'in_transit'
  | 'delayed'
  | 'delivered';

export type ShipmentPriority = 'low' | 'standard' | 'high' | 'critical';

export interface Site {
  id: string;
  code: string;
  name: string;
  city: string;
  region: string;
  country: string;
  address: string;
  timezone: string;
  accent: string;
  status: SiteStatus;
  /** World-space origin of the site. */
  position: Vec3;
  rotationY: number;
  /** Building envelope used by the 3D scene. */
  warehouse: {
    width: number;
    depth: number;
    height: number;
  };
  capacityPallets: number;
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface Dock {
  id: string;
  siteId: string;
  /** Short bay code, e.g. B1. */
  code: string;
  name: string;
  status: DockStatus;
  /** Local position of the dock door. */
  position: Vec3;
  rotationY: number;
  /** The truck currently backed into this dock, if any. */
  truckId: string | null;
  /** The shipment being loaded or unloaded at this dock, if any. */
  shipmentId: string | null;
  updatedAt: IsoDateString;
}

export interface Truck {
  id: string;
  siteId: string;
  code: string;
  carrier: string;
  plate: string;
  trailer: string;
  direction: TruckDirection;
  status: TruckStatus;
  /** Loading or unloading progress, 0-100. */
  progress: number;
  /** Arrival ETA; null while parked at a dock. */
  eta: IsoDateString | null;
  driver: string;
  dockId: string | null;
  shipmentId: string | null;
  /** Local position of the truck centre. */
  position: Vec3;
  rotationY: number;
  updatedAt: IsoDateString;
}

export interface Forklift {
  id: string;
  siteId: string;
  code: string;
  name: string;
  operator: string;
  status: ForkliftStatus;
  /** Battery charge, 0-100. */
  battery: number;
  /** Metres per second. */
  speed: number;
  movesToday: number;
  dockId: string | null;
  assignedTruckId: string | null;
  shipmentId: string | null;
  /** Local position of the forklift centre. */
  position: Vec3;
  rotationY: number;
  updatedAt: IsoDateString;
}

export interface InventoryItem {
  id: string;
  siteId: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  pallets: number;
  unitsPerPallet: number;
  reorderPoint: number;
  /** Human-readable pick face, e.g. A-01-2. */
  location: string;
  /** Local position of the pallet slot. */
  position: Vec3;
  lastCountedAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface ShipmentLine {
  inventoryItemId: string;
  quantity: number;
}

export interface Shipment {
  id: string;
  siteId: string;
  code: string;
  direction: ShipmentDirection;
  customer: string;
  carrier: string;
  origin: string;
  destination: string;
  status: ShipmentStatus;
  priority: ShipmentPriority;
  /** Shipment progress, 0-100. */
  progress: number;
  /** Declared USD value. */
  value: number;
  eta: IsoDateString;
  deliveredAt: IsoDateString | null;
  onTime: boolean | null;
  truckId: string | null;
  dockId: string | null;
  lines: ShipmentLine[];
  createdAt: IsoDateString;
  updatedAt: IsoDateString;
}

export interface WarehouseDataset {
  sites: Site[];
  docks: Dock[];
  trucks: Truck[];
  forklifts: Forklift[];
  inventory: InventoryItem[];
  shipments: Shipment[];
}
