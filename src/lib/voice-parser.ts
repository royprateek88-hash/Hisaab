import { rupeesToPaise } from './money';

export interface ParsedVoiceExpense {
  amountPaise: number;
  categoryId?: string;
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

const NUMBER_PATTERN = /([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/;

/**
 * Parses a spoken phrase such as "200 sabzi", "doodh 60", or "auto ke 80"
 * into integer paise, optional matched categoryId, and cleaned note.
 */
export function parseVoiceExpense(transcript: string): ParsedVoiceExpense | null {
  const cleaned = transcript.replace(/[₹]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;

  const numMatch = cleaned.match(NUMBER_PATTERN);
  if (!numMatch?.[1]) return null;

  const amountPaise = rupeesToPaise(numMatch[1]);
  if (amountPaise <= 0) return null;

  const lower = cleaned.toLowerCase();
  let matchedCategoryId: string | undefined;

  for (const [keywords, categoryId] of KEYWORD_CATEGORY_MAP) {
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedCategoryId = categoryId;
      break;
    }
  }

  return {
    amountPaise,
    categoryId: matchedCategoryId,
    note: cleaned,
  };
}
