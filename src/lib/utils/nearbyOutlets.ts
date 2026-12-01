// Turns the /products/nearby response into one summary per outlet.

export interface OutletSummary {
  id: string;
  name: string;
  vendor: string;
  distanceKm: number | null; // null = delivers nationwide
  productCount: number;
  images: string[];
}

export function toOutletSummaries(data: any): OutletSummary[] {
  const vendors: any[] = Array.isArray(data?.vendors) ? data.vendors : [];

  const outlets = vendors.flatMap((vendor) =>
    (vendor.outlets || [])
      .filter((o: any) => (o.products || []).length > 0)
      .map((o: any): OutletSummary => ({
        id: String(o.outlet_id),
        name: o.outlet_name || 'Outlet',
        vendor: vendor.name || '',
        distanceKm: o.nationwide ? null : o.distance_km ?? null,
        productCount: o.products.length,
        images: o.products
          .map((p: any) => p.image)
          .filter((src: unknown) => typeof src === 'string' && src)
          .slice(0, 3),
      }))
  );

  // Nearest first; nationwide outlets go last
  return outlets.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
}
