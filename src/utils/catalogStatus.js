/**
 * Normalize product/service availability status strings to 'Active' or 'Inactive'.
 */
export const normalizeCatalogStatus = (status) => {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'inactive' || s === 'planning' || s === 'on hold' || s === 'onhold' || s === 'on-hold') {
    return 'Inactive';
  }
  return 'Active';
};
