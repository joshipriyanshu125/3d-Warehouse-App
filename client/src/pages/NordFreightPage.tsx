/**
 * Exact replica of https://sergevei.github.io/nordfreight/.
 *
 * The original page is a self-contained static document (inline CSS + a
 * scroll-driven Three.js scene), so it is served from `public/nordfreight`
 * and embedded full-screen. This keeps its 3D journey, hotspots, map,
 * tracking demo and language switcher working exactly as on the live site,
 * without leaking its global styles into the WareTrack dashboard at /app.
 */
export function NordFreightPage() {
  return (
    <iframe
      src="/nordfreight/index.html"
      title="WareTrack Logistics — Freight Forwarding, Transport & Logistics in Europe"
      className="fixed inset-0 h-[100dvh] w-full border-0 bg-[#F4F4F2]"
    />
  );
}
