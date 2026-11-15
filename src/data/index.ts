import type { InventoryItem, WarehouseDataset } from './types';
import { sites, docks } from './sites';
import { trucks, forklifts } from './fleet';
import { inventory } from './inventory';
import { shipments } from './shipments';

export * from './types';

/** Fixed reference time for all seeded ETAs and update stamps. */
export const SEED_NOW = '2026-11-15T18:40:00.000Z';

export const seedData: WarehouseDataset = {
  sites,
  docks,
  trucks,
  forklifts,
  inventory,
  shipments,
};

export const docksForSite = (data: WarehouseDataset, siteId: string) =>
  data.docks.filter((dock) => dock.siteId === siteId);

export const trucksForSite = (data: WarehouseDataset, siteId: string) =>
  data.trucks.filter((truck) => truck.siteId === siteId);

export const forkliftsForSite = (data: WarehouseDataset, siteId: string) =>
  data.forklifts.filter((forklift) => forklift.siteId === siteId);

export const inventoryForSite = (data: WarehouseDataset, siteId: string) =>
  data.inventory.filter((item) => item.siteId === siteId);

export const shipmentsForSite = (data: WarehouseDataset, siteId: string) =>
  data.shipments.filter((shipment) => shipment.siteId === siteId);

export const isLowStock = (item: InventoryItem) => item.quantity <= item.reorderPoint;
