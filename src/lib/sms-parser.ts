import { format, isValid, parse } from 'date-fns';
import { rupeesToPaise } from './money';

export type MessageDirection = 'debit' | 'credit' | 'unknown';

export interface ParsedBankMessage {
  amountPaise: number;
  direction: MessageDirection;
  payee?: string;
  upiRef?: string;
  bank?: string;
  date?: string; // YYYY-MM-DD
}

const OTP_PATTERN = /\b(otp|one[\s-]?time[\s-]?password|verification\s+code|do\s+not\s+share)\b/i;
const PROMO_PATTERN =
  /\b(pre[\s-]?approved|loan\s+offer|apply\s+now|cashback\s+up\s*to|win\s+up\s*to|zero\s+fee|click\s+here|bit\.ly)\b/i;

const DEBIT_PATTERN =
  /\b(debited|sent|paid|spent|withdrawn|transferred|trf\s+to|deducted)\b/i;
const CREDIT_PATTERN = /\b(credited|received|refund(?:ed)?|reversed|deposited)\b/i;

const AMOUNT_PATTERN =
  /(?:₹|rs\.?|inr)\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i;

const BARE_AMOUNT_PATTERN =
  /\b(?:debited|credited|paid|sent|spent)\s+(?:by|for|with|of)\s+([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)\b/i;

const UPI_REF_PATTERN =
  /(?:upi\s*ref(?:\s*no\.?)?|ref(?:\s*no\.?)?|utr|txn\s*id|transaction\s*id)\s*[:.#-]?\s*([0-9]{8,18})/i;

const BANK_PATTERNS: Array<[RegExp, string]> = [
  [/\b(?:sbi|state\s+bank)\b/i, 'SBI'],
  [/\bhdfc\b/i, 'HDFC'],
  [/\bicici\b/i, 'ICICI'],
  [/\baxis\b/i, 'Axis'],
  [/\bkotak\b/i, 'Kotak'],
  [/\bpnb\b/i, 'PNB'],
  [/\b(?:bank\s+of\s+baroda|bob)\b/i, 'Bank of Baroda'],
  [/\bpaytm\b/i, 'Paytm'],
  [/\b(?:gpay|google\s*pay)\b/i, 'GPay'],
  [/\bphonepe\b/i, 'PhonePe'],
];

function extractDate(text: string): string | undefined {
  const isoMatch = text.match(/\b(20[0-9]{2}-[0-9]{2}-[0-9]{2})\b/);
  if (isoMatch?.[1]) return isoMatch[1];

  const slashOrDash = text.match(/\b([0-9]{1,2})[/-]([0-9]{1,2})[/-]([0-9]{2,4})\b/);
  if (slashOrDash) {
    const [, dd, mm, yyyy] = slashOrDash;
    const fullYear = yyyy!.length === 2 ? `20${yyyy}` : yyyy!;
    const parsed = parse(`${dd}-${mm}-${fullYear}`, 'd-M-yyyy', new Date());
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');
  }

  const monthName = text.match(/\b([0-9]{1,2})[-\s]([A-Za-z]{3})[-\s]([0-9]{2,4})\b/);
  if (monthName) {
    const [, dd, mmm, yyyy] = monthName;
    const fullYear = yyyy!.length === 2 ? `20${yyyy}` : yyyy!;
    const parsed = parse(`${dd}-${mmm}-${fullYear}`, 'd-MMM-yyyy', new Date());
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');
  }

  return undefined;
}

function extractPayee(text: string): string | undefined {
  const infoMatch = text.match(/Info\s*:\s*UPI\/[^/\n]+\/([^/\n,;.]+)/i);
  if (infoMatch?.[1]) {
    return infoMatch[1].trim();
  }

  const vpaMatch = text.match(/\b(?:VPA\s+)?([a-zA-Z0-9._-]+@[a-zA-Z0-9]+)\b/i);
  if (vpaMatch?.[1]) {
    return vpaMatch[1].trim();
  }

  const toOrAtMatch = text.match(
    /\b(?:trf\s+to|paid\s+to|sent\s+to|to|at)\s+([A-Za-z0-9][A-Za-z0-9 &._'@-]{1,40}?)(?=\s+(?:on|via|ref|upi|utr|avl|bal|if|not|from|using|txn|completed|done|success|google|phonepe|paytm)\b|\s*₹|[.,;\n]|$)/i,
  );
  if (toOrAtMatch?.[1]) {
    const cleaned = toOrAtMatch[1].trim();
    if (!/^(?:your|a\/c|account|upi)$/i.test(cleaned)) {
      return cleaned;
    }
  }

  return undefined;
}

function extractBank(text: string): string | undefined {
  for (const [pattern, label] of BANK_PATTERNS) {
    if (pattern.test(text)) return label;
  }
  return undefined;
}

/**
 * Parses a bank/UPI SMS or payment screenshot text into structured fields, or null if irrelevant.
 */
export function parseBankMessage(rawText: string): ParsedBankMessage | null {
  const text = rawText.replace(/\s+/g, ' ').trim();
  if (!text) return null;

  if (OTP_PATTERN.test(text) || PROMO_PATTERN.test(text)) {
    return null;
  }

  const isDebit = DEBIT_PATTERN.test(text);
  const isCredit = CREDIT_PATTERN.test(text);
  if (!isDebit && !isCredit) {
    return null;
  }

  const amountMatch = text.match(AMOUNT_PATTERN) ?? text.match(BARE_AMOUNT_PATTERN);
  if (!amountMatch?.[1]) {
    return null;
  }

  const amountPaise = rupeesToPaise(amountMatch[1]);
  if (amountPaise <= 0) {
    return null;
  }

  const direction: MessageDirection = isDebit ? 'debit' : isCredit ? 'credit' : 'unknown';
  const refMatch = text.match(UPI_REF_PATTERN);

  return {
    amountPaise,
    direction,
    payee: extractPayee(text),
    upiRef: refMatch?.[1],
    bank: extractBank(text),
    date: extractDate(text),
  };
}
