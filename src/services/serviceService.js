import api from './api';
import { normalizeCatalogStatus } from '../utils/catalogStatus';

export const normalizeServiceStatus = normalizeCatalogStatus;

export const normalizeServiceFromBackend = (s) => {
  if (!s) return null;
  const rawId = s.id;
  const idStr = rawId
    ? (String(rawId).startsWith('SVC-') ? rawId : (String(rawId).startsWith('PRD-') ? String(rawId).replace('PRD-', 'SVC-') : `SVC-${rawId}`))
    : `SVC-${Date.now()}`;

  const value = Number(s.value !== undefined ? s.value : s.price) || 0;

  return {
    ...s,
    id: idStr,
    rawId: rawId,
    type: 'Service',
    name: s.name || '',
    code: s.code || s.sku || '',
    sku: s.code || s.sku || '',
    client: s.client || '',
    clientId: s.client_id || null,
    category: s.category || 'Software Development',
    value: value,
    price: value,
    status: normalizeServiceStatus(s.status),
    description: s.description || '',
    createdAt: s.created_at || '',
  };
};

export const normalizeServiceToBackend = (data) => {
  const value = Number(data.value !== undefined ? data.value : (data.price !== undefined ? data.price : 0)) || 0;

  return {
    name: data.name?.trim() || '',
    client: data.client?.trim() || '',
    client_id: data.clientId || data.client_id || null,
    category: data.category?.trim() || 'Software Development',
    value: value,
    status: normalizeServiceStatus(data.status),
    description: data.description?.trim() || '',
  };
};

export const serviceService = {
  getServices: async () => {
    const res = await api.get('/api/services/');
    const items = Array.isArray(res) ? res : res?.services || res?.data || [];
    return items.map(normalizeServiceFromBackend);
  },

  getServiceById: async (id) => {
    const rawId = String(id).replace('SVC-', '').replace('PRD-', '');
    const res = await api.get(`/api/services/${rawId}`);
    const item = res?.service || res;
    return normalizeServiceFromBackend(item);
  },

  createService: async (data) => {
    const payload = normalizeServiceToBackend(data);
    const res = await api.post('/api/services/', payload);
    const created = res?.service || res;
    return normalizeServiceFromBackend(created);
  },

  updateService: async (id, data) => {
    const rawId = String(id).replace('SVC-', '').replace('PRD-', '');
    const payload = normalizeServiceToBackend(data);
    const res = await api.put(`/api/services/${rawId}`, payload);
    const updated = res?.service || res;
    return normalizeServiceFromBackend(updated);
  },

  deleteService: async (id) => {
    const rawId = String(id).replace('SVC-', '').replace('PRD-', '');
    return await api.delete(`/api/services/${rawId}`);
  },
};

export default serviceService;
