import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import StockStatus from '../../components/products/StockStatus';
import InventoryTable from '../../components/products/InventoryTable';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { FileBarChart, Package } from '@/icons/pageIcons';
import { setProducts, updateProduct } from '../../store/slices/productSlice';
import { productService } from '../../services/productService';

export const Inventory = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.products);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    if (!products || products.length === 0) {
      fetchedRef.current = true;
      productService
        .getProducts()
        .then((data) => dispatch(setProducts(data)))
        .catch((err) => console.error('Failed to load products in inventory:', err));
    }
  }, [dispatch]);

  const handleAdjustStock = async (id, adj) => {
    try {
      const updated = await productService.adjustStock(id, adj);
      dispatch(updateProduct(updated));
    } catch (err) {
      console.error('Failed to adjust stock:', err);
      alert(err.message || 'Failed to adjust stock');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesStatus = filterStatus === 'All' || p.status === filterStatus;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Inventory Logistics & Stock Control
          </h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            icon={FileBarChart}
            onClick={() => navigate('/products/reports')}
          >
            Product Reports
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Package}
            onClick={() => navigate('/products')}
          >
            Product Catalog
          </Button>
        </div>
      </div>

      <StockStatus products={products} />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Filter inventory by SKU or product..."
          className="max-w-xs"
        />
        <div className="w-44">
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={['All', 'in_stock', 'low_stock', 'out_of_stock']}
          />
        </div>
      </div>

      <InventoryTable
        products={filteredProducts}
        onAdjustStock={handleAdjustStock}
      />
    </div>
  );
};

export default Inventory;
