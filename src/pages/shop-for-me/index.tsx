// ============================================================
// FILE: src/pages/shop-for-me/index.tsx
// "Shop for me": list what you need, set a budget, a rider buys it and brings it over.
// Pay the delivery fee + budget up front; unspent budget returns to your wallet.
// ============================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ChevronRight, Loader2, MapPin, Minus, Plus, ShoppingBag, Store, Trash2, Wallet, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import LogoLoader from '@/components/ui/LogoLoader';
import dynamic from 'next/dynamic';
import PlaceInput from '@/components/PlaceInput';
const NearbyShops = dynamic(() => import('@/components/NearbyShops'), { ssr: false });
import { useAuth } from '@/lib/context/AuthContext';
import { walletService } from '@/lib/api';
import { errandError, errandService, fetchNearbyShops, ErrandConfig, ErrandItem, ErrandOrder, ErrandQuote, NearbyShop } from '@/lib/errandService';
import type { Place } from '@/lib/places';
import { formatPrice } from '@/lib/utils';
import { addItem, statusLabel, validateErrandForm } from '@/lib/utils/errandRules';

const SUGGESTIONS = ['Bread', 'Milk', 'Eggs', 'Sugar', 'Cooking oil', 'Maize flour', 'Tissue'];
const BUDGET_CHIPS = [500, 1000, 2000, 3000];

const FALLBACK: ErrandConfig = {
  service_fee: 50,
  min_budget: 50,
  max_budget: 20000,
  max_items: 30,
  payment_methods: { wallet: true, mpesa: true },
  how_it_works:
    'You pay the delivery fee and your shopping budget up front. The rider buys your items, sends you the receipt, and any money left from the budget goes back to your wallet.',
  prohibited: 'No alcohol, tobacco, prescription medicine, weapons or anything illegal.',
};

