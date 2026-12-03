import type { PaymentMode } from '../db/schema';
import { rupeesToPaise } from './money';

export interface ParsedVoiceExpense {
  amountPaise: number;
  categoryId?: string;
  paymentMode?: PaymentMode;
  note: string;
}

const KEYWORD_CATEGORY_MAP: Array<[string[], string]> = [
  [['sabzi', 'sabji', 'vegetable', 'vegetables', 'fruit', 'fruits', 'aloo', 'pyaz', 'tamatar', 'सब्जी', 'सब्ज़ी', 'फल', 'आलू', 'टमाटर'], 'cat-vegetables'],
  [['milk', 'doodh', 'dudh', 'dairy', 'curd', 'dahi', 'paneer', 'दूध', 'दही', 'पनीर'], 'cat-milk'],
  [['grocery', 'groceries', 'ration', 'rashan', 'atta', 'rice', 'dal', 'chawal', 'oil', 'kirana', 'राशन', 'किराना', 'चावल', 'दाल', 'आटा'], 'cat-groceries'],
  [['food', 'khana', 'lunch', 'dinner', 'breakfast', 'nashta', 'hotel', 'restaurant', 'zomato', 'swiggy', 'tiffin', 'खाना', 'नाश्ता'], 'cat-food'],
  [['auto', 'rickshaw', 'cab', 'uber', 'ola', 'bus', 'train', 'metro', 'petrol', 'diesel', 'fuel', 'travel', 'ticket', 'ऑटो', 'किराया गाड़ी', 'बस', 'मेट्रो', 'पेट्रोल', 'यात्रा'], 'cat-travel'],
  [['bill', 'bills', 'electricity', 'bijli', 'water', 'pani', 'recharge', 'wifi', 'internet', 'mobile', 'gas', 'cylinder', 'बिजली', 'बिल', 'रीचार्ज', 'गैस'], 'cat-bills'],
  [['rent', 'kiraya', 'room', 'flat', 'house rent', 'किराया', 'मकान'], 'cat-rent'],
  [['medicine', 'dawai', 'dawa', 'doctor', 'hospital', 'clinic', 'pharmacy', 'chemist', 'health', 'दवाई', 'दवा', 'डॉक्टर', 'अस्पताल'], 'cat-health'],
  [['clothes', 'kapde', 'shirt', 'shoes', 'shopping', 'kapda', 'कपड़े', 'जूते', 'खरीदारी'], 'cat-shopping'],
  [['school', 'college', 'fees', 'books', 'kitab', 'tuition', 'education', 'notebook', 'पढ़ाई', 'फीस', 'किताब'], 'cat-education'],
  [['maid', 'bai', 'cook', 'driver', 'house help', 'safai', 'कामिनी', 'बाई', 'सफाई'], 'cat-house-help'],
  [['gift', 'gifts', 'festival', 'diwali', 'holi', 'rakhi', 'puja', 'pooja', 'तोहफा', 'त्योहार', 'पूजा'], 'cat-gifts'],
  [['chai', 'tea', 'coffee', 'snacks', 'samosa', 'biscuit', 'cold drink', 'refreshment', 'चाय', 'कॉफी', 'समोसा', 'बिस्कुट'], 'cat-refreshments'],
];

const PAYMENT_MODE_MAP: Array<[string[], PaymentMode]> = [
  [['upi', 'gpay', 'google pay', 'phonepe', 'paytm', 'bhim', 'यूपीआई'], 'upi'],
  [['cash', 'nagad', 'nakad', 'नगद', 'कैश'], 'cash'],
  [['card', 'debit', 'credit', 'कार्ड'], 'card'],
];

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch)));
}

