export type BudgetStatus = 'under' | 'near' | 'over';

export interface BudgetEvaluation {
  percent: number;
  status: BudgetStatus;
  overByPaise: number;
  remainingPaise: number;
}

/**
 * Evaluates spent vs monthly budget limit:
 * - < 80%: 'under' (green)
 * - 80%..100%: 'near' (orange/warning)
 * - > 100%: 'over' (red/danger)
 */
export function evaluateBudget(spentPaise: number, limitPaise: number): BudgetEvaluation {
  if (limitPaise <= 0) {
    return { percent: 0, status: 'under', overByPaise: 0, remainingPaise: 0 };
  }

  const rawPercent = (spentPaise / limitPaise) * 100;
  const percent = Math.round(rawPercent);

  if (spentPaise > limitPaise) {
    return {
      percent,
      status: 'over',
      overByPaise: spentPaise - limitPaise,
      remainingPaise: 0,
    };
  }

  if (rawPercent >= 80) {
    return {
      percent,
      status: 'near',
      overByPaise: 0,
      remainingPaise: limitPaise - spentPaise,
    };
  }

  return {
    percent,
    status: 'under',
    overByPaise: 0,
    remainingPaise: limitPaise - spentPaise,
  };
}
