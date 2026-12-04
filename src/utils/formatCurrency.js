export const formatCurrency = (amount, currency = 'INR', compact = false) => {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0.00';
  
  if (compact && Math.abs(amount) >= 1000) {
    const formatter = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    });
    return formatter.format(amount);
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatPercentage = (val, includeSign = true) => {
  if (val === undefined || val === null || isNaN(val)) return '0%';
  const sign = includeSign && val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
};
