import { describe, expect, it } from 'vitest';
import { evaluateBudget } from './budgets';

describe('budget evaluation', () => {
  it('returns under (<80%), near (80-100%), and over (>100%)', () => {
    expect(evaluateBudget(50000, 100000)).toEqual({
      percent: 50,
      status: 'under',
      overByPaise: 0,
      remainingPaise: 50000,
    });

    expect(evaluateBudget(80000, 100000)).toEqual({
      percent: 80,
      status: 'near',
      overByPaise: 0,
      remainingPaise: 20000,
    });

    expect(evaluateBudget(100000, 100000)).toEqual({
      percent: 100,
      status: 'near',
      overByPaise: 0,
      remainingPaise: 0,
    });

    expect(evaluateBudget(140000, 100000)).toEqual({
      percent: 140,
      status: 'over',
      overByPaise: 40000,
      remainingPaise: 0,
    });
  });
});
