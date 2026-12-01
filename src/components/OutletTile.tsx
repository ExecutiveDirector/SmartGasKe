import Link from 'next/link';
import { ChevronRight, MapPin, Store } from 'lucide-react';
import { OutletSummary } from '@/lib/utils/nearbyOutlets';

export default function OutletTile({ outlet }: { outlet: OutletSummary }) {
  const { distanceKm, productCount } = outlet;
  const distance =
    distanceKm === null
      ? 'Delivers nationwide'
      : distanceKm < 1
        ? `${Math.round(distanceKm * 1000)} m away`
        : `${distanceKm.toFixed(1)} km away`;

  return (
    <Link
      href={`/shop/${outlet.id}`}
      className="flex w-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 no-underline hover:border-emerald-300"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50">
          <Store size={18} className="text-emerald-700" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-slate-900">{outlet.name}</span>
          <span className="block truncate text-xs text-slate-500">{outlet.vendor}</span>
        </span>
      </div>

      <p className="mt-3 flex items-center gap-1 text-xs text-slate-600">
        <MapPin size={12} /> {distance}
      </p>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {outlet.images.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            loading="lazy"
            className="aspect-square w-full rounded-lg bg-slate-50 object-contain p-1"
            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        ))}
      </div>

      <span className="mt-auto flex items-center justify-between pt-3 text-xs font-semibold text-emerald-700">
        {productCount} {productCount === 1 ? 'product' : 'products'}
        <ChevronRight size={14} />
      </span>
    </Link>
  );
}
