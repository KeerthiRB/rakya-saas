'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Printer,
  X,
  CheckCircle2,
  FileText,
  Receipt,
  Share2,
  ShieldCheck,
  Building2,
  Phone,
  Hash,
} from 'lucide-react';
import { BillReceiptResponseDto } from '@/data/fintalApi';
import { formatINR, numberToIndianRupeesWords, buildUpiIntentUri } from '@/data/indianUtils';

interface ReceiptPrintModalProps {
  receipt: BillReceiptResponseDto | null;
  onClose: () => void;
  onNewBill?: () => void;
}

export default function ReceiptPrintModal({ receipt, onClose, onNewBill }: ReceiptPrintModalProps) {
  const [printFormat, setPrintFormat] = useState<'A5' | 'THERMAL'>('A5');
  const [whatsAppSent, setWhatsAppSent] = useState(false);

  if (!receipt) return null;

  const isCancelled =
    receipt.status?.toLowerCase() === 'c' || receipt.status?.toLowerCase() === 'cancelled';

  const tenant = receipt.tenant;
  const regTitle = receipt.receiptTitle;
  const hospitalName = regTitle?.headerTitle || tenant?.hospitalDisplayName || 'Sanjeevini Superspeciality Hospital';
  const tagline = regTitle?.subTitle || tenant?.tagline || '24x7 Multispeciality & Diagnostic Centre';
  const address = regTitle?.addressLine
    ? `${regTitle.addressLine}, ${regTitle.city || tenant?.city || ''} - ${regTitle.pinCode || tenant?.pinCode || ''}`
    : tenant?.addressLine
    ? `${tenant.addressLine}, ${tenant.city || ''} - ${tenant.pinCode || ''}`
    : 'Station Road, Vijayapur - 586101, Karnataka';
  const phoneDisplay = regTitle?.phone || tenant?.phone || '+91 8352-251234';
  const footerSignLabel = regTitle?.footerText || `Authorised Signatory (${receipt.cashierUserId})`;
  const gstin = tenant?.gstNumber || '29AABCS1429B1Z5';
  const regNo = tenant?.clinicalRegNumber || 'KPME/BJP/2018/00412';
  const upiVpa = tenant?.upiMerchantVpa || 'sanjeevinihospital@sbi';

  const qrPayload = buildUpiIntentUri({
    vpa: upiVpa,
    merchantName: hospitalName,
    amount: receipt.netPayable,
    note: `Receipt ${receipt.formattedReceiptNo}`,
    transactionRef: `RCPT${receipt.intRecptNo}`,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const rawDigits = (receipt.mobileNo || '').replace(/\D/g, '');
    const phoneWithCountry =
      rawDigits.length === 10
        ? `91${rawDigits}`
        : rawDigits.length === 12 && rawDigits.startsWith('91')
        ? rawDigits
        : '';

    const itemLines = receipt.items
      .map((it, idx) => `${idx + 1}. ${it.serviceName} - ${formatINR(it.netAmount ?? it.quantity * it.unitAmount - it.discountAmount)}`)
      .join('\n');

    const paymentLines = receipt.payments
      .map(
        (p) =>
          `${p.paymentMode}: ${formatINR(p.amount)}${
            p.upiTransactionRef ? ` (UTR: ${p.upiTransactionRef})` : ''
          }`
      )
      .join(', ');

    const message = [
      isCancelled ? `*[CANCELLED / VOID RECEIPT]*` : null,
      `*${hospitalName}*`,
      `_${tagline}_`,
      `--------------------------------`,
      `*e-Receipt:* ${receipt.formattedReceiptNo}`,
      `*Date:* ${new Date(receipt.billingDate).toLocaleDateString('en-IN')} ${receipt.billingTime}`,
      `*Patient:* ${receipt.patientName} (${receipt.hospitalPID})`,
      receipt.doctorName ? `*Consultant:* ${receipt.doctorName}` : null,
      receipt.tokenNumber ? `*OPD Queue Token:* #${receipt.tokenNumber}` : null,
      `--------------------------------`,
      `*Billed Services:*`,
      itemLines,
      `--------------------------------`,
      receipt.advanceAdjusted && receipt.advanceAdjusted > 0 && receipt.billingCategoryId === 4
        ? `*Advances Adjusted:* -${formatINR(receipt.advanceAdjusted)}`
        : null,
      `*Net Payable:* *${formatINR(receipt.netPayable)}*`,
      `*Amount Paid:* *${formatINR(receipt.totalPaid)}*`,
      `*Payment Mode:* ${paymentLines || receipt.transactionModeSummary}`,
      `--------------------------------`,
      `Thank you for visiting ${hospitalName}. Wishing you good health!`,
    ]
      .filter(Boolean)
      .join('\n');

    const waUrl = phoneWithCountry
      ? `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setWhatsAppSent(true);
    setTimeout(() => setWhatsAppSent(false), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto">
        {/* Top Action Bar (Hidden when printing) */}
        <div className={`${isCancelled ? 'bg-rose-950' : 'bg-slate-900'} text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 print:hidden`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${isCancelled ? 'bg-rose-500/20 border-rose-400/40 text-rose-300' : 'bg-emerald-500/20 border-emerald-400/30 text-emerald-400'}`}>
              {isCancelled ? <X className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">
                  {isCancelled ? 'Receipt Cancelled (Void)' : 'Bill Generated & Settled'}
                </h3>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono ${isCancelled ? 'bg-rose-500/30 text-rose-200 line-through' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  {receipt.formattedReceiptNo}
                </span>
                {isCancelled && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-rose-600 text-white">
                    CANCELLED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                {isCancelled
                  ? `Voided receipt copy for audit record${receipt.cancelNote ? ` • Reason: ${receipt.cancelNote}` : ''}`
                  : 'Ready for hospital counter printing • Choose A5 Half-Page or 80mm Thermal Roll'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format Switcher */}
            <div className="bg-slate-800 p-1 rounded-lg flex items-center text-xs border border-slate-700">
              <button
                type="button"
                onClick={() => setPrintFormat('A5')}
                className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition ${
                  printFormat === 'A5'
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                A5 Hospital Receipt
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('THERMAL')}
                className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition ${
                  printFormat === 'THERMAL'
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                80mm Thermal POS
              </button>
            </div>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              {whatsAppSent ? 'Sent to WhatsApp!' : 'WhatsApp e-Receipt'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-teal-500/20 transition"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>

            {onNewBill && (
              <button
                type="button"
                onClick={onNewBill}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                New Bill
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Canvas Area */}
        <div className="p-6 bg-slate-100 max-h-[82vh] overflow-y-auto flex justify-center print:p-0 print:bg-white print:max-h-none">
          {printFormat === 'A5' ? (
            /* ================== A5 STANDARD INDIAN HOSPITAL RECEIPT ================== */
            <div className="relative bg-white border border-slate-300 rounded-xl shadow-sm p-8 w-full max-w-3xl text-slate-900 print:border-0 print:shadow-none overflow-hidden">
              {isCancelled && (
                <>
                  <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-10">
                    <div className="border-4 border-rose-600/35 text-rose-600/25 font-black text-6xl tracking-[0.25em] uppercase px-8 py-3 rounded-2xl -rotate-12">
                      CANCELLED
                    </div>
                  </div>
                  <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-900 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-black uppercase tracking-wider">
                      VOID / CANCELLED RECEIPT — NOT VALID FOR PAYMENT OR CLAIM
                    </span>
                    {receipt.cancelNote && (
                      <span className="font-semibold text-rose-700">Reason: {receipt.cancelNote}</span>
                    )}
                  </div>
                </>
              )}
              {/* Hospital Letterhead */}
              <div className="flex items-start justify-between border-b-2 border-teal-700 pb-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-teal-700 text-white flex flex-col items-center justify-center font-black text-xl shadow-sm shrink-0">
                    <span>+</span>
                    <span className="text-[9px] font-semibold tracking-widest -mt-1">FINTAL</span>
                  </div>
                  <div>
                    <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                      {hospitalName}
                    </h1>
                    <p className="text-xs font-semibold text-teal-700">{tagline}</p>
                    <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                      {address}
                    </p>
                    <p className="text-xs text-slate-600 flex items-center gap-3 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {phoneDisplay}
                      </span>
                      <span>•</span>
                      <span>GSTIN: <strong className="font-mono">{gstin}</strong></span>
                      <span>•</span>
                      <span>KPME Reg: <strong className="font-mono">{regNo}</strong></span>
                    </p>
                  </div>
                </div>

                {/* Token & Receipt Badge */}
                <div className="text-right shrink-0">
                  <span className="inline-block px-3 py-1 rounded-md bg-slate-900 text-white text-xs font-bold uppercase tracking-wider">
                    {receipt.billingCategoryName} Receipt
                  </span>
                  {receipt.tokenNumber && receipt.tokenNumber > 0 && (
                    <div className="mt-2 bg-amber-50 border border-amber-300 rounded-lg px-3 py-1 text-center">
                      <div className="text-[10px] font-bold uppercase text-amber-700 tracking-wider">
                        OPD Queue Token
                      </div>
                      <div className="text-2xl font-black text-amber-900 leading-tight">
                        #{receipt.tokenNumber}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Patient & Bill Metadata Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 py-4 border-b border-slate-200 text-xs">
                <div className="space-y-1.5">
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">UHID / PID:</span>
                    <span className="font-bold font-mono text-slate-900">{receipt.hospitalPID}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">Patient Name:</span>
                    <span className="font-bold text-slate-900 text-sm">{receipt.patientName}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">Age / Sex:</span>
                    <span className="font-semibold text-slate-800">{receipt.ageGenderLabel}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">Mobile / ABHA:</span>
                    <span className="font-semibold text-slate-800">
                      {receipt.mobileNo || 'N/A'}
                      {receipt.abhaNumber ? ` • ABHA: ${receipt.abhaNumber}` : ''}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex">
                    <span className="w-32 text-slate-500 font-medium">Receipt No:</span>
                    <span className="font-bold font-mono text-teal-800">{receipt.formattedReceiptNo}</span>
                  </div>
                  {receipt.receiptRegisterName && (
                    <div className="flex">
                      <span className="w-32 text-slate-500 font-medium">Receipt Book:</span>
                      <span className="font-semibold text-slate-700">{receipt.receiptRegisterName}</span>
                    </div>
                  )}
                  {receipt.opdCaseNo && (
                    <div className="flex">
                      <span className="w-32 text-slate-500 font-medium">OPD Case No:</span>
                      <span className="font-bold font-mono text-indigo-700">
                        {receipt.opdCaseNo}
                        {receipt.isFollowUpCaseReused ? ' (Follow-Up Reused)' : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex">
                    <span className="w-32 text-slate-500 font-medium">Date & Time:</span>
                    <span className="font-semibold text-slate-800">
                      {new Date(receipt.billingDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      at {receipt.billingTime}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-500 font-medium">Consultant:</span>
                    <span className="font-bold text-slate-900">
                      {receipt.doctorName || 'Duty Medical Officer'}
                      {receipt.doctorQualification ? ` (${receipt.doctorQualification})` : ''}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-32 text-slate-500 font-medium">Scheme / Category:</span>
                    <span className="font-semibold text-slate-800">
                      {receipt.patientGroupName}
                      {receipt.refDoctorName && receipt.refDoctorName !== 'Self / Walk-In'
                        ? ` • Ref: ${receipt.refDoctorName}`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="my-4">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-y border-slate-300 text-slate-700 uppercase">
                      <th className="py-2 px-3 text-left w-10">#</th>
                      <th className="py-2 px-3 text-left">Particulars / Clinical Service</th>
                      <th className="py-2 px-3 text-left">Department</th>
                      <th className="py-2 px-3 text-center w-14">Qty</th>
                      <th className="py-2 px-3 text-right w-24">Rate</th>
                      <th className="py-2 px-3 text-right w-24">Concession</th>
                      <th className="py-2 px-3 text-right w-28">Net Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {receipt.items.map((item, idx) => {
                      const net = Math.max(0, item.quantity * item.unitAmount - item.discountAmount);
                      return (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {item.serviceName}
                            {item.notes && item.notes !== item.serviceName && (
                              <div className="text-[11px] font-normal text-slate-500">{item.notes}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{item.departmentName || 'Clinical'}</td>
                          <td className="py-2.5 px-3 text-center font-medium">{item.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-mono">{formatINR(item.unitAmount)}</td>
                          <td className="py-2.5 px-3 text-right font-mono text-amber-700">
                            {item.discountAmount > 0 ? `-${formatINR(item.discountAmount)}` : '₹0.00'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            {formatINR(net)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Payment Split & Totals Summary */}
              <div className="grid grid-cols-12 gap-6 pt-3 border-t-2 border-slate-800">
                {/* Left 7 Cols: Payment Breakdown + Words */}
                <div className="col-span-7 space-y-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Payment Settlement Breakdown ({receipt.transactionModeSummary})
                    </div>
                    <div className="space-y-1">
                      {receipt.payments.map((p, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-teal-800 uppercase">{p.paymentMode}</span>
                            {p.paymentMode === 'UPI' && (
                              <span className="text-[11px] text-slate-600">
                                {p.upiApp ? `[${p.upiApp}] ` : ''}
                                {p.upiTransactionRef ? `UTR: ${p.upiTransactionRef}` : ''}
                              </span>
                            )}
                            {p.paymentMode === 'CARD' && (
                              <span className="text-[11px] text-slate-600">
                                {p.cardNetwork || 'Card'} {p.cardLast4 ? `•••• ${p.cardLast4}` : ''}{' '}
                                {p.cardAuthCode ? `(Auth: ${p.cardAuthCode})` : ''}
                              </span>
                            )}
                            {p.paymentMode === 'CASH' && p.cashTendered && p.cashTendered > p.amount && (
                              <span className="text-[11px] text-slate-500">
                                (Tendered: {formatINR(p.cashTendered)}, Change: {formatINR(p.changeReturned)})
                              </span>
                            )}
                          </div>
                          <span className="font-mono font-bold text-slate-900">{formatINR(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2 text-emerald-950">
                    <span className="text-slate-500 font-medium">Amount in Words: </span>
                    <strong className="font-bold italic">
                      {numberToIndianRupeesWords(receipt.netPayable)}
                    </strong>
                  </div>
                </div>

                {/* Right 5 Cols: Totals Box */}
                <div className="col-span-5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Gross Total:</span>
                    <span className="font-mono font-medium">{formatINR(receipt.grossAmount)}</span>
                  </div>
                  {receipt.totalDiscount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Concession / Scheme Discount:</span>
                      <span className="font-mono font-semibold">-{formatINR(receipt.totalDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-black text-slate-900 border-y border-slate-300 py-2 my-1">
                    <span>Net Payable:</span>
                    <span className={`font-mono ${isCancelled ? 'text-rose-700 line-through' : 'text-teal-800'}`}>
                      {formatINR(receipt.netPayable)}
                    </span>
                  </div>
                  {isCancelled ? (
                    <div className="flex justify-between text-rose-700 font-black">
                      <span>Receipt Status:</span>
                      <span className="font-mono uppercase">CANCELLED / VOID (₹0.00)</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>Total Paid:</span>
                        <span className="font-mono">{formatINR(receipt.totalPaid)}</span>
                      </div>
                      {receipt.balanceDue > 0 && (
                        <div className="flex justify-between text-rose-600 font-bold">
                          <span>Balance / Credit Due:</span>
                          <span className="font-mono">{formatINR(receipt.balanceDue)}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Counter-Only Internal Hospital vs Doctor Account Split Audit Strip (Hidden on Patient Print!) */}
              {receipt.accountSplits && receipt.accountSplits.length > 0 && (
                <div className="mt-4 p-3 rounded-xl bg-indigo-50/80 border border-indigo-200 print:hidden">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-900 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-indigo-600" />
                      Internal Hospital vs. Doctor Account Split (Hidden on Patient Print)
                    </span>
                    <span className="font-mono text-indigo-700">
                      Total Split: {formatINR(receipt.accountSplits.reduce((s, x) => s + x.amount, 0))}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {receipt.accountSplits.map((sp) => (
                      <div
                        key={sp.accountId}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs ${
                          sp.accountType === 'DOCTOR'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-white border-indigo-200 text-slate-900'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold truncate">{sp.accountName}</div>
                          <div className="text-[10px] text-slate-500">
                            {sp.accountType} • {sp.percentage}%
                          </div>
                        </div>
                        <span className="font-mono font-black shrink-0">{formatINR(sp.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer with QR & Cashier Sign */}
              <div className="mt-6 pt-4 border-t border-dashed border-slate-300 flex items-end justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 border border-slate-200 rounded-lg bg-white">
                    <QRCodeSVG value={qrPayload} size={56} level="M" />
                  </div>
                  <div>
                    <div className={`font-bold flex items-center gap-1 ${isCancelled ? 'text-rose-700' : 'text-slate-700'}`}>
                      <ShieldCheck className={`w-3.5 h-3.5 ${isCancelled ? 'text-rose-600' : 'text-teal-600'}`} />
                      {isCancelled ? 'VOID / CANCELLED RECEIPT — NOT VALID' : 'Verified Digital Hospital Receipt'}
                    </div>
                    <div>UPI ID: {upiVpa}</div>
                    <div>Thank you for choosing {hospitalName}. Wishing you a speedy recovery!</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="h-8"></div>
                  <div className="border-t border-slate-400 pt-1 font-semibold text-slate-700">
                    {footerSignLabel}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ================== 80MM THERMAL POS RECEIPT ================== */
            <div className="bg-white border border-slate-300 rounded-xl shadow-sm p-5 w-[330px] font-mono text-xs text-slate-900">
              <div className="text-center border-b border-dashed border-slate-400 pb-3">
                {isCancelled && (
                  <div className="mb-2 py-1 px-2 border-2 border-rose-600 bg-rose-50 text-rose-800 font-black text-xs uppercase tracking-wider">
                    *** CANCELLED / VOID ***
                    {receipt.cancelNote && <div className="text-[10px] font-semibold normal-case mt-0.5">{receipt.cancelNote}</div>}
                  </div>
                )}
                <div className="font-black text-sm uppercase">{hospitalName}</div>
                <div className="text-[10px] text-slate-600 mt-0.5">{address}</div>
                <div className="text-[10px] text-slate-600">Ph: {phoneDisplay}</div>
                <div className="text-[10px] text-slate-600">GSTIN: {gstin}</div>
                {receipt.tokenNumber && receipt.tokenNumber > 0 && (
                  <div className="mt-2 py-1 border border-slate-900 font-black text-base">
                    TOKEN NO: #{receipt.tokenNumber}
                  </div>
                )}
              </div>

              <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Rcpt: <strong>{receipt.formattedReceiptNo}</strong></span>
                  <span>{receipt.billingTime}</span>
                </div>
                <div>UHID: <strong>{receipt.hospitalPID}</strong></div>
                <div>Name: <strong>{receipt.patientName}</strong> ({receipt.ageGenderLabel})</div>
                {receipt.doctorName && <div>Dr: {receipt.doctorName}</div>}
                <div>Mode: <strong>{receipt.transactionModeSummary}</strong></div>
              </div>

              <div className="py-2 border-b border-dashed border-slate-400">
                <div className="flex justify-between font-bold text-[10px] pb-1 border-b border-slate-200">
                  <span>ITEM</span>
                  <span>QTY x RATE</span>
                  <span>NET</span>
                </div>
                {receipt.items.map((item, i) => {
                  const net = Math.max(0, item.quantity * item.unitAmount - item.discountAmount);
                  return (
                    <div key={i} className="py-1 text-[11px]">
                      <div className="font-semibold">{item.serviceName}</div>
                      <div className="flex justify-between text-slate-600">
                        <span>{item.departmentName}</span>
                        <span>{item.quantity} x {item.unitAmount}</span>
                        <span className="font-bold text-slate-900">{formatINR(net)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="py-2 border-b border-dashed border-slate-400 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Gross Total:</span>
                  <span>{formatINR(receipt.grossAmount)}</span>
                </div>
                {receipt.totalDiscount > 0 && (
                  <div className="flex justify-between">
                    <span>Concession:</span>
                    <span>-{formatINR(receipt.totalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-300">
                  <span>NET PAYABLE:</span>
                  <span className={isCancelled ? 'line-through text-rose-700' : ''}>{formatINR(receipt.netPayable)}</span>
                </div>
                {isCancelled ? (
                  <div className="flex justify-between font-black text-xs text-rose-700">
                    <span>STATUS:</span>
                    <span>CANCELLED / VOID</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between font-bold text-xs text-emerald-800">
                      <span>PAID:</span>
                      <span>{formatINR(receipt.totalPaid)}</span>
                    </div>
                    {receipt.balanceDue > 0 && (
                      <div className="flex justify-between font-bold text-xs text-rose-700">
                        <span>BALANCE DUE:</span>
                        <span>{formatINR(receipt.balanceDue)}</span>
                      </div>
                    )}
                  </>
                )}
                {receipt.payments.map((p, idx) => (
                  <div key={idx} className="flex justify-between text-[10px] text-slate-600">
                    <span>
                      • {p.paymentMode}
                      {p.upiTransactionRef ? ` (${p.upiTransactionRef})` : ''}
                      {p.cardLast4 ? ` (*${p.cardLast4})` : ''}
                    </span>
                    <span>{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 text-center space-y-2">
                <div className="flex justify-center">
                  <QRCodeSVG value={qrPayload} size={84} level="M" />
                </div>
                <div className="text-[10px] text-slate-500">
                  {numberToIndianRupeesWords(receipt.netPayable)}
                </div>
                <div className="text-[10px] font-semibold">
                  Cashier: {receipt.cashierUserId} • Powered by Fintal SaaS
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
