import { type FlowCardPlusConfig } from "@acenuke-cards/shared/types";

const newFlowRateMapRange = (
  value: number,
  minOut: number,
  maxOut: number,
  minIn: number,
  maxIn: number
): number => {
  if (value > maxIn) return maxOut;
  return ((value - minIn) * (maxOut - minOut)) / (maxIn - minIn) + minOut;
};

const newFlowRate = (config: FlowCardPlusConfig, value: number): number => {
  const maxPower = config.max_expected_power;
  const minPower = config.min_expected_power;
  const maxRate = config.max_flow_rate;
  const minRate = config.min_flow_rate;
  return newFlowRateMapRange(value, maxRate, minRate, minPower, maxPower);
};

const oldFlowRate = (config: FlowCardPlusConfig, value: number, total: number): number => {
  const min = config.min_flow_rate;
  const max = config.max_flow_rate;
  const denominator = total > 0 ? total : value > 0 ? value : 1;
  const ratio = value / denominator;
  return max - ratio * (max - min);
};

export const computeFlowRate = (
  config: FlowCardPlusConfig,
  value: number,
  total: number
): number => {
  const isNewFlowRateModel = config.use_new_flow_rate_model ?? true;
  const result = isNewFlowRateModel
    ? newFlowRate(config, value)
    : oldFlowRate(config, value, total);
  if (!Number.isFinite(result)) {
    return config.max_flow_rate;
  }
  // Quantize duration to nearest 0.5s to prevent minor fluctuations from resetting SMIL animations
  return Math.round(result * 2) / 2;
};

/**
 * Resolve an individual's animation duration from its `calculate_flow_rate` setting.
 * - a number forces that fixed duration (seconds)
 * - `false` uses the legacy fixed duration of 1.66s
 * - `true` or unset uses the calculated duration (`value`)
 */
export const computeIndividualFlowRate = (entry?: boolean | number, value?: number): number => {
  if (typeof entry === "number") {
    return entry;
  }
  if (entry !== false && value) {
    return value;
  }
  return 1.66;
};

/**
 * Compute a perceptually proportional animation duration for an individual device bubble.
 *
 * Uses a sqrt-based scale relative to the total individual consumption so that
 * differences between devices (e.g., 10W vs 125W) are visually distinguishable.
 *
 * Higher power → lower duration → faster bubble.
 *
 * @param watts        - Current power draw of the device in watts
 * @param totalWatts   - Sum of all visible individual device power draws in watts
 * @param minDur       - Fastest animation duration in seconds (default: 0.5s)
 * @param maxDur       - Slowest animation duration in seconds (default: 6.0s)
 */
export const computeIndividualFlowRateFromPower = (
  watts: number,
  totalWatts: number,
  minDur = 0.5,
  maxDur = 6.0
): number => {
  if (!watts || watts <= 0 || !totalWatts || totalWatts <= 0) {
    return maxDur;
  }
  // Ratio of this device's power to total (0..1)
  const ratio = Math.min(watts / totalWatts, 1);
  // Apply sqrt scale: gives more visual spread at low-power end
  // ratio=0.01 (1%) → sqrt=0.1 → dur=6.0-0.1*5.5=5.45s (slow)
  // ratio=0.25 (25%) → sqrt=0.5 → dur=6.0-0.5*5.5=3.25s (moderate)
  // ratio=1.00 (100%) → sqrt=1.0 → dur=6.0-1.0*5.5=0.5s (fast)
  const sqrtRatio = Math.sqrt(ratio);
  const dur = maxDur - sqrtRatio * (maxDur - minDur);
  // Quantize to nearest 0.5s to prevent SMIL animation restarts on minor fluctuations
  return Math.round(dur * 2) / 2;
};
