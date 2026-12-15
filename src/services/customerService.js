import api from './api';

export const getCustomerStatusBadge = (status) => {
  const key = String(status || 'active').toLowerCase().trim();
  switch (key) {
    case 'active':
      return { variant: 'success', label: 'Active' };
    case 'pending':
      return { variant: 'warning', label: 'Pending' };
    case 'on_hold':
    case 'on hold':
      return { variant: 'warning', label: 'On Hold' };
    case 'inactive':
      return { variant: 'neutral', label: 'Inactive' };
    default:
      return { variant: 'neutral', label: status || 'Unknown' };
  }
};

export const normalizeCustomerFromBackend = (c) => {
  if (!c) return null;
  const rawId = c.id;
  const hasId = rawId !== undefined && rawId !== null && rawId !== '';
  const idStr = hasId ? (String(rawId).startsWith('CUST-') ? rawId : `CUST-${rawId}`) : `CUST-${Date.now()}`;

  return {
    ...c,
    id: idStr,
    rawId: rawId,
    name: c.name || '',
    contactPerson: c.contactPerson || '',
    email: c.email || '',
    phone: c.phone || '',
    location: c.location || '',
    industry: c.industry || '',
    plan: c.plan || 'Enterprise Tier',
    mrr: Number(c.mrr) || 0,
    spent: Number(c.spent) || 0,
    status: c.status || 'active',
    joinDate: c.joinDate
      ? String(c.joinDate).split('T')[0]
      : new Date().toISOString().split('T')[0],
  };
};

export const normalizeCustomerToBackend = (data) => {
  return {
    name: data.name?.trim() || '',
    contactPerson: data.contactPerson?.trim() || '',
    email: data.email?.trim() || '',
    phone: data.phone?.trim() || '',
    location: data.location?.trim() || '',
    industry: data.industry?.trim() || '',
    plan: data.plan || 'Enterprise Tier',
    mrr: Number(data.mrr) || 0,
    spent: Number(data.spent) || 0,
    status: data.status || 'active',
  };
};

export const customerService = {
  getCustomers: async () => {
    const res = await api.get('/api/customers/');
    const items = Array.isArray(res) ? res : res?.customers || res?.data || [];
    return items.map(normalizeCustomerFromBackend);
  },

  getCustomerById: async (id) => {
    const rawId = String(id).replace('CUST-', '');
    const res = await api.get(`/api/customers/${rawId}`);
    const item = res?.customer || res;
    return normalizeCustomerFromBackend(item);
  },

  createCustomer: async (data) => {
    const payload = normalizeCustomerToBackend(data);
    const res = await api.post('/api/customers/', payload);
    const created = res?.customer || res;
    return normalizeCustomerFromBackend(created);
  },

  updateCustomer: async (id, data) => {
    const rawId = String(id).replace('CUST-', '');
    const payload = normalizeCustomerToBackend(data);
    const res = await api.put(`/api/customers/${rawId}`, payload);
    const updated = res?.customer || res;
    return normalizeCustomerFromBackend(updated);
  },

  deleteCustomer: async (id) => {
    const rawId = String(id).replace('CUST-', '');
    return await api.delete(`/api/customers/${rawId}`);
  },
};

export default customerService;
