import type { LithophaneEstimate } from './types';

/** Parámetros de precio: se leen de printing_calculator_settings (mismos que la calculadora 3D) */
export interface LithophanePricingConfig {
  filamentCostPerKg: number;
  electricityCostPerKwh: number;
  machineCostPerHour: number;
  errorMarginPercent: number;
  profitMultiplier: number;
  minimumPrice: number;
  baseFee: number;        // diseño / preparación
  colorSurcharge: number; // multiplicador extra para litofanías a color (cambios de filamento)
  allowCustomerDownload: boolean;
}

export const DEFAULT_PRICING: LithophanePricingConfig = {
  filamentCostPerKg: 22,
  electricityCostPerKwh: 0.25,
  machineCostPerHour: 0.03,
  errorMarginPercent: 20,
  profitMultiplier: 3,
  minimumPrice: 15,
  baseFee: 6,
  colorSurcharge: 1.35,
  allowCustomerDownload: false,
};

const num = (v: unknown, d: number) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : d;
};

export function pricingFromSettings(rows: { setting_key: string; setting_value: unknown }[] | null | undefined): LithophanePricingConfig {
  const get = (k: string) => rows?.find((r) => r.setting_key === k)?.setting_value;
  const costs = (get('filament_costs') as Record<string, number> | undefined) || {};
  const lifespan = Math.max(1, num(get('printer_lifespan_hours'), 4320));
  const parts = num(get('replacement_parts_cost'), 110);
  const allow = get('lithophane_allow_customer_download');
  return {
    filamentCostPerKg: num(costs['PLA'], DEFAULT_PRICING.filamentCostPerKg),
    electricityCostPerKwh: num(get('electricity_cost_per_kwh'), DEFAULT_PRICING.electricityCostPerKwh),
    machineCostPerHour: parts / lifespan,
    errorMarginPercent: num(get('error_margin_percentage'), DEFAULT_PRICING.errorMarginPercent),
    profitMultiplier: Math.max(1, num(get('lithophane_profit_multiplier'), num(get('profit_multiplier_retail'), DEFAULT_PRICING.profitMultiplier))),
    minimumPrice: num(get('lithophane_minimum_price'), DEFAULT_PRICING.minimumPrice),
    baseFee: num(get('lithophane_base_fee'), DEFAULT_PRICING.baseFee),
    colorSurcharge: Math.max(1, num(get('lithophane_color_multiplier'), DEFAULT_PRICING.colorSurcharge)),
    allowCustomerDownload: allow === true || String(allow) === 'true',
  };
}

export interface LithophanePriceBreakdown {
  material: number;
  energy: number;
  machine: number;
  margin: number;
  baseFee: number;
  profit: number;
  total: number;
  minimumApplied: boolean;
}

export function priceLithophane(est: LithophaneEstimate, cfg: LithophanePricingConfig, isColor: boolean, quantity = 1): LithophanePriceBreakdown {
  const material = (est.weightG / 1000) * cfg.filamentCostPerKg;
  const energy = est.energyKwh * cfg.electricityCostPerKwh;
  const machine = est.printHours * cfg.machineCostPerHour;
  const base = material + energy + machine;
  const margin = base * (cfg.errorMarginPercent / 100);
  const cost = (base + margin) * (isColor ? cfg.colorSurcharge : 1);
  const withProfit = cost * cfg.profitMultiplier + cfg.baseFee;
  const unit = Math.max(cfg.minimumPrice, withProfit);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return {
    material: r2(material * quantity),
    energy: r2(energy * quantity),
    machine: r2(machine * quantity),
    margin: r2(margin * quantity),
    baseFee: r2(cfg.baseFee * quantity),
    profit: r2((withProfit - cost - cfg.baseFee) * quantity),
    total: r2(unit * quantity),
    minimumApplied: withProfit < cfg.minimumPrice,
  };
}
