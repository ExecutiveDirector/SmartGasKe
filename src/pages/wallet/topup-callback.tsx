import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Check, X, Clock } from 'lucide-react';
import LogoLoader from '@/components/ui/LogoLoader';
import { walletService } from '@/lib/api';

type State = 'loading' | 'success' | 'failed' | 'pending';

// Pesapal sends the customer here after a wallet top-up. The backend settles the top-up
// (idempotently) when we ask for its status, so the balance is credited by the time we show it.
export default function TopupCallbackPage() {
  const router = useRouter();
  const [state, setState] = useState<State>('loading');
  const [tries, setTries] = useState(0);

  const trackingId = typeof router.query.OrderTrackingId === 'string' ? router.query.OrderTrackingId : '';

  useEffect(() => {
    if (!router.isReady) return;
    if (!trackingId) { setState('failed'); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await walletService.checkTopup(trackingId);
        if (cancelled) return;
        const desc = String(res?.payment_status?.payment_status_description || '').toLowerCase();
        if (res?.topup?.settled || desc === 'completed') setState('success');
        else if (desc === 'failed' || desc === 'invalid' || desc === 'reversed') setState('failed');
        else if (tries < 4) setTimeout(() => !cancelled && setTries((t) => t + 1), 3000);
        else setState('pending');
      } catch {
        if (!cancelled) setState('pending');
      }
    })();
    return () => { cancelled = true; };
  }, [router.isReady, trackingId, tries]);

  const view = {
    success: { icon: <Check size={36} className="text-green-600" />, bg: 'bg-green-100', title: 'Top-up successful', text: 'Your wallet has been credited.' },
    failed: { icon: <X size={36} className="text-red-600" />, bg: 'bg-red-100', title: 'Top-up not completed', text: 'The payment was not completed and you have not been charged for this top-up.' },
    pending: { icon: <Clock size={36} className="text-amber-600" />, bg: 'bg-amber-100', title: 'Still confirming', text: 'We have not received confirmation yet. Your balance will update automatically once the payment clears.' },
  } as const;

  return (
    <>
      <Head><title>Wallet top-up — AquaGas</title><meta name="robots" content="noindex" /></Head>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {state === 'loading' ? (
          <LogoLoader size={140} />
        ) : (
          <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
            <div className={`w-20 h-20 rounded-full ${view[state].bg} flex items-center justify-center mx-auto mb-4`}>{view[state].icon}</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{view[state].title}</h1>
            <p className="text-gray-600 mb-6">{view[state].text}</p>
            <Link href="/account/wallet" className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700">Back to wallet</Link>
          </div>
        )}
      </div>
    </>
  );
}
