'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Banknote,
  QrCode,
  CreditCard,
  Split,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  Plus,
  Trash2,
  X,
  ArrowRight,
} from 'lucide-react';
import { PaymentSplitDto, TenantDto, PatientDetailDto } from '@/data/fintalApi';
import { formatINR, numberToIndianRupeesWords, buildUpiIntentUri } from '@/data/indianUtils';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  netPayable: number;
  grossAmount: number;
  totalDiscount: number;
  patient: PatientDetailDto;
  tenant: TenantDto | null;
  billingCategoryName: string;
  submitting: boolean;
  initialTab?: CheckoutTab;
  onClose: () => void;
  onConfirmPayment: (payments: PaymentSplitDto[], isCreditBill: boolean) => void;
}

export type CheckoutTab = 'CASH' | 'UPI' | 'CARD' | 'SPLIT' | 'CREDIT';

export default function PaymentCheckoutModal({
  isOpen,
  netPayable,
  grossAmount,
  totalDiscount,
  patient,
  tenant,
  billingCategoryName,
  submitting,
  initialTab = 'UPI',
  onClose,
  onConfirmPayment,
}: PaymentCheckoutModalProps) {
  const [activeTab, setActiveTab] = useState<CheckoutTab>(initialTab);

  // Cash state
  const [cashTendered, setCashTendered] = useState<number>(netPayable);

  // UPI state
  const [upiRef, setUpiRef] = useState<string>('');
  const [upiVerified, setUpiVerified] = useState<boolean>(false);
  const [qrSessionRef, setQrSessionRef] = useState<string>('FIN00000001');

  // Card state
  const [cardType, setCardType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [cardNetwork, setCardNetwork] = useState<string>('RuPay');
  const [cardLast4, setCardLast4] = useState<string>('');
  const [cardAuthCode, setCardAuthCode] = useState<string>('');
  const [cardTerminalId, setCardTerminalId] = useState<string>('POS-DESK-01');

  // Split Payment state
  const [splitRows, setSplitRows] = useState<PaymentSplitDto[]>([]);

  // Credit Note state
  const [creditNote, setCreditNote] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCashTendered(netPayable);
      setUpiRef('');
      setUpiVerified(false);
      setQrSessionRef(`FIN${Date.now().toString().slice(-8)}`);
      setCardLast4('');
      setCardAuthCode('');
      setCreditNote('');
      const half = Math.floor(netPayable / 2);
      setSplitRows([
        { paymentMode: 'CASH', amount: half, cashTendered: half, changeReturned: 0 },
        {
          paymentMode: 'UPI',
          amount: Math.max(0, netPayable - half),
          upiApp: 'PhonePe',
          upiVpa: tenant?.upiMerchantVpa || 'sanjeevinihospital@sbi',
          upiTransactionRef: '',
        },
      ]);
    }
  }, [isOpen, netPayable, tenant, initialTab]);

  if (!isOpen) return null;

  const upiVpa = tenant?.upiMerchantVpa || 'sanjeevinihospital@sbi';
  const upiMerchant = tenant?.upiMerchantName || tenant?.hospitalDisplayName || 'Sanjeevini Hospital';

  const upiAmountForQr =
    activeTab === 'SPLIT'
      ? splitRows.filter((r) => r.paymentMode === 'UPI').reduce((s, r) => s + Number(r.amount || 0), 0) || netPayable
      : netPayable;

  const upiUri = buildUpiIntentUri({
    vpa: upiVpa,
    merchantName: upiMerchant,
    amount: upiAmountForQr,
    note: `${billingCategoryName} - ${patient.hospitalPID}`,
    transactionRef: qrSessionRef,
  });

  const changeToReturn = Math.max(0, (cashTendered || 0) - netPayable);

  const splitAllocated = splitRows.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const splitRemaining = Math.round((netPayable - splitAllocated) * 100) / 100;

  const handleSimulateUpiScan = () => {
    const mockUtr = `4316${Math.floor(10000000 + Math.random() * 89999999)}`;
    setUpiRef(mockUtr);
    setUpiVerified(true);
  };

  const handleAddSplitRow = () => {
    setSplitRows((prev) => [
      ...prev,
      {
        paymentMode: 'CARD',
        amount: Math.max(0, splitRemaining),
        cardNetwork: 'RuPay',
        cardType: 'DEBIT',
      },
    ]);
  };

  const handleUpdateSplitRow = (idx: number, patch: Partial<PaymentSplitDto>) => {
    setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleRemoveSplitRow = (idx: number) => {
    if (splitRows.length <= 1) return;
    setSplitRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFinalize = () => {
    if (activeTab === 'CASH') {
      if ((cashTendered || 0) < netPayable) {
        return;
      }
      onConfirmPayment(
        [
          {
            paymentMode: 'CASH',
            amount: netPayable,
            cashTendered: cashTendered || netPayable,
            changeReturned: changeToReturn,
            paymentStatus: 'SUCCESS',
          },
        ],
        false
      );
      return;
    }

    if (activeTab === 'UPI') {
      onConfirmPayment(
        [
          {
            paymentMode: 'UPI',
            amount: netPayable,
            upiVpa,
            upiApp: 'BHIM UPI',
            upiTransactionRef: upiRef.trim() || `UPI${Date.now().toString().slice(-8)}`,
            paymentStatus: 'SUCCESS',
          },
        ],
        false
      );
      return;
    }

    if (activeTab === 'CARD') {
      onConfirmPayment(
        [
          {
            paymentMode: 'CARD',
            amount: netPayable,
            cardType,
            cardNetwork,
            cardLast4: cardLast4.trim() || '4210',
            cardAuthCode: cardAuthCode.trim() || `AUTH${Math.floor(1000 + Math.random() * 9000)}`,
            cardTerminalId,
            paymentStatus: 'SUCCESS',
          },
        ],
        false
      );
      return;
    }

    if (activeTab === 'SPLIT') {
      if (Math.abs(splitRemaining) > 0.5) {
        alert(`Split payment total must equal ${formatINR(netPayable)}. Difference: ${formatINR(splitRemaining)}`);
        return;
      }
      onConfirmPayment(
        splitRows
          .filter((r) => Number(r.amount) > 0)
          .map((r) => ({
            ...r,
            upiVpa: r.paymentMode === 'UPI' ? upiVpa : undefined,
            paymentStatus: 'SUCCESS',
          })),
        false
      );
      return;
    }

    if (activeTab === 'CREDIT') {
      onConfirmPayment(
        [
          {
            paymentMode: 'CREDIT',
            amount: netPayable,
            notes: creditNote || `Scheme: ${patient.patientGroupName}`,
            paymentStatus: 'PENDING',
          },
        ],
        true
      );
    }
  };

  const cashChipValues = [
    netPayable,
    Math.ceil(netPayable / 100) * 100,
    Math.ceil(netPayable / 500) * 500,
    500,
    1000,
    2000,
  ].filter((v, i, arr) => v >= netPayable && arr.indexOf(v) === i);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Multi-Mode Payment Checkout
              </span>
              <span className="text-xs text-slate-400">• {billingCategoryName}</span>
            </div>
            <h2 className="text-lg font-bold mt-1">
              {patient.fullName}{' '}
              <span className="text-sm font-mono text-teal-300 font-normal">({patient.hospitalPID})</span>
            </h2>
          </div>

          <div className="text-right flex items-center gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Net Payable</div>
              <div className="text-2xl font-black font-mono text-emerald-400">{formatINR(netPayable)}</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="bg-slate-100 px-5 pt-3 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'UPI' as CheckoutTab, label: 'UPI Dynamic QR', icon: QrCode, badge: 'Zero Fee' },
            { id: 'CASH' as CheckoutTab, label: 'Cash Counter', icon: Banknote },
            { id: 'CARD' as CheckoutTab, label: 'Card / POS Swipe', icon: CreditCard },
            { id: 'SPLIT' as CheckoutTab, label: 'Split Payment', icon: Split, badge: 'Cash+UPI' },
            { id: 'CREDIT' as CheckoutTab, label: 'Scheme / Credit', icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-t-xl font-bold text-xs flex items-center gap-1.5 border-t border-x whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-white text-teal-800 border-slate-200 shadow-sm -mb-px pb-2.5'
                    : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-teal-600' : 'text-slate-500'}`} />
                {tab.label}
                {tab.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-teal-100 text-teal-800' : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="p-6">
          {/* ==================== 1. UPI DYNAMIC QR TAB ==================== */}
          {activeTab === 'UPI' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left QR Card */}
              <div className="md:col-span-5 bg-gradient-to-b from-slate-900 to-slate-800 text-white rounded-2xl p-5 text-center shadow-lg border border-slate-700">
                <div className="text-[11px] font-bold uppercase tracking-widest text-teal-300 mb-1">
                  Scan with Any BHIM UPI App
                </div>
                <div className="text-xs text-slate-300 truncate mb-3">{upiMerchant}</div>

                <div className="bg-white p-3.5 rounded-xl inline-block shadow-inner">
                  <QRCodeSVG value={upiUri} size={168} level="M" includeMargin={false} />
                </div>

                <div className="mt-3 text-xl font-black font-mono text-emerald-400">
                  {formatINR(netPayable)}
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-0.5">VPA: {upiVpa}</div>

                <div className="mt-3 pt-3 border-t border-slate-700/80 flex justify-center gap-2 text-[10px] font-semibold text-slate-300">
                  <span className="px-2 py-0.5 rounded bg-slate-700">GPay</span>
                  <span className="px-2 py-0.5 rounded bg-slate-700">PhonePe</span>
                  <span className="px-2 py-0.5 rounded bg-slate-700">Paytm</span>
                  <span className="px-2 py-0.5 rounded bg-slate-700">BHIM</span>
                </div>
              </div>

              {/* Right UPI Verification Details */}
              <div className="md:col-span-7 space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Universal NPCI BHIM UPI Merchant VPA
                    </div>
                    <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">{upiVpa}</div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-100 text-teal-800">
                    All UPI Apps Supported
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      12-Digit UPI UTR / Reference No.
                    </label>
                    <button
                      type="button"
                      onClick={handleSimulateUpiScan}
                      className="text-xs font-bold text-teal-700 hover:text-teal-600 flex items-center gap-1 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-md transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Simulate Instant UPI Scan
                    </button>
                  </div>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => {
                      setUpiRef(e.target.value);
                      setUpiVerified(e.target.value.trim().length >= 6);
                    }}
                    placeholder="Enter 12-digit UTR (e.g. 431689234112)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {upiVerified ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-3 text-emerald-900">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="text-xs">
                      <div className="font-bold">UPI Payment Reference Captured</div>
                      <div className="text-emerald-700 font-mono">
                        UTR: {upiRef} • Amount: {formatINR(netPayable)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600">
                    Ask the patient to scan the Dynamic QR code with any UPI app for{' '}
                    <strong className="text-slate-900">{formatINR(netPayable)}</strong>. Once the counter
                    soundbox announces payment, enter the UTR or click{' '}
                    <strong>Complete & Print Receipt</strong>.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== 2. CASH COUNTER TAB ==================== */}
          {activeTab === 'CASH' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Quick Indian Currency Denominations Received
                </label>
                <div className="flex flex-wrap gap-2">
                  {cashChipValues.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCashTendered(val)}
                      className={`px-4 py-2 rounded-xl font-mono font-bold text-sm border transition ${
                        cashTendered === val
                          ? 'bg-teal-600 text-white border-teal-600 shadow'
                          : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {val === netPayable ? `Exact (${formatINR(val, false)})` : formatINR(val, false)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-semibold text-slate-500">Bill Net Payable</div>
                  <div className="text-2xl font-black font-mono text-slate-900 mt-1">
                    {formatINR(netPayable)}
                  </div>
                </div>

                <div className="bg-white border-2 border-teal-500 rounded-xl p-4">
                  <label className="block text-xs font-bold text-teal-800">
                    Cash Tendered by Patient (₹)
                  </label>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(Number(e.target.value))}
                    className="w-full text-2xl font-black font-mono text-slate-900 mt-1 focus:outline-none"
                  />
                </div>

                <div
                  className={`rounded-xl p-4 border ${
                    changeToReturn > 0
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="text-xs font-bold uppercase tracking-wider">
                    {(cashTendered || 0) < netPayable ? 'Shortfall (Insufficient Cash)' : 'Change to Return to Patient'}
                  </div>
                  <div className="text-2xl font-black font-mono mt-1">
                    {(cashTendered || 0) < netPayable
                      ? formatINR(netPayable - (cashTendered || 0))
                      : formatINR(changeToReturn)}
                  </div>
                </div>
              </div>
              {(cashTendered || 0) < netPayable && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-2.5 text-xs font-semibold">
                  Cash tendered ({formatINR(cashTendered || 0)}) is less than Net Payable ({formatINR(netPayable)}). Use the <strong>Split Payment</strong> tab for partial Cash + UPI/Card.
                </div>
              )}
            </div>
          )}

          {/* ==================== 3. CARD / POS SWIPE TAB ==================== */}
          {activeTab === 'CARD' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Card Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['DEBIT', 'CREDIT'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCardType(t)}
                        className={`py-2.5 rounded-xl font-bold text-xs border transition ${
                          cardType === t
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {t} CARD
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Card Network
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {['RuPay', 'Visa', 'MasterCard', 'Amex'].map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => setCardNetwork(net)}
                        className={`py-2.5 rounded-xl font-bold text-xs border transition ${
                          cardNetwork === net
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Card Last 4 Digits
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 4821"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    POS Approval / Auth Code
                  </label>
                  <input
                    type="text"
                    value={cardAuthCode}
                    onChange={(e) => setCardAuthCode(e.target.value)}
                    placeholder="e.g. 094128"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    EDC / POS Terminal ID
                  </label>
                  <input
                    type="text"
                    value={cardTerminalId}
                    onChange={(e) => setCardTerminalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================== 4. SPLIT PAYMENT TAB ==================== */}
          {activeTab === 'SPLIT' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <div className="text-xs text-slate-600">
                  Combine multiple payment modes (e.g. Partial Cash + Partial UPI QR) for{' '}
                  <strong className="text-slate-900">{formatINR(netPayable)}</strong>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md ${
                      Math.abs(splitRemaining) < 0.01
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {Math.abs(splitRemaining) < 0.01
                      ? '✓ Fully Allocated'
                      : `Unallocated: ${formatINR(splitRemaining)}`}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddSplitRow}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1 hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Mode
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {splitRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-3 items-center bg-white border border-slate-200 rounded-xl p-3 shadow-xs"
                  >
                    <div className="col-span-3">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Mode #{idx + 1}
                      </label>
                      <select
                        value={row.paymentMode}
                        onChange={(e) => handleUpdateSplitRow(idx, { paymentMode: e.target.value })}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs font-bold"
                      >
                        <option value="CASH">CASH</option>
                        <option value="UPI">UPI QR</option>
                        <option value="CARD">CARD POS</option>
                      </select>
                    </div>

                    <div className="col-span-3">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={row.amount}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value));
                          handleUpdateSplitRow(idx, { amount: val });
                          if (splitRows.length === 2) {
                            const otherIdx = idx === 0 ? 1 : 0;
                            handleUpdateSplitRow(otherIdx, {
                              amount: Math.max(0, netPayable - val),
                            });
                          }
                        }}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono font-bold text-xs"
                      />
                    </div>

                    <div className="col-span-5">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        {row.paymentMode === 'UPI'
                          ? 'UPI UTR / Reference'
                          : row.paymentMode === 'CARD'
                          ? 'Card Last 4 / Auth Code'
                          : 'Cash Remarks'}
                      </label>
                      {row.paymentMode === 'UPI' ? (
                        <input
                          type="text"
                          value={row.upiTransactionRef || ''}
                          onChange={(e) =>
                            handleUpdateSplitRow(idx, { upiTransactionRef: e.target.value })
                          }
                          placeholder="12-digit UTR (optional)"
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-xs"
                        />
                      ) : row.paymentMode === 'CARD' ? (
                        <input
                          type="text"
                          value={row.cardLast4 || ''}
                          onChange={(e) => handleUpdateSplitRow(idx, { cardLast4: e.target.value })}
                          placeholder="Last 4 digits (e.g. 4912)"
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono text-xs"
                        />
                      ) : (
                        <input
                          type="text"
                          value={row.notes || ''}
                          onChange={(e) => handleUpdateSplitRow(idx, { notes: e.target.value })}
                          placeholder="Cash drawer receipt"
                          className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
                        />
                      )}
                    </div>

                    <div className="col-span-1 flex justify-end pt-4">
                      {splitRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSplitRow(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== 5. CREDIT / GOVT SCHEME TAB ==================== */}
          {activeTab === 'CREDIT' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950">
                <div className="font-bold text-sm mb-1">
                  Credit / Cashless Scheme Billing ({patient.patientGroupName})
                </div>
                <p>
                  This bill of <strong>{formatINR(netPayable)}</strong> will be recorded under Credit /
                  TPA / Government Scheme receivable and marked as <strong>Pending Settlement</strong>.
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Scheme Pre-Auth / Claim Reference / Approval Note
                </label>
                <input
                  type="text"
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                  placeholder="Enter Ayushman / Yashashwini / TPA Pre-Auth Number or Corporate Ref"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            <span className="font-medium">In Words:</span>{' '}
            <strong className="text-slate-800 italic">{numberToIndianRupeesWords(netPayable)}</strong>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 transition"
            >
              Back to Cart
            </button>

            <button
              type="button"
              disabled={submitting || (activeTab === 'CASH' && (cashTendered || 0) < netPayable)}
              onClick={handleFinalize}
              className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-teal-600/25 disabled:opacity-50 transition"
            >
              <span>
                {submitting
                  ? 'Posting Transaction...'
                  : `Complete ${activeTab} Payment & Print (${formatINR(netPayable)})`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
