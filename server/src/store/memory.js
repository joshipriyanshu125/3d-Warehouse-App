import crypto from 'node:crypto';

export const store = {
  users: [],
  sites: [],
  docks: [],
  trucks: [],
  forklifts: [],
  inventory: [],
  shipments: [],
  activities: [],
  notifications: [],
};

export function createId() {
  return crypto.randomBytes(12).toString('hex');
}

export function resetStore() {
  for (const list of Object.values(store)) {
    list.length = 0;
  }
}

export function findById(list, id) {
  if (!id) return undefined;
  const target = String(id);
  return list.find((item) => item.id === target);
}

export function indexById(list) {
  return new Map(list.map((item) => [item.id, item]));
}

export function toSafeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    title: user.title,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export function serializeSite(site) {
  const { _id, ...rest } = site;
  const capacityPercent = site.capacityPallets
    ? Math.round((site.usedPallets / site.capacityPallets) * 1000) / 10
    : 0;
  return { ...rest, capacityPercent };
}

export function serializeInventory(item) {
  const { _id, ...rest } = item;
  const lowStock = item.quantity <= item.reorderPoint;
  const fillPercent = !item.reorderPoint
    ? 100
    : Math.min(100, Math.round((item.quantity / (item.reorderPoint * 2)) * 100));
  return { ...rest, lowStock, fillPercent };
}

export function serializeRecord(record) {
  const { _id, passwordHash, refreshTokenHash, ...rest } = record;
  return rest;
}