export default function ShopForMePage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [config, setConfig] = useState<ErrandConfig>(FALLBACK);
  const [items, setItems] = useState<ErrandItem[]>([]);
  const [itemText, setItemText] = useState('');
  const [riderPicksStore, setRiderPicksStore] = useState(true);
  const [store, setStore] = useState<Place | null>(null);
  const [dropoff, setDropoff] = useState<Place | null>(null);
  const [note, setNote] = useState('');
  const [budget, setBudget] = useState('');
  const [size, setSize] = useState<'small' | 'medium'>('small');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [payment, setPayment] = useState<'mpesa' | 'wallet'>('mpesa');
  const [wallet, setWallet] = useState<number | null>(null);

  const [quote, setQuote] = useState<ErrandQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mine, setMine] = useState<ErrandOrder[]>([]);
  const [shopList, setShopList] = useState<NearbyShop[]>([]);
  const [shopsLoading, setShopsLoading] = useState(false);
  const [shopId, setShopId] = useState<string | null>(null);
  const [budgetHint, setBudgetHint] = useState('');
  const shopSeq = useRef(0);
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/account/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    errandService.getConfig().then(setConfig).catch(() => setConfig(FALLBACK));
    walletService.getBalance().then((r) => setWallet(r?.data?.balance ?? 0)).catch(() => setWallet(null));
    errandService.list().then(setMine).catch(() => setMine([]));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!user) return;
    setName((v) => v || (user as any).name || '');
    setPhone((v) => v || (user as any).phone || '');
    setMpesaPhone((v) => v || (user as any).phone || '');
  }, [user]);

  useEffect(() => {
    if (!config.payment_methods.mpesa && payment === 'mpesa') setPayment('wallet');
  }, [config, payment]);

  // Shops near the delivery place, re-priced when the list changes.
  useEffect(() => {
    if (riderPicksStore || !dropoff || !items.length) { setShopList([]); return; }
    const mine = ++shopSeq.current;
    setShopsLoading(true);
    const t = setTimeout(async () => {
      try {
        const rows = await fetchNearbyShops(dropoff, items);
        if (mine === shopSeq.current) setShopList(rows);
      } catch {
        if (mine === shopSeq.current) setShopList([]);
      } finally {
        if (mine === shopSeq.current) setShopsLoading(false);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [riderPicksStore, dropoff, items]);

  const chooseShop = (sh: NearbyShop) => {
    setShopId(sh.id);
    setStore({ lat: sh.lat, lng: sh.lng, address: sh.address || sh.name, name: sh.name });
    if (sh.suggested_budget) {
      setBudget(String(Math.min(config.max_budget, Math.max(config.min_budget, sh.suggested_budget))));
      setBudgetHint(`Estimated ${formatPrice(sh.estimate_total ?? 0)} + 15% for price changes. You can edit it.`);
    } else {
      setBudgetHint('');
    }
  };

  const budgetNum = Number(budget);
  const budgetOk = Number.isFinite(budgetNum) && budgetNum >= config.min_budget && budgetNum <= config.max_budget;

  // New price whenever the trip or the money changes (never for list edits).
  const requestQuote = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const ready = dropoff && budgetOk && (riderPicksStore || store);
    setQuote(null);
    setQuoteError('');
    if (!ready) {
      setQuoting(false);
      return;
    }
    setQuoting(true);
    timer.current = setTimeout(async () => {
      const ticket = ++seq.current;
      try {
        const q = await errandService.quote({ store: riderPicksStore ? null : store, dropoff: dropoff!, items, budget: budgetNum, size });
        if (ticket === seq.current) setQuote(q);
      } catch (e) {
        if (ticket === seq.current) setQuoteError(errandError(e));
      } finally {
        if (ticket === seq.current) setQuoting(false);
      }
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropoff, store, riderPicksStore, budgetNum, budgetOk, size]);

  useEffect(() => {
    requestQuote();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [requestQuote]);

  const add = (text: string) => {
    const r = addItem(items, text, 1, config.max_items);
    if (!r.ok) {
      toast.error(r.error || 'Could not add that');
      return;
    }
    setItems(r.items);
    setItemText('');
  };

  const bump = (i: number, d: number) =>
    setItems((l) => l.map((x, k) => (k === i ? { ...x, qty: Math.min(99, Math.max(1, x.qty + d)) } : x)));

  const walletShort = payment === 'wallet' && wallet !== null && quote !== null && wallet + 0.001 < quote.total;

  const book = async () => {
    const problem = validateErrandForm({ items, budget: budgetNum, dropoff, store, riderPicksStore, name, phone, paymentMethod: payment, mpesaPhone }, config);
    if (problem) return toast.error(problem);
    if (!quote) return toast.error('Wait for your price to load');
    if (new Date(quote.expires_at).getTime() < Date.now()) {
      requestQuote();
      return toast('Updating your price...');
    }
    if (walletShort) return toast.error('Your wallet balance is not enough. Top it up or pay with M-Pesa.');
    setSubmitting(true);
    try {
      const order = await errandService.create({
        quote, store: riderPicksStore ? null : store, dropoff: dropoff!, dropoffNote: note.trim() || undefined,
        items, size, name: name.trim(), phone: phone.trim(), paymentMethod: payment, mpesaPhone: mpesaPhone.trim(),
      });
      toast.success(payment === 'mpesa' ? 'Check your phone and enter your M-Pesa PIN' : 'Requested. Finding a rider...');
      router.push(`/shop-for-me/${order.parcel_id}`);
    } catch (e: any) {
      toast.error(errandError(e));
      if (e?.code === 'QUOTE_EXPIRED' || e?.code === 'QUOTE_MISMATCH') requestQuote();
      setSubmitting(false);
    }
  };

  if (authLoading || !isAuthenticated) return <LogoLoader />;

  const label = 'mb-1 block text-sm font-semibold text-gray-700';
  const input = 'w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';
  const card = 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm';

  return (
    <>
      <Head>
        <title>Shop for me | AquaGas</title>
        <meta name="description" content="Tell AquaGas what you need. A rider buys it from a shop near you and brings it to your door." />
      </Head>
      <main className="mx-auto max-w-2xl px-4 py-8 pb-28">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><ShoppingBag /></span>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Shop for me</h1>
            <p className="text-sm text-gray-600">A rider buys it and brings it to you.</p>
          </div>
        </div>
        <p className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{config.how_it_works}</p>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 text-lg font-bold">What should we buy?</h2>
          <ul className="mb-3 space-y-2">
            {items.map((it, i) => (
              <li key={it.name} className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
                <span className="flex-1 text-sm font-semibold text-gray-900">{it.name}</span>
                <button type="button" aria-label="Less" onClick={() => bump(i, -1)} className="rounded-full p-1 hover:bg-gray-200"><Minus size={16} /></button>
                <span className="w-6 text-center text-sm font-bold">{it.qty}</span>
                <button type="button" aria-label="More" onClick={() => bump(i, 1)} className="rounded-full p-1 hover:bg-gray-200"><Plus size={16} /></button>
                <button type="button" aria-label={`Remove ${it.name}`} onClick={() => setItems((l) => l.filter((_, k) => k !== i))} className="rounded-full p-1 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              value={itemText}
              maxLength={80}
              onChange={(e) => setItemText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(itemText); } }}
              placeholder="e.g. 2 x Brookside milk 500ml"
              className={input}
            />
            <button type="button" onClick={() => add(itemText)} className="rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800">Add</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50">{s}</button>
            ))}
          </div>
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><MapPin size={18} /> Deliver to</h2>
          <PlaceInput label="Delivery place" placeholder="Search your estate, street or landmark" value={dropoff} onChange={setDropoff} allowCurrent icon={<MapPin size={18} />} />
          <label className={`${label} mt-3`} htmlFor="note">Delivery note (optional)</label>
          <input id="note" value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} className={input} placeholder="Gate, floor, landmark" />
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
            <button type="button" onClick={() => setSize('small')} className={`rounded-lg py-2 ${size === 'small' ? 'bg-white text-emerald-800 shadow' : 'text-gray-600'}`}>Small bag</button>
            <button type="button" onClick={() => setSize('medium')} className={`rounded-lg py-2 ${size === 'medium' ? 'bg-white text-emerald-800 shadow' : 'text-gray-600'}`}>Big bag</button>
          </div>
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Store size={18} /> Where from?</h2>
          <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 text-sm font-semibold">
            <button type="button" onClick={() => setRiderPicksStore(true)} className={`rounded-lg py-2 ${riderPicksStore ? 'bg-white text-emerald-800 shadow' : 'text-gray-600'}`}>Rider picks a shop</button>
            <button type="button" onClick={() => setRiderPicksStore(false)} className={`rounded-lg py-2 ${!riderPicksStore ? 'bg-white text-emerald-800 shadow' : 'text-gray-600'}`}>I choose the shop</button>
          </div>
          {riderPicksStore ? (
            <p className="text-sm text-gray-600">The rider buys from the nearest shop that has your items and tells you which one.</p>
          ) : (
            <>
              {dropoff && items.length > 0 ? (
                <div className="mb-3"><NearbyShops shops={shopList} loading={shopsLoading} dropoff={dropoff} selectedId={shopId} onSelect={chooseShop} /></div>
              ) : (
                <p className="mb-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">Add your items and a delivery place to see shops near you with estimated prices.</p>
              )}
              <PlaceInput label="Or search another shop" placeholder="Search a shop, e.g. Naivas Westlands" value={store} onChange={(p) => { setShopId(null); setBudgetHint(''); setStore(p); }} near={dropoff} icon={<Store size={18} />} />
            </>
          )}
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 text-lg font-bold">Your budget for the items</h2>
          <label className={label} htmlFor="budget">Most you will spend (KES)</label>
          <input id="budget" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, '').slice(0, 6))} className={input} placeholder="e.g. 1500" />
          <div className="mt-2 flex flex-wrap gap-2">
            {BUDGET_CHIPS.map((b) => (
              <button key={b} type="button" onClick={() => setBudget(String(b))} className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50">{b}</button>
            ))}
          </div>
          {budgetHint && <p className="mt-2 text-xs text-emerald-800">{budgetHint}</p>}
          {budget && !budgetOk && <p className="mt-2 text-xs text-red-600">Enter between KES {config.min_budget} and KES {config.max_budget}.</p>}
          <p className="mt-2 text-xs text-gray-500">The rider never spends more than this. Whatever is left goes back to your wallet.</p>
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 text-lg font-bold">Your contact</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="n">Name</label><input id="n" value={name} onChange={(e) => setName(e.target.value)} className={input} /></div>
            <div><label className={label} htmlFor="p">Phone</label><input id="p" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={input} placeholder="0712 345 678" /></div>
          </div>
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 text-lg font-bold">Price</h2>
          {!dropoff || !budgetOk || (!riderPicksStore && !store) ? (
            <p className="text-sm text-gray-500">Add a budget and a delivery place to see your price.</p>
          ) : quoting ? (
            <p className="flex items-center gap-2 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Calculating your price...</p>
          ) : quoteError ? (
            <p className="text-sm text-red-600">{quoteError} <button type="button" className="font-bold underline" onClick={requestQuote}>Retry</button></p>
          ) : quote ? (
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-gray-600">Delivery fee{quote.rider_picks_store ? '' : ` (${quote.distance_km.toFixed(1)} km)`}</dt><dd className="font-semibold">{formatPrice(quote.delivery_fee)}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-600">Shopping budget (unused part is refunded)</dt><dd className="font-semibold">{formatPrice(quote.budget)}</dd></div>
              <div className="flex justify-between border-t pt-2 text-base"><dt className="font-bold">You pay now</dt><dd className="font-extrabold">{formatPrice(quote.total)}</dd></div>
            </dl>
          ) : null}
        </section>

        <section className={`${card} mb-4`}>
          <h2 className="mb-3 text-lg font-bold">Payment (up front)</h2>
          <div className="space-y-2">
            {config.payment_methods.mpesa && (
              <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${payment === 'mpesa' ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'}`}>
                <input type="radio" name="pay" checked={payment === 'mpesa'} onChange={() => setPayment('mpesa')} />
                <Smartphone size={18} className="text-emerald-700" />
                <span className="text-sm"><b>M-Pesa</b><br /><span className="text-gray-500">We send a prompt to your phone</span></span>
              </label>
            )}
            {payment === 'mpesa' && (
              <div><label className={label} htmlFor="mp">M-Pesa number</label><input id="mp" inputMode="tel" value={mpesaPhone} onChange={(e) => setMpesaPhone(e.target.value)} className={input} /></div>
            )}
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${payment === 'wallet' ? 'border-emerald-600 bg-emerald-50' : 'border-gray-200'}`}>
              <input type="radio" name="pay" checked={payment === 'wallet'} onChange={() => setPayment('wallet')} />
              <Wallet size={18} className="text-emerald-700" />
              <span className="text-sm"><b>AquaGas wallet</b><br />
                <span className={walletShort ? 'text-red-600' : 'text-gray-500'}>
                  {wallet === null ? 'Pay from your balance' : walletShort ? `Balance ${formatPrice(wallet)}: not enough` : `Balance ${formatPrice(wallet)}`}
                </span>
              </span>
              {walletShort && <Link href="/account/wallet" className="ml-auto text-xs font-bold text-emerald-700 underline">Top up</Link>}
            </label>
          </div>
          <p className="mt-3 text-xs text-gray-500">{config.prohibited}</p>
        </section>

        <button
          type="button"
          onClick={book}
          disabled={submitting || quoting || !quote}
          className="w-full rounded-2xl bg-emerald-700 py-4 text-base font-extrabold text-white shadow hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {submitting ? 'Requesting...' : quote ? (payment === 'mpesa' ? `Pay ${formatPrice(quote.total)} & request rider` : `Request rider · ${formatPrice(quote.total)}`) : 'Add items, budget & delivery place'}
        </button>

        {mine.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 text-lg font-bold">My errands</h2>
            <ul className="space-y-2">
              {mine.slice(0, 10).map((o) => (
                <li key={o.parcel_id}>
                  <Link href={`/shop-for-me/${o.parcel_id}`} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:bg-gray-50">
                    <ShoppingBag size={18} className="text-emerald-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-gray-900">{o.parcel_number}</span>
                      <span className="block truncate text-xs text-gray-500">{o.parcel.description}</span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-800">{statusLabel(o.status, o.payment_method)}</span>
                    <ChevronRight size={16} className="text-gray-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
