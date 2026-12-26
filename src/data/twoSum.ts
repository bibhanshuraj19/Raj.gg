/* The sample exercise the grading scene runs: find two numbers that add up to TARGET. */
export const NUMS = [3, 9, 14, 5, 12, 7, 20, 4];
export const TARGET = 24;

export type Run = "nested" | "dict" | "bug";

export interface Step {
  i: number;
  /** The other number: a tower for nested loops, a dictionary slot otherwise. */
  j?: number;
  hit?: boolean;
  bad?: boolean;
}

function nested(): Step[] {
  const steps: Step[] = [];
  for (let i = 0; i < NUMS.length; i++)
    for (let j = i + 1; j < NUMS.length; j++) {
      const hit = NUMS[i] + NUMS[j] === TARGET;
      steps.push({ i, j, hit });
      if (hit) return steps;
    }
  return steps;
}

function dictionary(storeFirst: boolean): Step[] {
  const steps: Step[] = [];
  const seen = new Map<number, number>();
  for (let i = 0; i < NUMS.length; i++) {
    if (storeFirst) seen.set(NUMS[i], i);
    const j = seen.get(TARGET - NUMS[i]);
    steps.push({ i, j, hit: j !== undefined && j !== i, bad: j === i });
    if (j !== undefined) return steps;
    seen.set(NUMS[i], i);
  }
  return steps;
}

/** `pace` is seconds per step. */
export const runs: Record<Run, { steps: Step[]; pace: number }> = {
  nested: { steps: nested(), pace: 0.13 },
  dict: { steps: dictionary(false), pace: 0.5 },
  bug: { steps: dictionary(true), pace: 0.6 },
};
