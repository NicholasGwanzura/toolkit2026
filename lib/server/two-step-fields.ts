import type { TwoStepFields } from '@/types/index';

/** The two-step approval columns of any application row, in the shape the browser receives. */
export function twoStepFieldsOf(row: {
  hevacrazRecommendedBy: string | null; hevacrazRecommendedAt: Date | null; hevacrazReason: string | null;
  nouDecidedBy: string | null; nouDecidedAt: Date | null; nouDecisionReason: string | null;
  nouReturnNote: string | null; nouReturnedAt: Date | null;
}): TwoStepFields {
  return {
    hevacrazRecommendedBy: row.hevacrazRecommendedBy ?? undefined,
    hevacrazRecommendedAt: row.hevacrazRecommendedAt?.toISOString(),
    hevacrazReason: row.hevacrazReason ?? undefined,
    nouDecidedBy: row.nouDecidedBy ?? undefined,
    nouDecidedAt: row.nouDecidedAt?.toISOString(),
    nouDecisionReason: row.nouDecisionReason ?? undefined,
    nouReturnNote: row.nouReturnNote ?? undefined,
    nouReturnedAt: row.nouReturnedAt?.toISOString(),
  };
}
