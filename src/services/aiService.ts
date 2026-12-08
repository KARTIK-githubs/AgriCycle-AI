import type { DecisionResult } from '../engine/solver';
import type { Language } from '../types';

export function generateLocalFallbackExplanation(result: DecisionResult, language: Language): string {
  const { explanation } = result;
  const lines = language === 'hi'
    ? [explanation.summaryHi, ...explanation.whyThisOptionHi, ...explanation.importantConstraintsHi]
    : [explanation.summary, ...explanation.whyThisOption, ...explanation.importantConstraints];
  return lines.join('\n\n');
}
