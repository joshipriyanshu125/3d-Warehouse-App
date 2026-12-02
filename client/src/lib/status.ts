export interface StatusMeta {
  label: string;
  className: string;
  dotClassName: string;
}

const SLATE = {
  className: 'border-ink-200 bg-ink-50 text-ink-600',
  dotClassName: 'bg-ink-400',
};
const BLUE = {
  className: 'border-brand-200 bg-brand-50 text-brand-700',
  dotClassName: 'bg-brand-500',
};
const SKY = {
  className: 'border-sky-200 bg-sky-50 text-sky-700',
  dotClassName: 'bg-sky-500',
};
const AMBER = {
  className: 'border-amber-200 bg-amber-50 text-amber-700',
  dotClassName: 'bg-amber-500',
};
const EMERALD = {
  className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  dotClassName: 'bg-emerald-500',
};
const ROSE = {
  className: 'border-rose-200 bg-rose-50 text-rose-700',
  dotClassName: 'bg-rose-500',
};
const VIOLET = {
  className: 'border-violet-200 bg-violet-50 text-violet-700',
  dotClassName: 'bg-violet-500',
};

const MAP: Record<string, StatusMeta> = {
  available: { label: 'Available', ...EMERALD },
  reserved: { label: 'Arriving', ...SKY },
  loading: { label: 'Loading', ...AMBER },
  unloading: { label: 'Unloading', ...AMBER },
  maintenance: { label: 'Maintenance', ...ROSE },
  idle: { label: 'Idle', ...SLATE },
  moving: { label: 'Moving', ...BLUE },
  charging: { label: 'Charging', ...VIOLET },
  scheduled: { label: 'Scheduled', ...SLATE },
  en_route: { label: 'En route', ...SKY },
  on_site: { label: 'On site', ...VIOLET },
  docking: { label: 'Docking', ...BLUE },
  departed: { label: 'Departed', ...EMERALD },
  delayed: { label: 'Delayed', ...ROSE },
  confirmed: { label: 'Confirmed', ...SLATE },
  picked: { label: 'Picked', ...BLUE },
  in_transit: { label: 'In transit', ...SKY },
  delivered: { label: 'Delivered', ...EMERALD },
  done: { label: 'Done', ...EMERALD },
  active: { label: 'Active', ...BLUE },
  upcoming: { label: 'Upcoming', ...SLATE },
  late: { label: 'Late', ...ROSE },
  high: { label: 'High', ...AMBER },
  critical: { label: 'Critical', ...ROSE },
  standard: { label: 'Standard', ...SLATE },
  active_site: { label: 'Active', ...EMERALD },
};

export function statusMeta(status?: string | null): StatusMeta {
  if (!status) return { label: 'Unknown', ...SLATE };
  return (
    MAP[status] || {
      label: status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      ...SLATE,
    }
  );
}

export function statusLabel(status?: string | null) {
  return statusMeta(status).label;
}
