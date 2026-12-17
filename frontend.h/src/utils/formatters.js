/**
 * Formatting helpers for SOLARSCOPE telemetry, energy, and financial metrics.
 */

let activeCurrency = 'INR';

export function setActiveCurrency(code) {
  if (code === 'INR' || code === 'USD') {
    activeCurrency = code;
  }
}

export function getActiveCurrency() {
  return activeCurrency;
}

export function formatCurrency(
  value,
  { decimals = 0, compact = false, currency, asciiSafe = false } = {}
) {
  const curr = currency || activeCurrency || 'INR';
  const symbol = curr === 'INR' ? (asciiSafe ? 'Rs. ' : '₹') : '$';

  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return `${symbol}0`;
  }
  const num = Number(value);

  if (compact) {
    if (curr === 'INR') {
      if (Math.abs(num) >= 10000000) {
        return `${symbol}${(num / 10000000).toFixed(2)} Cr`;
      }
      if (Math.abs(num) >= 100000) {
        return `${symbol}${(num / 100000).toFixed(2)} L`;
      }
      if (Math.abs(num) >= 10000) {
        return `${symbol}${(num / 1000).toFixed(1)}k`;
      }
    } else {
      if (Math.abs(num) >= 1000000) {
        return `${symbol}${(num / 1000000).toFixed(2)}M`;
      }
      if (Math.abs(num) >= 100000) {
        return `${symbol}${(num / 1000).toFixed(1)}k`;
      }
    }
  }

  if (asciiSafe && curr === 'INR') {
    return `Rs. ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num)}`;
  }

  return new Intl.NumberFormat(curr === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: curr,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  return new Intl.NumberFormat(activeCurrency === 'INR' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(value));
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0%';
  }
  return `${Number(value).toFixed(decimals)}%`;
}

export function formatEnergy(kwh) {
  const num = Number(kwh) || 0;
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(2)} GWh`;
  }
  if (num >= 10000) {
    return `${(num / 1000).toFixed(1)} MWh`;
  }
  return `${formatNumber(num, 0)} kWh`;
}

export function formatCoords(lat, lng) {
  if (lat === undefined || lng === undefined) return '—';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}
