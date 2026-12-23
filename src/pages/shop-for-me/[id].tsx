// ============================================================
// FILE: src/pages/shop-for-me/[id].tsx
// Track a "Shop for me" errand: progress, list, what the rider paid, receipt, delivery code.
// ============================================================
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeft, Check, Loader2, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import LogoLoader from '@/components/ui/LogoLoader';
import { useAuth } from '@/lib/context/AuthContext';
import { errandError, errandService, ErrandOrder } from '@/lib/errandService';
import { formatPrice } from '@/lib/utils';
import { changeBack, statusLabel, stepIndex } from '@/lib/utils/errandRules';

const STEP_NAMES = ['Paid', 'Finding rider', 'Shopping', 'On the way', 'Delivered'];
const ACTIVE = ['awaiting_payment', 'searching', 'offered', 'accepted', 'picked_up'];

export default function ErrandTrackingPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<ErrandOrder | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/account/login');
  }, [authLoading, isAuthenticated, router]);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const o = await errandService.get(id);
      if (alive.current) { setOrder(o); setError(''); }
    } catch (e) {
      if (alive.current) setError(errandError(e));
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated && id) load();
  }, [isAuthenticated, id, load]);

  // Live updates while the errand is in progress.
  useEffect(() => {
    if (!order || !ACTIVE.includes(order.status)) return;
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [order, load]);

  const cancel = async () => {
    if (!order || !window.confirm('Cancel this errand? You get your money back to your wallet.')) return;
    setBusy(true);
    try {
      setOrder(await errandService.cancel(order.parcel_id));
      toast.success('Errand canceled');
    } catch (e) {
      toast.error(errandError(e));
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    if (!order) return;
    setBusy(true);
    try {
      setOrder(await errandService.retryPayment(order.parcel_id));
      toast.success('Check your phone and enter your M-Pesa PIN');
    } catch (e) {
      toast.error(errandError(e));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || !isAuthenticated) return <LogoLoader />;

  const e = order?.errand;
  const done = order && ['canceled', 'failed'].includes(order.status);
  const step = order ? stepIndex(order.status) : 0;
  const refund = e && e.item_cost !== null ? changeBack(e.budget, e.item_cost) : null;

  return (
    <>
      <Head><title>{order ? `${order.parcel_number} | Shop for me` : 'Shop for me'} | AquaGas</title></Head>
      <main className="mx-auto max-w-2xl px-4 py-8 pb-24">
        <Link href="/shop-for-me" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800"><ArrowLeft size={16} /> Shop for me</Link>

        {error && !order && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {!order && !error && <p className="flex items-center gap-2 text-sm text-gray-600"><Loader2 className="animate-spin" size={16} /> Loading...</p>}

        {order && (
          <>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800"><ShoppingBag /></span>
              <div>
                <h1 className="text-xl font-extrabold text-gray-900">{order.parcel_number}</h1>
                <p className={`text-sm font-semibold ${done ? 'text-red-700' : 'text-emerald-800'}`}>{statusLabel(order.status, order.payment_method)}</p>
              </div>
            </div>

            {!done && (
              <ol className="mb-5 grid grid-cols-5 gap-1 text-center text-[11px] font-semibold">
                {STEP_NAMES.map((n, i) => (
                  <li key={n} className={i <= step ? 'text-emerald-800' : 'text-gray-400'}>
                    <span className={`mx-auto mb-1 flex h-7 w-7 items-center justify-center rounded-full ${i <= step ? 'bg-emerald-700 text-white' : 'bg-gray-200'}`}>
                      {i < step ? <Check size={14} /> : i + 1}
                    </span>
                    {n}
                  </li>
                ))}
              </ol>
            )}

            {order.status === 'awaiting_payment' && order.payment_method === 'mpesa' && (
              <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                Enter your M-Pesa PIN on your phone to pay. We start looking for a rider once it is paid.
                <button type="button" onClick={retry} disabled={busy} className="ml-2 font-bold underline">Send the prompt again</button>
              </div>
            )}

            {order.delivery_code && order.status !== 'awaiting_payment' && (
              <div className="mb-4 rounded-2xl bg-emerald-700 p-5 text-center text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">Delivery code</p>
                <p className="my-1 text-4xl font-black tracking-[0.3em]">{order.delivery_code}</p>
                <p className="text-xs text-emerald-100">Give this code to the rider when your items arrive.</p>
              </div>
            )}

            {e && (
              <section className="mb-4 rounded-2xl border border-gray-200 bg-white p-5">
                <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-gray-600">Shopping list</h2>
                <ul className="mb-3 space-y-1 text-sm">
                  {e.items.map((i) => <li key={i.name}><b>{i.qty} x</b> {i.name}</li>)}
                </ul>
                <dl className="space-y-1 border-t pt-3 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-600">Shop</dt><dd className="font-semibold">{e.rider_picks_store ? 'Rider picks the nearest' : e.store || '-'}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-600">Delivery fee</dt><dd className="font-semibold">{formatPrice(e.delivery_fee)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-600">Budget held</dt><dd className="font-semibold">{formatPrice(e.budget)}</dd></div>
                  {e.item_cost !== null && <div className="flex justify-between"><dt className="text-gray-600">Items cost</dt><dd className="font-extrabold">{formatPrice(e.item_cost)}</dd></div>}
                  {order.status === 'delivered' && e.refund !== null && e.refund > 0 && (
                    <div className="flex justify-between text-emerald-800"><dt>Refunded to your wallet</dt><dd className="font-extrabold">{formatPrice(e.refund)}</dd></div>
                  )}
                  {order.status === 'picked_up' && refund !== null && refund > 0 && (
                    <div className="flex justify-between text-emerald-800"><dt>Goes back to your wallet after delivery</dt><dd className="font-extrabold">{formatPrice(refund)}</dd></div>
                  )}
                </dl>
                {e.receipt_url && (
                  <a href={e.receipt_url} target="_blank" rel="noreferrer" className="mt-3 block">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">Receipt</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.receipt_url} alt="Receipt from the shop" className="max-h-56 w-full rounded-xl object-cover" />
                  </a>
                )}
              </section>
            )}

            <section className="mb-4 rounded-2xl border border-gray-200 bg-white p-5 text-sm">
              <div className="mb-2"><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Shop</p><p className="font-semibold">{order.pickup.address}</p></div>
              <div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Deliver to</p><p className="font-semibold">{order.dropoff.address}</p></div>
            </section>

            {order.status === 'canceled' && order.cancel_reason && <p className="mb-4 text-sm text-gray-600">Reason: {order.cancel_reason}</p>}
            {order.can_cancel && (
              <button type="button" onClick={cancel} disabled={busy} className="w-full rounded-xl border border-red-300 py-3 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Cancel errand</button>
            )}
          </>
        )}
      </main>
    </>
  );
}
