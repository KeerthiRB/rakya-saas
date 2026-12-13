/**
 * Indian Currency, Number-to-Words (Lakhs/Crores), and NPCI UPI QR URI Helpers
 */

export function formatINR(amount: number | undefined | null, showDecimals = true): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(num);
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const rem = n % 10;
  return `${TENS[ten]}${rem > 0 ? ' ' + ONES[rem] : ''}`;
}

export function numberToIndianRupeesWords(amount: number): string {
  const rounded = Math.round(Math.max(0, amount));
  if (rounded === 0) return 'Rupees Zero Only';

  let n = rounded;
  const parts: string[] = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) {
    parts.push(`${twoDigitsToWords(crore)} Crore`);
  }

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  }

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  }

  const hundred = Math.floor(n / 100);
  n %= 100;
  if (hundred > 0) {
    parts.push(`${ONES[hundred]} Hundred`);
  }

  if (n > 0) {
    if (parts.length > 0) parts.push('and');
    parts.push(twoDigitsToWords(n));
  }

  return `Rupees ${parts.join(' ')} Only`;
}

/**
 * Generates an NPCI-compliant Dynamic UPI Intent URI for BharatQR / GPay / PhonePe / Paytm
 */
export function buildUpiIntentUri(params: {
  vpa: string;
  merchantName: string;
  amount: number;
  note: string;
  transactionRef?: string;
}): string {
  const pa = encodeURIComponent(params.vpa.trim() || 'sanjeevinihospital@sbi');
  const pn = encodeURIComponent(params.merchantName.trim() || 'Fintal Hospital');
  const am = Math.max(0, params.amount).toFixed(2);
  const tn = encodeURIComponent(params.note.slice(0, 45));
  const tr = encodeURIComponent(params.transactionRef || 'FINTALQR01');
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}&tr=${tr}`;
}
