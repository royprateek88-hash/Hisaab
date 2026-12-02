import { describe, expect, it } from 'vitest';
import { parseBankMessage } from './sms-parser';

describe('parseBankMessage (27 fixtures)', () => {
  const validDebits = [
    {
      name: 'SBI UPI debit with trf to and Refno',
      text: 'Dear UPI user A/C X1234 debited by 450.00 on date 02Dec26 trf to SHARMA KIRANA Refno 634512349876. If not u? call 1800111109 -SBI',
      expected: { amountPaise: 45000, direction: 'debit', bank: 'SBI', upiRef: '634512349876' },
      customNoteCheck: 'Wait',
    },
    {
      name: 'SBI Rs. debit with date',
      text: 'A/c X4321 debited for Rs.1,250.50 on 02-12-2026 trf to RAMU VEGETABLES Ref No 412345678901 -SBI',
      expected: { amountPaise: 125050, direction: 'debit', bank: 'SBI', payee: 'RAMU VEGETABLES', upiRef: '412345678901', date: '2026-12-02' },
    },
    {
      name: 'HDFC Bank UPI debit',
      text: 'Amt Sent Rs.320.00 From HDFC Bank A/C *9012 To GUPTA DAIRY On 02-12-26 Ref 509876543210',
      expected: { amountPaise: 32000, direction: 'debit', bank: 'HDFC', payee: 'GUPTA DAIRY', upiRef: '509876543210', date: '2026-12-02' },
    },
    {
      name: 'HDFC Card spent',
      text: 'Rs 1,899.00 spent on HDFC Bank Card x4455 at BIG BAZAAR on 01/12/2026. Avl bal Rs 12,000.',
      expected: { amountPaise: 189900, direction: 'debit', bank: 'HDFC', payee: 'BIG BAZAAR', date: '2026-12-01' },
    },
    {
      name: 'ICICI Info UPI format',
      text: 'ICICI Bank Acct XX778 debited for Rs 240.00 on 02-Dec-26; Info: UPI/432198765432/ZOMATO. Call 18002662 for dispute.',
      expected: { amountPaise: 24000, direction: 'debit', bank: 'ICICI', payee: 'ZOMATO', date: '2026-12-02' },
    },
    {
      name: 'ICICI VPA format',
      text: 'Dear Customer, INR 750.00 debited from ICICI Acct XX112 to VPA metro@okaxis. UPI Ref: 778899001122.',
      expected: { amountPaise: 75000, direction: 'debit', bank: 'ICICI', payee: 'metro@okaxis', upiRef: '778899001122' },
    },
    {
      name: 'Axis Bank INR debit',
      text: 'INR 560.00 debited from Axis Bank A/c no. XX3344 on 02-12-2026. Info: UPI/889900112233/SWIGGY.',
      expected: { amountPaise: 56000, direction: 'debit', bank: 'Axis', payee: 'SWIGGY', date: '2026-12-02' },
    },
    {
      name: 'Axis Bank paid at merchant',
      text: 'Rs. 120.00 paid at CHAI POINT via Axis Bank UPI. Ref No 112233445566.',
      expected: { amountPaise: 12000, direction: 'debit', bank: 'Axis', payee: 'CHAI POINT', upiRef: '112233445566' },
    },
    {
      name: 'Kotak Mahindra Bank debit',
      text: 'Sent Rs.85.00 from Kotak Bank AC X6677 to raju.auto@ybl on 02-12-26.UPI Ref 998877665544.',
      expected: { amountPaise: 8500, direction: 'debit', bank: 'Kotak', payee: 'raju.auto@ybl', upiRef: '998877665544', date: '2026-12-02' },
    },
    {
      name: 'Kotak withdrawn ATM',
      text: 'Rs. 2,000 withdrawn from Kotak Bank A/c X6677 on 01-12-2026.',
      expected: { amountPaise: 200000, direction: 'debit', bank: 'Kotak', date: '2026-12-01' },
    },
    {
      name: 'PNB debit',
      text: 'Your A/c XX9988 is debited with INR 1,450.00 on 02-12-2026 to APOLLO PHARMACY. UTR 665544332211 -PNB',
      expected: { amountPaise: 145000, direction: 'debit', bank: 'PNB', payee: 'APOLLO PHARMACY', upiRef: '665544332211', date: '2026-12-02' },
    },
    {
      name: 'Bank of Baroda (BOB) debit',
      text: 'Rs.300.00 debited from BOB A/c XX5566 on 02-12-2026 to VPA milkman@paytm. Ref: 554433221100.',
      expected: { amountPaise: 30000, direction: 'debit', bank: 'Bank of Baroda', payee: 'milkman@paytm', upiRef: '554433221100', date: '2026-12-02' },
    },
    {
      name: 'Bank of Baroda full name',
      text: 'Dear Customer, INR 95.00 transferred from Bank of Baroda Acct XX111 to VERMA BAKERY. Ref 123456789012.',
      expected: { amountPaise: 9500, direction: 'debit', bank: 'Bank of Baroda', payee: 'VERMA BAKERY', upiRef: '123456789012' },
    },
    {
      name: 'Paytm Payments Bank debit',
      text: 'Paid ₹180.00 to PATEL FRUITS via Paytm Payments Bank. UPI Ref No: 334455667788.',
      expected: { amountPaise: 18000, direction: 'debit', bank: 'Paytm', payee: 'PATEL FRUITS', upiRef: '334455667788' },
    },
    {
      name: 'GPay screenshot wording',
      text: 'Paid ₹60 to Amul Parlour Completed 02 Dec 2026 Google Pay UPI transaction ID 445566778899',
      expected: { amountPaise: 6000, direction: 'debit', bank: 'GPay', payee: 'Amul Parlour', upiRef: '445566778899', date: '2026-12-02' },
    },
    {
      name: 'PhonePe screenshot wording',
      text: 'Paid to Fresh Mart ₹1,120 Debited from XX4321 PhonePe UTR 556677889900',
      expected: { amountPaise: 112000, direction: 'debit', bank: 'PhonePe', payee: 'Fresh Mart', upiRef: '556677889900' },
    },
    {
      name: 'Large Indian comma format',
      text: 'INR 1,05,000.00 debited from HDFC A/c XX0001 to LANDLORD RENT on 01-12-2026. Ref 776655443322.',
      expected: { amountPaise: 10500000, direction: 'debit', bank: 'HDFC', payee: 'LANDLORD RENT', upiRef: '776655443322', date: '2026-12-01' },
    },
    {
      name: 'Deducted wording',
      text: 'Rs.49 deducted from your Paytm Wallet for Airtel Recharge on 02-12-2026.',
      expected: { amountPaise: 4900, direction: 'debit', bank: 'Paytm', date: '2026-12-02' },
    },
  ];

  it('parses all 18 debit fixtures accurately', () => {
    for (const fixture of validDebits) {
      const parsed = parseBankMessage(fixture.text);
      expect(parsed, fixture.name).not.toBeNull();
      expect(parsed?.amountPaise, fixture.name).toBe(fixture.expected.amountPaise);
      expect(parsed?.direction, fixture.name).toBe(fixture.expected.direction);
      if (fixture.expected.bank) {
        expect(parsed?.bank, fixture.name).toBe(fixture.expected.bank);
      }
      if (fixture.expected.payee) {
        expect(parsed?.payee, fixture.name).toBe(fixture.expected.payee);
      }
      if (fixture.expected.upiRef) {
        expect(parsed?.upiRef, fixture.name).toBe(fixture.expected.upiRef);
      }
      if (fixture.expected.date) {
        expect(parsed?.date, fixture.name).toBe(fixture.expected.date);
      }
    }
  });

  it('identifies credit/refund messages as credit (not debit)', () => {
    const credits = [
      'Your A/c XX1234 is credited with Rs.2,500.00 on 02-12-2026 from AMIT. Ref 1234567890.',
      'Received ₹500 from Neha via GPay. UPI Ref 987654321012.',
      'Refund of Rs.349.00 processed to your ICICI Card XX778.',
      'Transaction reversed: INR 120.00 credited back to Kotak A/c.',
    ];
    for (const msg of credits) {
      const parsed = parseBankMessage(msg);
      expect(parsed).not.toBeNull();
      expect(parsed?.direction).toBe('credit');
    }
  });

  it('ignores OTPs and promotional messages (5 fixtures)', () => {
    const ignored = [
      'Your OTP is 482910 for Rs.500.00 transaction at Amazon. Do not share with anyone.',
      'One Time Password (OTP) for UPI payment of INR 1,200 is 991204.',
      'Congratulations! You have a pre-approved loan offer of Rs.5,00,000 from HDFC Bank. Apply now!',
      'Get cashback up to Rs.500 on your next PhonePe recharge. Click here bit.ly/promo',
      'Dear customer, your HDFC Bank statement for November 2026 is ready.',
    ];
    for (const msg of ignored) {
      expect(parseBankMessage(msg)).toBeNull();
    }
  });
});
