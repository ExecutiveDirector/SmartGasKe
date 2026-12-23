// "Shop for me" API (same backend as the mobile apps). Errands are parcels with job_kind = 'errand',
// so reading, canceling and retrying payment use /parcels/:id.
import api from './api';
import type { Place } from './places';

export interface ErrandConfig {
  service_fee: number;
  min_budget: number;
  max_budget: number;
  max_items: number;
  payment_methods: { wallet: boolean; mpesa: boolean };
  how_it_works: string;
  prohibited: string;
}

export interface ErrandItem {
  name: string;
  qty: number;
  note?: string | null;
}

export interface ErrandQuote {
  quote_id: string;
  expires_at: string;
  distance_km: number;
  rider_picks_store: boolean;
  delivery_fee: number;
  service_fee: number;
  budget: number;
  total: number;
}

export interface ErrandOrder {
  parcel_id: string;
  parcel_number: string;
  status: string;
  payment_method: string;
  payment_status: string;
  job_kind: 'errand' | 'parcel';
  pickup: { address: string };
  dropoff: { address: string; receiver_name: string };
  parcel: { description: string };
  fare: { total: number };
  errand?: {
    store: string | null;
    rider_picks_store: boolean;
    items: ErrandItem[];
    budget: number;
    delivery_fee: number;
    service_fee: number;
    item_cost: number | null;
    refund: number | null;
    receipt_url: string | null;
  };
  delivery_code: string | null;
  can_cancel: boolean;
  cancel_reason: string | null;
  timeline: Record<string, string | null>;
}

const point = (p: Place, withName = false) => ({
  lat: p.lat,
  lng: p.lng,
  address: p.address,
  ...(withName ? { name: p.name } : {}),
});

export const errandService = {
  async getConfig(): Promise<ErrandConfig> {
    const res = await api.get('/errands/config');
    return res.data.data;
  },

  async quote(a: { store: Place | null; dropoff: Place; items: ErrandItem[]; budget: number; size: string }): Promise<ErrandQuote> {
    const res = await api.post('/errands/quote', {
      ...(a.store ? { store: point(a.store) } : {}),
      dropoff: point(a.dropoff),
      // The price does not depend on the list; the server only needs a valid one.
      items: a.items.length ? a.items : [{ name: 'Items', qty: 1 }],
      budget: Math.round(a.budget),
      size: a.size,
    });
    return res.data.data;
  },

  async create(a: {
    quote: ErrandQuote;
    store: Place | null;
    dropoff: Place;
    dropoffNote?: string;
    items: ErrandItem[];
    size: string;
    name: string;
    phone: string;
    paymentMethod: 'wallet' | 'mpesa';
    mpesaPhone?: string;
  }): Promise<ErrandOrder> {
    const res = await api.post('/errands', {
      quote_id: a.quote.quote_id,
      ...(a.store ? { store: point(a.store, true) } : {}),
      dropoff: { ...point(a.dropoff), ...(a.dropoffNote ? { instructions: a.dropoffNote } : {}) },
      items: a.items,
      budget: Math.round(a.quote.budget),
      size: a.size,
      customer: { name: a.name, phone: a.phone },
      payment_method: a.paymentMethod,
      ...(a.paymentMethod === 'mpesa' ? { mpesa_phone: a.mpesaPhone || a.phone } : {}),
    });
    return res.data.data;
  },

  async list(): Promise<ErrandOrder[]> {
    const res = await api.get('/parcels', { params: { limit: 30 } });
    const rows: ErrandOrder[] = res.data.data || [];
    return rows.filter((p) => p.job_kind === 'errand');
  },

  async get(id: string): Promise<ErrandOrder> {
    const res = await api.get(`/parcels/${encodeURIComponent(id)}`);
    return res.data.data;
  },

  async cancel(id: string, reason?: string): Promise<ErrandOrder> {
    const res = await api.post(`/parcels/${encodeURIComponent(id)}/cancel`, { reason: reason || 'Canceled by customer' });
    return res.data.data;
  },

  async retryPayment(id: string, mpesaPhone?: string): Promise<ErrandOrder> {
    const res = await api.post(`/parcels/${encodeURIComponent(id)}/retry-payment`, mpesaPhone ? { mpesa_phone: mpesaPhone } : {});
    return res.data.data;
  },
};

export const errandError = (e: any): string =>
  e?.error || e?.message || 'Something went wrong. Please try again.';

export interface NearbyShop {
  id: string;
  source: 'aquagas' | 'osm' | 'fuel';
  name: string;
  address: string;
  lat: number;
  lng: number;
  distance_km: number;
  priced: boolean;
  matched: { item: string; qty: number; product: string; unit_price: number; line_total: number }[];
  missing: string[];
  estimate_total: number | null;
  suggested_budget: number | null;
  coverage: number;
  price_source: string | null;
}

export async function fetchNearbyShops(dropoff: Place, items: ErrandItem[]): Promise<NearbyShop[]> {
  const res = await api.post('/errands/shops', { lat: dropoff.lat, lng: dropoff.lng, items });
  return res.data.data.shops || [];
}
