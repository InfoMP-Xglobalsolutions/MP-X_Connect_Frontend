import { createSlice } from '@reduxjs/toolkit';
import { normalizeCatalogStatus as normalizeProductStatus } from '../../utils/catalogStatus';

const productSlice = createSlice({
  name: 'products',
  initialState: {
    products: [],
    selectedProduct: null,
    searchQuery: '',
    filterType: 'All',
    filterCategory: 'All',
    filterStatus: 'All',
    loading: false,
    error: null,
  },
  reducers: {
    setProducts: (state, action) => {
      state.products = (action.payload || []).map((p) => ({
        ...p,
        status: normalizeProductStatus(p.status),
      }));
      state.loading = false;
      state.error = null;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    addProduct: (state, action) => {
      const payload = action.payload;
      const rawId = payload.rawId || payload.id;
      const idStr = payload.id
        ? (String(payload.id).startsWith('PRD-') ? payload.id : `PRD-${payload.id}`)
        : `PRD-${rawId || Math.floor(100 + Math.random() * 900)}`;

      const value = Number(payload.value !== undefined ? payload.value : payload.price) || 0;

      const newProduct = {
        ...payload,
        id: idStr,
        rawId: rawId,
        type: payload.type || 'Product',
        name: payload.name || '',
        code: payload.code || payload.sku || '',
        sku: payload.code || payload.sku || '',
        client: payload.client || '',
        clientId: payload.clientId || payload.client_id || null,
        category: payload.category || 'Web Application',
        value,
        price: value,
        status: normalizeProductStatus(payload.status),
        description: payload.description || '',
        createdAt: payload.created_at || payload.createdAt || new Date().toISOString(),
      };

      const exists = state.products.some(
        (p) =>
          p.id === newProduct.id ||
          (p.rawId && newProduct.rawId && String(p.rawId) === String(newProduct.rawId)) ||
          (p.code && newProduct.code && p.code.toLowerCase() === newProduct.code.toLowerCase())
      );

      if (!exists) {
        state.products.unshift(newProduct);
      }
    },
    updateProduct: (state, action) => {
      const payload = action.payload;
      const targetRaw = payload.rawId || String(payload.id).replace('PRD-', '');
      const index = state.products.findIndex(
        (p) =>
          p.id === payload.id ||
          (p.rawId && String(p.rawId) === String(targetRaw)) ||
          String(p.id).replace('PRD-', '') === String(targetRaw)
      );

      if (index !== -1) {
        const value = Number(payload.value !== undefined ? payload.value : payload.price) ?? state.products[index].value;

        state.products[index] = {
          ...state.products[index],
          ...payload,
          value,
          price: value,
          type: payload.type || state.products[index].type,
          client: payload.client || state.products[index].client,
          category: payload.category || state.products[index].category,
          status: payload.status !== undefined ? normalizeProductStatus(payload.status) : normalizeProductStatus(state.products[index].status),
          description: payload.description !== undefined ? payload.description : state.products[index].description,
        };
      }
    },
    deleteProduct: (state, action) => {
      const targetStr = String(action.payload);
      const targetRaw = targetStr.replace('PRD-', '');
      state.products = state.products.filter(
        (p) =>
          String(p.id) !== targetStr &&
          String(p.id).replace('PRD-', '') !== targetRaw &&
          String(p.rawId) !== targetRaw
      );
    },
    setSelectedProduct: (state, action) => {
      state.selectedProduct = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterType: (state, action) => {
      state.filterType = action.payload;
    },
    setFilterCategory: (state, action) => {
      state.filterCategory = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
    setFilterStockStatus: (state, action) => {
      state.filterStatus = action.payload;
    },
  },
});

export const {
  setProducts,
  setLoading,
  setError,
  addProduct,
  updateProduct,
  deleteProduct,
  setSelectedProduct,
  setSearchQuery,
  setFilterType,
  setFilterCategory,
  setFilterStatus,
  setFilterStockStatus,
} = productSlice.actions;

export default productSlice.reducer;
