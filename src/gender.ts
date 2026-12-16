/** Ultimate mixed ratio: pattern letter + slot that always starts on 2 (F2 M1 M2 F1…). */
export const genderForPoint = (
  pattern: string,
  totalPoints: number,
): { letter: string; slot: 1 | 2; label: string } | null => {
  const cleaned = pattern.toUpperCase().replace(/[^FM]/g, '');
  if (!cleaned) return null;

  const letter = cleaned[totalPoints % cleaned.length] ?? null;
  if (!letter) return null;

  // "whichever way u start it starts on 2"
  const slot: 1 | 2 = totalPoints % 2 === 0 ? 2 : 1;
  return { letter, slot, label: `${letter}${slot}` };
};

export const genderSequencePreview = (pattern: string, count = 8): string => {
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const next = genderForPoint(pattern, i);
    if (!next) return '';
    parts.push(next.label);
  }
  return parts.join(' ');
};
