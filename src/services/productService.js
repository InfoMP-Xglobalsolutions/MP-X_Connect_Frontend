import api from './api';
import { normalizeCatalogStatus } from '../utils/catalogStatus';

export const normalizeProductStatus = normalizeCatalogStatus;

export const normalizeProductFromBackend = (p) => {
  if (!p) return null;
  const rawId = p.id;
  const idStr = rawId
    ? (String(rawId).startsWith('PRD-') ? rawId : `PRD-${rawId}`)
    : `PRD-${Date.now()}`;

  const value = Number(p.value !== undefined ? p.value : p.price) || 0;

  return {
    ...p,
    id: idStr,
    rawId: rawId,
    type: p.type || 'Product',
    name: p.name || '',
    code: p.code || p.sku || '',
    sku: p.code || p.sku || '',
    client: p.client || '',
    clientId: p.client_id || null,
    category: p.category || (p.type === 'Service' ? 'Software Development' : 'Web Application'),
    value: value,
    price: value,
    status: normalizeProductStatus(p.status),
    description: p.description || '',
    createdAt: p.created_at || '',
  };
};

export const normalizeProductToBackend = (data) => {
  const value = Number(data.value !== undefined ? data.value : (data.price !== undefined ? data.price : 0)) || 0;

  return {
    type: data.type || 'Product',
    name: data.name?.trim() || '',
    client: data.client?.trim() || '',
    client_id: data.clientId || data.client_id || null,
    category: data.category?.trim() || '',
    value: value,
    status: normalizeProductStatus(data.status),
    description: data.description?.trim() || '',
  };
};

export const productService = {
  getProducts: async () => {
    const res = await api.get('/api/products/');
    const items = Array.isArray(res) ? res : res?.products || res?.data || [];
    return items
      .filter((p) => (p.type || '').toLowerCase() !== 'service')
      .map(normalizeProductFromBackend);
  },

  getProductById: async (id) => {
    const rawId = String(id).replace('PRD-', '');
    const res = await api.get(`/api/products/${rawId}`);
    const item = res?.product || res;
    return normalizeProductFromBackend(item);
  },

  createProduct: async (data) => {
    const payload = normalizeProductToBackend({ ...data, type: 'Product' });
    const res = await api.post('/api/products/', payload);
    const created = res?.product || res;
    return normalizeProductFromBackend(created);
  },

  updateProduct: async (id, data) => {
    const rawId = String(id).replace('PRD-', '');
    const payload = normalizeProductToBackend({ ...data, type: data.type || 'Product' });
    const res = await api.put(`/api/products/${rawId}`, payload);
    const updated = res?.product || res;
    return normalizeProductFromBackend(updated);
  },

  deleteProduct: async (id) => {
    const rawId = String(id).replace('PRD-', '');
    return await api.delete(`/api/products/${rawId}`);
  },

  adjustStock: async (id, delta) => {
    const rawId = String(id).replace('PRD-', '');
    const current = await productService.getProductById(id);
    const newStock = Math.max(0, (current.stock || 0) + delta);
    const updated = await productService.updateProduct(rawId, {
      ...current,
      stock: newStock,
      status: newStock === 0 ? 'out_of_stock' : (newStock <= (current.lowStockThreshold || 10) ? 'low_stock' : 'in_stock'),
    });
    return updated;
  },
};

export default productService;
