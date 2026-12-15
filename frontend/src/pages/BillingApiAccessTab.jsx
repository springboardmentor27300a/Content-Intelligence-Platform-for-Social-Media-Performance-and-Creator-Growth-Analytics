import React, { useState } from 'react';
import { CreditCard, Lock, CheckCircle2, Sparkles, Clock, RefreshCw, X } from 'lucide-react';
import confetti from 'canvas-confetti';

function formatInr(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function BillingApiAccessTab({
  user,
  catalog,
  myRequests = [],
  onUnlockPlatform,
  onSelectPlan,
  onRefreshStatus,
}) {
  const [checkoutPlatform, setCheckoutPlatform] = useState(null);
  const [checkoutBundle, setCheckoutBundle] = useState(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [processing, setProcessing] = useState(false);

  const unlocked = user?.unlocked_platforms || [];
  const individualApis = catalog?.individual_apis || [];
  const bundles = catalog?.bundles || [];

  const pendingPlatforms = new Set(
    myRequests
      .filter((r) => r.status === 'Pending')
      .flatMap((r) => r.requested_platforms || [])
  );

  const handleConfirmUnlock = async () => {
    if (!checkoutPlatform) return;
    setProcessing(true);
    try {
      await onUnlockPlatform(checkoutPlatform.platform, paymentRef || undefined);
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.5 } });
      setCheckoutPlatform(null);
      setPaymentRef('');
    } finally {
      setProcessing(false);
    }
  };

  const handleChooseBundle = async (bundle) => {
    if (bundle.price_inr === 0) {
      setProcessing(true);
      try {
        await onSelectPlan({
          plan_name: bundle.name,
          platforms: bundle.platforms,
          monthly_spend: 0,
        });
      } finally {
        setProcessing(false);
      }
      return;
    }
    setCheckoutBundle(bundle);
  };

  const handleConfirmBundle = async () => {
    if (!checkoutBundle) return;
    setProcessing(true);
    try {
      await onSelectPlan({
        plan_name: checkoutBundle.name,
        platforms: checkoutBundle.platforms,
        monthly_spend: checkoutBundle.price_inr,
        payment_reference: paymentRef || undefined,
      });
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.5 } });
      setCheckoutBundle(null);
      setPaymentRef('');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f0edff] text-[#705bd1] border border-[#ddd5fb]">
              <CreditCard className="w-5 h-5" />
            </span>
            <h2 className="font-bold text-2xl text-[#292e49]">API Plans &amp; Billing (INR)</h2>
          </div>
          <p className="text-xs text-[#85899b] mt-1">
            Pay in INR for the platform APIs you want — APIs open after Administrator approval.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-white px-4 py-2.5 rounded-xl border border-[#eaecf2] shadow-card-soft text-xs">
            <span className="text-[#85899b]">Current Plan: </span>
            <strong className="text-[#705bd1]">{user?.plan || 'No Active Plan'}</strong>
            <span className="mx-2 text-[#dfe2eb]">|</span>
            <strong className="text-[#16965c]">{formatInr(user?.monthly_spend ?? 0)}/mo</strong>
          </div>
          {onRefreshStatus && (
            <button
              type="button"
              onClick={onRefreshStatus}
              className="p-2.5 rounded-xl bg-white hover:bg-[#f6f7fb] border border-[#dfe2eb] text-[#705bd1]"
              title="Refresh approval status"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Current Active APIs Summary */}
      <div className="bg-gradient-to-r from-[#eeeaff] via-[#f4f2ff] to-[#f8f7ff] p-6 rounded-2xl border border-[#e2dcfb]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#705bd1]">
              Your Approved Platform APIs ({unlocked.length} of 6)
            </span>
            <p className="text-xs text-[#656b80] mt-1">
              After you submit payment, the Administrator approves your request to unlock the APIs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {unlocked.length === 0 ? (
              <span className="px-3 py-1 rounded-full bg-white text-[#85899b] text-xs font-semibold border border-[#eaecf2]">
                No APIs unlocked yet
              </span>
            ) : (
              unlocked.map((p) => (
                <span
                  key={p}
                  className="px-3 py-1 rounded-full bg-white text-[#16965c] text-xs font-bold border border-[#c7edd8] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {p}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Individual Pay-Per-Platform APIs */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="mb-5">
          <h3 className="font-bold text-lg text-[#292e49]">
            Individual Platform APIs (Pay Per Platform in INR)
          </h3>
          <p className="text-xs text-[#85899b]">
            Submit payment for any platform API — Administrator approves to open it for your account.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {individualApis.map((apiItem) => {
            const isUnlocked = unlocked.includes(apiItem.platform);
            const isPending = pendingPlatforms.has(apiItem.platform);
            return (
              <div
                key={apiItem.platform}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isUnlocked
                    ? 'bg-[#f8fdf9] border-[#c7edd8]'
                    : isPending
                    ? 'bg-[#fffcf5] border-[#f5e5c1]'
                    : 'bg-[#f8f9fc] border-[#eaecf2] hover:border-[#d6cff7]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-base text-[#292e49]">{apiItem.platform}</h4>
                    {isUnlocked ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e8f8ef] text-[#16965c] text-[10px] font-bold">
                        Unlocked
                      </span>
                    ) : isPending ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#fff4df] text-[#b17b20] border border-[#f5e5c1] text-[10px] font-bold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Pending Approval
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-white text-[#85899b] border border-[#dfe2eb] text-[10px] font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#70768a] leading-relaxed mb-4">
                    {apiItem.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#eaecf2] flex items-center justify-between">
                  <span className="font-extrabold text-lg text-[#292e49]">
                    {formatInr(apiItem.price_inr)}
                    <span className="text-xs font-normal text-[#85899b]">/mo</span>
                  </span>

                  {isUnlocked ? (
                    <span className="text-xs font-bold text-[#16965c] flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Active
                    </span>
                  ) : isPending ? (
                    <span className="text-xs font-bold text-[#b17b20]">
                      Awaiting Admin
                    </span>
                  ) : (
                    <button
                      onClick={() => setCheckoutPlatform(apiItem)}
                      className="px-3.5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white font-semibold text-xs transition-all"
                    >
                      Pay &amp; Request
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bundle Plans */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-[#705bd1]" />
          <h3 className="font-bold text-lg text-[#292e49]">Quick Bundle Plans (INR)</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {bundles.map((b) => {
            const isCurrent = user?.plan === b.name;
            return (
              <div
                key={b.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between ${
                  isCurrent ? 'bg-[#f4f1ff] border-[#705bd1]' : 'bg-[#f8f9fc] border-[#eaecf2]'
                }`}
              >
                <div>
                  <h4 className="font-bold text-sm text-[#292e49]">{b.name}</h4>
                  <div className="font-extrabold text-2xl text-[#705bd1] my-2">
                    {formatInr(b.price_inr)}
                    <span className="text-xs font-normal text-[#85899b]">/mo</span>
                  </div>
                  <p className="text-xs text-[#70768a] mb-4">{b.description}</p>
                </div>

                <button
                  type="button"
                  disabled={processing || isCurrent}
                  onClick={() => handleChooseBundle(b)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'bg-[#705bd1] text-white opacity-90 cursor-default'
                      : 'bg-white hover:bg-[#705bd1] text-[#292e49] hover:text-white border border-[#dfe2eb]'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : b.price_inr === 0 ? 'Switch to Free' : 'Pay & Request Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Requests History */}
      <div className="bg-white p-6 rounded-2xl border border-[#eaecf2] shadow-card-soft">
        <h3 className="font-bold text-base text-[#292e49] mb-1">
          My Payment &amp; Approval Requests
        </h3>
        <p className="text-xs text-[#85899b] mb-4">
          Track payments submitted for Administrator verification
        </p>

        {myRequests.length === 0 ? (
          <p className="text-xs text-[#85899b] py-4">
            No payment requests submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#f8f9fc] text-[#85899b] uppercase font-bold border-b border-[#eaecf2]">
                  <th className="py-3 px-4">Request</th>
                  <th className="py-3 px-4">Plan / APIs</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment Ref</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f1f5]">
                {myRequests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-semibold text-[#292e49]">#{r.id}</td>
                    <td className="py-3 px-4 text-[#42475c]">
                      <strong className="block text-[#292e49]">{r.requested_plan}</strong>
                      <span className="text-[11px] text-[#85899b]">
                        {(r.requested_platforms || []).join(', ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#292e49]">
                      {formatInr(r.amount_inr)}
                    </td>
                    <td className="py-3 px-4 text-[#70768a] font-mono text-[11px]">
                      {r.payment_reference}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          r.status === 'Approved'
                            ? 'bg-[#e8f8ef] text-[#16965c]'
                            : r.status === 'Rejected'
                            ? 'bg-[#fff0f0] text-[#d64545]'
                            : 'bg-[#fff4df] text-[#b17b20]'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Individual Platform Payment Modal */}
      {checkoutPlatform && (
        <div
          onClick={() => setCheckoutPlatform(null)}
          className="fixed inset-0 z-50 bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#eaecf2] mb-4">
              <h3 className="font-bold text-lg text-[#292e49]">
                Pay for {checkoutPlatform.platform} API
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutPlatform(null)}
                className="p-1.5 rounded-lg bg-[#f6f7fb] text-[#70768a] hover:text-[#252a41]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-2 text-xs mb-4">
              <div className="flex justify-between">
                <span className="text-[#70768a]">Account:</span>
                <strong className="text-[#292e49]">{user?.email}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#70768a]">Platform API:</span>
                <strong className="text-[#705bd1]">{checkoutPlatform.platform}</strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#eaecf2]">
                <span className="text-[#42475c] font-semibold">Amount (INR):</span>
                <strong className="text-base text-[#16965c]">
                  {formatInr(checkoutPlatform.price_inr)}/mo
                </strong>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-[#42475c] mb-1">
                UPI / Transaction Reference (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. UPI-92837465"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
              />
              <p className="text-[11px] text-[#85899b] mt-1.5">
                Your API will unlock as soon as the Administrator approves this payment.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCheckoutPlatform(null)}
                className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmUnlock}
                className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white text-xs font-bold disabled:opacity-50"
              >
                {processing
                  ? 'Submitting...'
                  : `Submit Payment (${formatInr(checkoutPlatform.price_inr)})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bundle Payment Modal */}
      {checkoutBundle && (
        <div
          onClick={() => setCheckoutBundle(null)}
          className="fixed inset-0 z-50 bg-[#252a41]/45 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-[#eaecf2] rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#eaecf2] mb-4">
              <h3 className="font-bold text-lg text-[#292e49]">
                Pay for {checkoutBundle.name}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutBundle(null)}
                className="p-1.5 rounded-lg bg-[#f6f7fb] text-[#70768a] hover:text-[#252a41]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#f8f9fc] border border-[#eaecf2] space-y-2 text-xs mb-4">
              <div className="flex justify-between">
                <span className="text-[#70768a]">Plan:</span>
                <strong className="text-[#705bd1]">{checkoutBundle.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#70768a]">Included APIs:</span>
                <strong className="text-[#292e49]">
                  {checkoutBundle.platforms.join(', ')}
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#eaecf2]">
                <span className="text-[#42475c] font-semibold">Amount (INR):</span>
                <strong className="text-base text-[#16965c]">
                  {formatInr(checkoutBundle.price_inr)}/mo
                </strong>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-[#42475c] mb-1">
                UPI / Transaction Reference (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. UPI-92837465"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                className="w-full bg-white border border-[#dfe2eb] rounded-xl px-3 py-2 text-xs text-[#252a41] focus:outline-none focus:border-[#705bd1]"
              />
              <p className="text-[11px] text-[#85899b] mt-1.5">
                Administrator approval is required before the bundle APIs open.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCheckoutBundle(null)}
                className="px-4 py-2 rounded-xl bg-[#f6f7fb] text-[#70768a] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmBundle}
                className="px-5 py-2 rounded-xl bg-[#705bd1] hover:bg-[#5d49bd] text-white text-xs font-bold disabled:opacity-50"
              >
                {processing
                  ? 'Submitting...'
                  : `Submit Payment (${formatInr(checkoutBundle.price_inr)})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