const NUMBER_PATTERN = /([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/;

const SMALL_NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  ek: 1,
  एक: 1,
  do: 2,
  दो: 2,
  teen: 3,
  तीन: 3,
  char: 4,
  चार: 4,
  paanch: 5,
  panch: 5,
  पांच: 5,
  पाँच: 5,
  chhe: 6,
  छह: 6,
  saat: 7,
  सात: 7,
  aath: 8,
  आठ: 8,
  nau: 9,
  नौ: 9,
  das: 10,
  दस: 10,
  gyarah: 11,
  ग्यारह: 11,
  barah: 12,
  बारह: 12,
  terah: 13,
  तेरह: 13,
  chaudah: 14,
  चौदह: 14,
  pandrah: 15,
  पंद्रह: 15,
  bees: 20,
  बीस: 20,
  pachees: 25,
  पच्चीस: 25,
  tees: 30,
  तीस: 30,
  chalis: 40,
  चालीस: 40,
  pachas: 50,
  पचास: 50,
  saath: 60,
  साठ: 60,
  sattar: 70,
  सत्तर: 70,
  assi: 80,
  अस्सी: 80,
  nabbe: 90,
  नब्बे: 90,
};

const SCALE_WORDS: Record<string, number> = {
  hundred: 100,
  sau: 100,
  सौ: 100,
  thousand: 1000,
  hazaar: 1000,
  hazar: 1000,
  हज़ार: 1000,
  हजार: 1000,
  lakh: 100000,
  लाख: 100000,
};

function parseSpokenNumberWords(text: string): { rupees: number; matchedPhrase: string } | null {
  const lower = text.toLowerCase();

  // Common Hindi fractional phrases
  if (/\bdedh\s+sau\b|डेढ़\s+सौ/.test(lower)) {
    return { rupees: 150, matchedPhrase: lower.match(/\bdedh\s+sau\b|डेढ़\s+सौ/)?.[0] ?? '' };
  }
  if (/\bdhai\s+sau\b|ढाई\s+सौ/.test(lower)) {
    return { rupees: 250, matchedPhrase: lower.match(/\bdhai\s+sau\b|ढाई\s+सौ/)?.[0] ?? '' };
  }

  const tokens = lower.split(/\s+/);
  let bestTotal = 0;
  let bestPhraseTokens: string[] = [];

  let current = 0;
  let total = 0;
  let phraseTokens: string[] = [];

  const flush = () => {
    const candidate = total + current;
    if (candidate > 0 && phraseTokens.length > 0 && candidate > bestTotal) {
      bestTotal = candidate;
      bestPhraseTokens = [...phraseTokens];
    }
    current = 0;
    total = 0;
    phraseTokens = [];
  };

  for (const token of tokens) {
    const clean = token.replace(/[.,!?]/g, '');
    if (clean === 'and' || clean === 'और') {
      if (phraseTokens.length > 0) {
        phraseTokens.push(token);
      }
      continue;
    }
    if (clean in SMALL_NUMBER_WORDS) {
      current += SMALL_NUMBER_WORDS[clean]!;
      phraseTokens.push(token);
      continue;
    }
    if (clean in SCALE_WORDS) {
      const scale = SCALE_WORDS[clean]!;
      if (scale === 100) {
        current = (current || 1) * 100;
      } else {
        total += (current || 1) * scale;
        current = 0;
      }
      phraseTokens.push(token);
      continue;
    }
    flush();
  }
  flush();

  if (bestTotal <= 0) return null;
  return { rupees: bestTotal, matchedPhrase: bestPhraseTokens.join(' ') };
}

function cleanSpokenNote(cleaned: string, amountToken: string): string {
  const withoutAmount = amountToken
    ? cleaned.replace(new RegExp(amountToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ')
    : cleaned;

  const withoutFillers = withoutAmount
    .replace(
      /\b(rs\.?|rupees?|rupaye|rupaya|inr|spent|paid|for|on|via|by|from|ke|ka|ki|mein|me|se)\b/gi,
      ' ',
    )
    .replace(/(रुपये|रुपए|रुपया|खर्च|के|का|की|में|से)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return withoutFillers || cleaned;
}

/**
 * Parses a spoken phrase such as "200 sabzi", "doodh 60", "sau rupaye chai",
 * or "150 auto upi" into integer paise, optional categoryId, optional paymentMode,
 * and a cleaned note.
 */
export function parseVoiceExpense(transcript: string): ParsedVoiceExpense | null {
  const cleaned = normalizeDigits(transcript).replace(/[₹]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  let amountPaise = 0;
  let matchedAmountToken = '';

  const numMatch = cleaned.match(NUMBER_PATTERN);
  if (numMatch?.[1]) {
    amountPaise = rupeesToPaise(numMatch[1]);
    matchedAmountToken = numMatch[1];
  } else {
    const wordParsed = parseSpokenNumberWords(cleaned);
    if (wordParsed) {
      amountPaise = rupeesToPaise(wordParsed.rupees);
      matchedAmountToken = wordParsed.matchedPhrase;
    }
  }

  if (amountPaise <= 0) return null;

  const lower = cleaned.toLowerCase();
  let matchedCategoryId: string | undefined;
  for (const [keywords, categoryId] of KEYWORD_CATEGORY_MAP) {
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedCategoryId = categoryId;
      break;
    }
  }

  let matchedPaymentMode: PaymentMode | undefined;
  for (const [keywords, mode] of PAYMENT_MODE_MAP) {
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedPaymentMode = mode;
      break;
    }
  }

  return {
    amountPaise,
    categoryId: matchedCategoryId,
    paymentMode: matchedPaymentMode,
    note: cleanSpokenNote(cleaned, matchedAmountToken),
  };
}
