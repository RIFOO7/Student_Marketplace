import { useEffect, useState, type FormEvent } from 'react';
import { Wallet as WalletIcon } from 'lucide-react';
import { formatBDT, formatShortDate } from '../lib/constants';
import {
  fetchUserPaymentRecords,
  fetchUserTransactions,
  submitPaymentRequest,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { PaymentMethod, PaymentRecord, TokenTransaction } from '../types/domain';
import { Button, Field, Input, Select, StatusText, Toast } from '../components/ui';

export function WalletPage() {
  const { firebaseUser, isGuest, profile, wallet, settings, openSignInModal, signInGoogle } = useAuth();
  const { t } = usePreferences();

  const [txs, setTxs] = useState<TokenTransaction[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [method, setMethod] = useState<PaymentMethod>('bkash');
  const [amountBdt, setAmountBdt] = useState('50');
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  const loadLedger = async () => {
    if (!firebaseUser?.uid) return;
    setLoading(true);
    try {
      const [txList, payList] = await Promise.all([
        fetchUserTransactions(firebaseUser.uid),
        fetchUserPaymentRecords(firebaseUser.uid),
      ]);
      setTxs(txList);
      setPayments(payList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (firebaseUser?.uid) {
      void loadLedger();
    } else {
      setLoading(false);
    }
  }, [firebaseUser?.uid]);

  if (!firebaseUser && !isGuest) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.walletTitle}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Sign in to view your private token balance, transaction ledger, and top-up requests.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
      </div>
    );
  }

  const handleRequestTopUp = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      openSignInModal('/wallet');
      return;
    }
    if (!profile) return;
    const amt = Number(amountBdt);
    if (!Number.isFinite(amt) || amt < 10) {
      setToast({ message: 'Minimum top-up request is ৳10 (10 tokens).', type: 'error' });
      return;
    }
    if (trxId.trim().length < 4 || senderPhone.trim().length < 8) {
      setToast({ message: 'Enter a valid sender number and transaction ID.', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      await submitPaymentRequest({
        userId: firebaseUser.uid,
        userName: profile.displayName,
        method,
        amountBdt: amt,
        trxId,
        senderPhone,
      });
      setTrxId('');
      setSenderPhone('');
      setToast({
        message: 'Top-up request submitted. A Finance Admin will verify your TrxID before crediting tokens.',
        type: 'success',
      });
      await loadLedger();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Request failed.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.walletTitle}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Your token balance is strictly private and never visible to other students. {t.directPayNotice}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8E5] dark:divide-[#344A40]">
        <div className="p-6">
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] flex items-center gap-1.5">
            <WalletIcon className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
            <span>Available balance</span>
          </div>
          <div className="text-3xl font-bold text-[#087F5B] dark:text-[#34D399] tabular-nums mt-2">
            {wallet?.balance ?? 0} tokens
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-1 tabular-nums">
            ≈ {formatBDT(wallet?.balance ?? 0)} · 1 token = ৳1
          </div>
        </div>
        <div className="p-6">
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Total earned / credited</div>
          <div className="text-2xl font-bold text-[#1F2937] dark:text-[#ECFDF5] tabular-nums mt-2">
            {wallet?.totalEarned ?? 0} tokens
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-1">
            Rewards, refunds, and verified top-ups
          </div>
        </div>
        <div className="p-6">
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Total spent on fees</div>
          <div className="text-2xl font-bold text-[#1F2937] dark:text-[#ECFDF5] tabular-nums mt-2">
            {wallet?.totalSpent ?? 0} tokens
          </div>
          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-1">
            {settings.postingFeePercent}% post · Free to apply
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Manual bKash / Nagad verification form */}
        <form
          onSubmit={handleRequestTopUp}
          className="lg:col-span-5 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#1F2937] dark:text-[#ECFDF5]">{t.buyTokens}</h2>
            <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
              Live bKash/Nagad gateway credentials are not yet configured on this preview. Requests are recorded as <strong>Pending Verification</strong> and credited only after an authorized Finance Admin verifies the transaction ID.
            </p>
          </div>

          <Field label="Payment method">
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              <option value="bkash">bKash (Personal / Merchant verification)</option>
              <option value="nagad">Nagad (Personal / Merchant verification)</option>
            </Select>
          </Field>

          <Field label="Amount in BDT (1 token = ৳1)">
            <Input
              type="number"
              min={10}
              max={50000}
              value={amountBdt}
              onChange={(e) => setAmountBdt(e.target.value)}
              required
            />
          </Field>

          <Field label="Your sender phone number">
            <Input
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              required
            />
          </Field>

          <Field label="bKash / Nagad Transaction ID (TrxID)">
            <Input
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder="e.g., BKH9482X1Q"
              required
            />
          </Field>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Submitting request...' : 'Submit for admin verification'}
          </Button>

          <div className="pt-2 border-t border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0] space-y-1">
            <p>• Tokens cannot be transferred between users.</p>
            <p>• Unused tokens expire after {settings.tokenExpiryDays} days.</p>
            <p>• Accidental purchases qualify for refund per platform policy.</p>
          </div>
        </form>

        {/* Ledger + Payment Requests */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8E5] dark:border-[#344A40]">
              <h2 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5]">Token transaction ledger</h2>
            </div>
            {loading ? (
              <div className="p-6 text-sm text-[#64748B] dark:text-[#A7B9B0]">Loading ledger...</div>
            ) : txs.length === 0 ? (
              <div className="p-6 text-sm text-[#64748B] dark:text-[#A7B9B0]">No transactions yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Description</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium text-right">Balance</th>
                      <th className="py-2.5 px-4 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {txs.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 px-4">
                          <div className="text-[#1F2937] dark:text-[#ECFDF5]">{tx.description}</div>
                          <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] capitalize">
                            {tx.type.replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                            tx.amount >= 0
                              ? 'text-[#087F5B] dark:text-[#34D399]'
                              : 'text-[#DC2626] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                          {tx.balanceAfter}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#64748B] dark:text-[#A7B9B0] whitespace-nowrap">
                          {formatShortDate(tx.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {payments.length > 0 && (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8E5] dark:border-[#344A40]">
                <h2 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  Verification requests
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Method / TrxID</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs text-[#1F2937] dark:text-[#ECFDF5]">{p.trxId}</div>
                          <div className="text-xs uppercase text-[#64748B] dark:text-[#A7B9B0]">{p.method}</div>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#1F2937] dark:text-[#ECFDF5]">
                          {formatBDT(p.amountBdt)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText status={p.status} />
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                          {formatShortDate(p.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
