// ============================================================
// FILE: src/pages/account/wallet.tsx
// Wallet Management Page - Add money, view transactions
// ============================================================

import LogoLoader from '@/components/ui/LogoLoader';
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Wallet,
  ShieldCheck,
  Receipt,
  Plus,
  ArrowLeft,
  CreditCard,
  Phone,
  Loader,
  TrendingUp,
  TrendingDown,
  X,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { walletService } from '@/lib/api';
import { WalletTransaction } from '@/lib/types';
import { formatPrice, formatDateTime } from '@/lib/utils';
import toast from 'react-hot-toast';

export default function WalletPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Add money form
  const [addMoneyForm, setAddMoneyForm] = useState({
    amount: '',
    paymentMethod: 'mpesa' as 'mpesa' | 'card',
    phoneNumber: '',
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/account/login');
    }
  }, [isAuthenticated, authLoading, router]);

  // Fetch wallet data
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchWalletData();
    }
  }, [isAuthenticated, user, currentPage]);

  const fetchWalletData = async () => {
  try {
    setLoading(true);

    // Fetch balance
    const balanceResponse = await walletService.getBalance();
    setBalance(balanceResponse?.data?.balance ?? 0); // Safe fallback to 0

    // Fetch transactions
    const transactionsResponse = await walletService.getTransactions({
      page: currentPage,
      limit: 10,
    });
    setTransactions(transactionsResponse?.data ?? []); // Safe fallback to empty array
    setTotalPages(transactionsResponse?.pagination?.pages ?? 1); // Fallback to 1 page
  } catch (error: any) {
    console.error('Error fetching wallet data:', error);
    toast.error('Failed to load wallet data');
  } finally {
    setLoading(false);
  }
};
  // Handle add money
  const handleAddMoney = async (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(addMoneyForm.amount);

    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (amount < 100) {
      toast.error('Minimum amount is KES 100');
      return;
    }

    setSubmitting(true);
    try {
      const payment = await walletService.addMoney({ amount, payment_method: 'card' });
      window.location.href = payment.redirect_url;
      return;
    } catch (error: any) {
      toast.error(error?.error || error?.message || 'Failed to start top-up');
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate statistics
  const totalCredits = transactions
    .filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalDebits = transactions
    .filter((t) => t.type === 'debit')
    .reduce((sum, t) => sum + t.amount, 0);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LogoLoader size={140} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const quickAmounts = [500, 1000, 2000, 5000];

  // Group transactions by calendar day for easier scanning
  const groups: { label: string; items: WalletTransaction[] }[] = [];
  transactions.forEach((t) => {
    const d = new Date(t.created_at);
    const today = new Date();
    const yesterday = new Date(Date.now() - 86400000);
    const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
    const label = same(d, today)
      ? 'Today'
      : same(d, yesterday)
      ? 'Yesterday'
      : d.toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(t);
    else groups.push({ label, items: [t] });
  });

  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-KE', { hour: 'numeric', minute: '2-digit' });

  return (
    <>
      <Head>
        <title>My Wallet - AquaGas</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className="min-h-screen bg-[#f7f8f2] pb-16">
        {/* Hero */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0b2a20] via-[#0f3d2e] to-[#14634a] text-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl" />
          <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6 pt-6 pb-24 sm:pb-28">
            <Link
              href="/account"
              className="inline-flex items-center gap-2 text-sm font-medium text-emerald-100/90 hover:text-white transition"
            >
              <ArrowLeft size={18} />
              Back to dashboard
            </Link>

            <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-100/80">
                  <Wallet size={16} /> AquaGas Wallet
                </p>
                <p className="mt-2 text-4xl sm:text-6xl font-bold tracking-tight">{formatPrice(balance)}</p>
                <p className="mt-1 text-sm text-emerald-100/70">Available balance</p>
              </div>
              <button
                onClick={() => setShowAddMoneyModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d9f27e] px-6 py-3.5 text-sm font-bold text-[#0b2a20] shadow-lg shadow-black/20 transition hover:bg-[#e6f99a] active:scale-[.98] sm:min-w-[170px]"
              >
                <Plus size={18} />
                Add money
              </button>
            </div>
          </div>
        </div>

        <div className="relative mx-auto -mt-14 w-full max-w-5xl px-4 sm:px-6">
          {/* Summary tiles */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-[#dbe5dc] bg-white p-4 sm:p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-[#4d6358]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><TrendingUp size={16} /></span>
                Money in
              </div>
              <p className="mt-2 text-xl sm:text-2xl font-bold text-emerald-700">{formatPrice(totalCredits)}</p>
              <p className="text-xs text-[#7a8c82]">This page</p>
            </div>
            <div className="rounded-2xl border border-[#dbe5dc] bg-white p-4 sm:p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-[#4d6358]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600"><TrendingDown size={16} /></span>
                Money out
              </div>
              <p className="mt-2 text-xl sm:text-2xl font-bold text-rose-600">{formatPrice(totalDebits)}</p>
              <p className="text-xs text-[#7a8c82]">This page</p>
            </div>
          </div>

          {/* Transactions */}
          <section className="mt-6 rounded-2xl border border-[#dbe5dc] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[#eef2ec] px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#0f2a22]">
                <Receipt size={18} className="text-emerald-600" /> Transactions
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-[#7a8c82]">
                <ShieldCheck size={14} className="text-emerald-600" /> Secured by Pesapal
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Wallet size={30} />
                </div>
                <p className="text-lg font-semibold text-[#0f2a22]">No transactions yet</p>
                <p className="mt-1 mb-6 text-sm text-[#4d6358]">
                  Top up once and pay for gas in a tap at checkout.
                </p>
                <button
                  onClick={() => setShowAddMoneyModal(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0f3d2e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#14634a]"
                >
                  <Plus size={18} /> Add money
                </button>
              </div>
            ) : (
              <>
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="bg-[#f7f8f2] px-5 py-2 text-xs font-semibold uppercase tracking-wide text-[#7a8c82]">
                      {g.label}
                    </p>
                    <ul className="divide-y divide-[#eef2ec]">
                      {g.items.map((t) => {
                        const credit = t.type === 'credit';
                        return (
                          <li key={t.id} className="flex items-center gap-4 px-5 py-4">
                            <span
                              className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full ${
                                credit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              {credit ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold capitalize text-[#0f2a22]">{t.description}</p>
                              <p className="text-xs text-[#7a8c82]">
                                {timeOf(t.created_at)} · Balance {formatPrice(t.balance_after)}
                              </p>
                            </div>
                            <p className={`flex-shrink-0 text-base sm:text-lg font-bold ${credit ? 'text-emerald-700' : 'text-rose-600'}`}>
                              {credit ? '+' : '−'}{formatPrice(t.amount)}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-[#eef2ec] px-5 py-4">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="rounded-full border border-[#dbe5dc] px-4 py-2 text-sm font-medium text-[#0f3d2e] hover:bg-[#f7f8f2] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-[#4d6358]">Page {currentPage} of {totalPages}</span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="rounded-full border border-[#dbe5dc] px-4 py-2 text-sm font-medium text-[#0f3d2e] hover:bg-[#f7f8f2] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Add money sheet */}
      {showAddMoneyModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b2a20]/60 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !submitting && setShowAddMoneyModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add money"
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#0f2a22]">Add money</h3>
              <button
                onClick={() => setShowAddMoneyModal(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#4d6358] hover:bg-[#f7f8f2]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMoney} className="space-y-5">
              <div>
                <label htmlFor="topup-amount" className="mb-2 block text-sm font-semibold text-[#0f2a22]">
                  Amount (KES)
                </label>
                <div className="flex items-center rounded-2xl border-2 border-[#dbe5dc] px-4 focus-within:border-emerald-500">
                  <span className="text-lg font-semibold text-[#7a8c82]">KES</span>
                  <input
                    id="topup-amount"
                    type="number"
                    inputMode="numeric"
                    min="100"
                    step="10"
                    value={addMoneyForm.amount}
                    onChange={(e) => setAddMoneyForm({ ...addMoneyForm, amount: e.target.value })}
                    className="w-full bg-transparent px-3 py-4 text-2xl font-bold text-[#0f2a22] outline-none focus:outline-none focus:ring-0" style={{ boxShadow: "none", border: 0 }}
                    placeholder="1,000"
                    required
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {quickAmounts.map((a) => (
                    <button
                      type="button"
                      key={a}
                      onClick={() => setAddMoneyForm({ ...addMoneyForm, amount: String(a) })}
                      className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                        addMoneyForm.amount === String(a)
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-[#dbe5dc] text-[#4d6358] hover:border-emerald-400'
                      }`}
                    >
                      {a.toLocaleString()}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[#7a8c82]">Minimum top-up: KES 100</p>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-3 text-sm text-[#2f5a49]">
                <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                <p>
                  You will pay on Pesapal with M-Pesa or card. Your wallet is credited as soon as the payment is confirmed.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0f3d2e] py-4 font-bold text-white transition hover:bg-[#14634a] disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {submitting ? (
                  <>
                    <Loader className="animate-spin" size={20} /> Processing...
                  </>
                ) : (
                  <>
                    <Check size={20} /> Continue to payment
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
