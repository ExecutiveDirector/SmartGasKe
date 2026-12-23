// Map of shops near the delivery place with a horizontally scrolling strip of cards underneath,
// nearest first, each with the estimated price of the customer's list when the shop has prices online.
import React, { useEffect, useRef } from 'react';
import Head from 'next/head';
import { Check, Loader2, MapPin } from 'lucide-react';
import type { NearbyShop } from '@/lib/errandService';
import type { Place } from '@/lib/places';
import { formatPrice } from '@/lib/utils';

interface Props {
  shops: NearbyShop[];
  loading: boolean;
  dropoff: Place;
  selectedId: string | null;
  onSelect: (s: NearbyShop) => void;
}

export default function NearbyShops({ shops, loading, dropoff, selectedId, onSelect }: Props) {
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const leaflet = useRef<any>(null);
  const cards = useRef<Record<string, HTMLElement | null>>({});

  // Build the map once.
  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (dead || !mapEl.current || map.current) return;
      leaflet.current = L;
      map.current = L.map(mapEl.current, { zoomControl: true, attributionControl: true }).setView([dropoff.lat, dropoff.lng], 14);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map.current);
      layer.current = L.layerGroup().addTo(map.current);
      draw();
    })();
    return () => { dead = true; if (map.current) { map.current.remove(); map.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pin = (cls: string, label: string) =>
    leaflet.current.divIcon({
      className: '',
      html: `<div style="background:${cls};color:#fff;border:2px solid #fff;border-radius:999px;min-width:26px;height:26px;padding:0 6px;display:flex;align-items:center;justify-content:center;font:700 11px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.4)">${label}</div>`,
      iconSize: [26, 26], iconAnchor: [13, 13],
    });

  function draw() {
    if (!map.current || !layer.current || !leaflet.current) return;
    const L = leaflet.current;
    layer.current.clearLayers();
    L.marker([dropoff.lat, dropoff.lng], { icon: pin('#111827', 'You') }).addTo(layer.current);
    const pts: [number, number][] = [[dropoff.lat, dropoff.lng]];
    shops.forEach((s, i) => {
      const m = L.marker([s.lat, s.lng], { icon: pin(s.id === selectedId ? '#047857' : s.priced ? '#059669' : '#6b7280', String(i + 1)) }).addTo(layer.current);
      m.on('click', () => {
        onSelect(s);
        cards.current[s.id]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
      pts.push([s.lat, s.lng]);
    });
    if (pts.length > 1) map.current.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
  }

  useEffect(draw, [shops, selectedId, dropoff.lat, dropoff.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <Head><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" /></Head>
      <div ref={mapEl} className="h-56 w-full overflow-hidden rounded-t-2xl bg-gray-100 sm:h-72" />
      <div className="-mt-1 overflow-x-auto rounded-b-2xl border border-t-0 border-gray-200 bg-white p-3">
        {loading && <p className="flex items-center gap-2 px-1 py-4 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Finding shops near you...</p>}
        {!loading && !shops.length && <p className="px-1 py-4 text-sm text-gray-600">No shops found near this place. Search for one below, or let the rider pick.</p>}
        <ul className="flex snap-x snap-mandatory gap-3">
          {shops.map((s, i) => {
            const on = s.id === selectedId;
            return (
              <li key={s.id} ref={(el) => { cards.current[s.id] = el; }} className={`w-64 shrink-0 snap-start rounded-xl border p-3 ${on ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'}`}>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-700 px-1.5 text-xs font-bold text-white">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-gray-900">{s.name}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-gray-600"><MapPin size={12} /> {s.distance_km.toFixed(1)} km · {s.address || 'Nearby'}</p>
                  </div>
                </div>
                {s.priced ? (
                  <div className="mt-2 text-sm">
                    <p className="font-extrabold text-emerald-800">About {formatPrice(s.estimate_total ?? 0)}</p>
                    <ul className="mt-1 max-h-16 space-y-0.5 overflow-y-auto text-xs text-gray-700">
                      {s.matched.map((m) => <li key={m.item} className="flex justify-between gap-2"><span className="truncate">{m.qty} x {m.item}</span><span>{formatPrice(m.line_total)}</span></li>)}
                    </ul>
                    {s.missing.length > 0 && <p className="mt-1 text-xs text-amber-700">Not listed: {s.missing.join(', ')}</p>}
                    {s.source === 'fuel' && <p className="mt-1 text-xs text-gray-500">Refill price ({s.price_source}). Give the rider your empty cylinder.</p>}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">No prices online. The rider pays the shelf price and sends you the receipt.</p>
                )}
                <button type="button" onClick={() => onSelect(s)} className={`mt-3 flex w-full items-center justify-center gap-1 rounded-lg py-2 text-sm font-bold ${on ? 'bg-emerald-700 text-white' : 'border border-emerald-700 text-emerald-800 hover:bg-emerald-50'}`}>
                  {on ? <><Check size={14} /> Chosen</> : 'Buy from here'}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
