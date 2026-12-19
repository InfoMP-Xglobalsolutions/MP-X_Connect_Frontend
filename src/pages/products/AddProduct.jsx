import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Menu } from '@/icons/pageIcons';
import ProductForm from '../../components/products/ProductForm';
import { addProduct } from '../../store/slices/productSlice';
import { productService } from '../../services/productService';
import { useSidebar } from '../../context/SidebarContext';

export const AddProduct = () => {
  const { toggleMobileMenu } = useSidebar();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCreate = async (data) => {
    setIsLoading(true);
    setError(null);
    try {
      const created = await productService.createProduct(data);
      dispatch(addProduct(created));
      navigate('/products');
    } catch (err) {
      console.error('Failed to create product:', err);
      setError(err.message || 'Failed to create product');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 animate-fade-in pb-12">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Add Product
          </h1>
        </div>
        <button
          type="button"
          onClick={toggleMobileMenu}
          className="lg:hidden p-2 -mr-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      <ProductForm
        onSubmit={handleCreate}
        onCancel={() => navigate('/products')}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AddProduct;
