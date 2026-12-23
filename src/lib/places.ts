// Place search for the website (free, no key): Photon first, Nominatim as a fallback.
// Biased to Kenya. Used by the "Shop for me" pages for the shop and the delivery place.

export interface Place {
  lat: number;
  lng: number;
  address: string;
  name: string;
}

const KENYA_BBOX = '33.9,-4.8,41.9,5.0'; // minLon,minLat,maxLon,maxLat

const join = (parts: Array<string | undefined | null>) =>
  parts.map((p) => (p || '').trim()).filter((p, i, a) => p && a.indexOf(p) === i).join(', ');

async function photon(q: string, near?: { lat: number; lng: number }, signal?: AbortSignal): Promise<Place[]> {
  const bias = near ? `&lat=${near.lat}&lon=${near.lng}` : '';
  const res = await fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en&bbox=${KENYA_BBOX}${bias}`,
    { signal },
  );
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const body = await res.json();
  return ((body.features as any[]) || [])
    .filter((f) => f?.geometry?.coordinates?.length === 2)
    .map((f) => {
      const p = f.properties || {};
      const name = p.name || p.street || p.district || p.city || 'Place';
      return {
        lat: f.geometry.coordinates[1] as number,
        lng: f.geometry.coordinates[0] as number,
        name,
        address: join([p.name, p.street, p.district || p.suburb, p.city || p.county, p.state]),
      };
    });
}

async function nominatim(q: string, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=ke&q=${encodeURIComponent(q)}`,
    { signal, headers: { Accept: 'application/json' } },
  );
  if (!res.ok) throw new Error(`nominatim ${res.status}`);
  return ((await res.json()) as any[]).map((r) => ({
    lat: Number(r.lat),
    lng: Number(r.lon),
    name: String(r.display_name || '').split(',')[0],
    address: String(r.display_name || ''),
  }));
}

export async function searchPlaces(q: string, near?: { lat: number; lng: number }, signal?: AbortSignal): Promise<Place[]> {
  const query = q.trim();
  if (query.length < 3) return [];
  try {
    const r = await photon(query, near, signal);
    if (r.length) return r;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw e;
  }
  return nominatim(query, signal);
}

export async function reversePlace(lat: number, lng: number): Promise<Place> {
  try {
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`);
    if (res.ok) {
      const f = (await res.json())?.features?.[0];
      if (f) {
        const p = f.properties || {};
        const address = join([p.name, p.street, p.district || p.suburb, p.city || p.county]);
        if (address) return { lat, lng, name: p.name || address.split(',')[0], address };
      }
    }
  } catch { /* fall through to the plain coordinates */ }
  const fallback = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  return { lat, lng, name: 'My location', address: fallback };
}

/** Browser location, resolved to a readable address. */
export function currentPlace(): Promise<Place> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location is not available in this browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => reversePlace(pos.coords.latitude, pos.coords.longitude).then(resolve, reject),
      () => reject(new Error('We could not get your location. Allow location access or search for the place.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}
