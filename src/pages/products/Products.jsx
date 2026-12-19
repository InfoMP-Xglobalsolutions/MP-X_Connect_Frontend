import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import ProductFilters from '../../components/products/ProductFilters';
import ProductCard from '../../components/products/ProductCard';
import ProductTable from '../../components/products/ProductTable';
import ProductForm from '../../components/products/ProductForm';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Package, Loader2, Building2, Calendar, IndianRupee, Tag, Menu, Plus } from '@/icons/pageIcons';
import {
  setProducts,
  setLoading,
  setError,
  addProduct,
  updateProduct,
  deleteProduct,
  setFilterCategory,
  setFilterStatus,
  setSearchQuery,
} from '../../store/slices/productSlice';
import { productService } from '../../services/productService';
import { downloadCSV } from '../../utils/helpers';
import { formatCurrency } from '../../utils/formatCurrency';
import { usePagination } from '../../hooks/usePagination';
import { useSidebar } from '../../context/SidebarContext';
import PageSkeleton from '../../components/common/PageSkeleton';

export const Products = () => {
  const { toggleMobileMenu } = useSidebar();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { products, filterCategory, filterStatus, searchQuery, loading } = useSelector((state) => state.products);

  const [viewMode, setViewMode] = useState('table');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      dispatch(setLoading(true));
      const data = await productService.getProducts();
      dispatch(setProducts(data));
    } catch (err) {
      console.error('Failed to load products:', err);
      dispatch(setError(err.message || 'Failed to load products'));
    }
  };

  const filteredProducts = products.filter((prod) => {
    const isProduct = (prod.type || 'Product').toLowerCase() !== 'service';
    if (!isProduct) return false;

    const matchesCategory =
      !filterCategory || filterCategory === 'All' || filterCategory === 'All Categories' || prod.category === filterCategory;
    const matchesStatus =
      !filterStatus || filterStatus === 'All' || filterStatus === 'All Statuses' || prod.status === filterStatus;

    const q = (searchQuery || '').toLowerCase();
    const matchesSearch =
      !q ||
      (prod.name && prod.name.toLowerCase().includes(q)) ||
      (prod.code && prod.code.toLowerCase().includes(q)) ||
      (prod.sku && prod.sku.toLowerCase().includes(q)) ||
      (prod.client && prod.client.toLowerCase().includes(q)) ||
      (prod.category && prod.category.toLowerCase().includes(q)) ||
      (prod.description && prod.description.toLowerCase().includes(q));

    return matchesCategory && matchesStatus && matchesSearch;
  });

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredProducts, 10);

  // Reset pagination to page 1 whenever search, category, or status filter changes
  useEffect(() => {
    goToPage(1);
  }, [searchQuery, filterCategory, filterStatus]);

  const handleCreate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const created = await productService.createProduct(data);
      dispatch(addProduct(created));
      setIsAddModalOpen(false);
    } catch (err) {
      console.error('Failed to create product:', err);
      setFormError(err.message || 'Failed to create product');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const targetId = editingProduct?.rawId || editingProduct?.id || data.id;
      const updated = await productService.updateProduct(targetId, data);
      dispatch(updateProduct(updated));
      setEditingProduct(null);
    } catch (err) {
      console.error('Failed to update product:', err);
      setFormError(err.message || 'Failed to update product');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deletingProduct) {
      setIsSubmitting(true);
      try {
        const targetId = deletingProduct.rawId || deletingProduct.id;
        await productService.deleteProduct(targetId);
        dispatch(deleteProduct(deletingProduct.id));
        setDeletingProduct(null);
      } catch (err) {
        console.error('Failed to delete product:', err);
        alert(err.message || 'Failed to delete product');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleExport = () => {
    const exportData = filteredProducts.map((p) => ({
      Code: p.code || p.sku || '',
      Type: 'Product',
      Name: p.name,
      Client: p.client || '',
      Category: p.category || '',
      Value: p.value !== undefined ? p.value : p.price,
      Status: p.status || '',
      Description: p.description || '',
      CreatedAt: p.createdAt || '',
    }));
    downloadCSV(exportData, 'mpx-products.csv');
  };

  const getStatusBadgeVariant = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'active') return 'success';
    if (s === 'inactive') return 'neutral';
    return 'default';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return !isNaN(d.getTime())
        ? d.toLocaleDateString('en-US', {  timeZone: 'Asia/Kolkata',year: 'numeric', month: 'short', day: 'numeric' })
        : String(dateStr);
    } catch {
      return String(dateStr);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              Products
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Product
          </Button>
        </div>
      </div>

      <ProductFilters
        searchQuery={searchQuery}
        onSearchChange={(val) => dispatch(setSearchQuery(val))}
        categoryFilter={filterCategory}
        onCategoryFilterChange={(val) => dispatch(setFilterCategory(val))}
        statusFilter={filterStatus}
        onStatusFilterChange={(val) => dispatch(setFilterStatus(val))}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onExport={handleExport}
      />

      {loading && products.length === 0 ? (
        <PageSkeleton type="grid" />
      ) : paginatedData.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Try changing your search keywords or filter criteria."
          actionLabel="Add Product"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : viewMode === 'grid' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedData.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onView={(p) => setViewingProduct(p)}
                onEdit={(p) => setEditingProduct(p)}
                onDelete={(id) => setDeletingProduct(products.find((item) => item.id === id))}
              />
            ))}
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm overflow-hidden">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={goToPage}
              className="border-t-0"
            />
          </div>
        </div>
      ) : (
        <ProductTable
          products={paginatedData}
          onView={(p) => setViewingProduct(p)}
          onEdit={(p) => setEditingProduct(p)}
          onDelete={(id) => setDeletingProduct(products.find((item) => item.id === id))}
          pagination={
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={goToPage}
            />
          }
        />
      )}

      {/* Add Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setFormError(null);
        }}
        title="Add Product"
        subtitle="Create a new software product deliverable"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <ProductForm
          onSubmit={handleCreate}
          onCancel={() => {
            setIsAddModalOpen(false);
            setFormError(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={!!editingProduct}
        onClose={() => {
          setEditingProduct(null);
          setFormError(null);
        }}
        title="Edit Product"
        subtitle={`Updating code ${editingProduct?.code || editingProduct?.sku}`}
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <ProductForm
          initialData={editingProduct}
          onSubmit={handleUpdate}
          onCancel={() => {
            setEditingProduct(null);
            setFormError(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={!!viewingProduct}
        onClose={() => setViewingProduct(null)}
        title={viewingProduct?.name || 'Product Details'}
        subtitle="Product Specification"
        showCloseButton={false}
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        {viewingProduct && (
          <div className="space-y-5 text-sm">
            {/* Header info card */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Product Code
                </span>
                <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                  {viewingProduct.code || viewingProduct.sku || '-'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="primary"
                  size="md"
                >
                  Product
                </Badge>
                <Badge
                  variant={getStatusBadgeVariant(viewingProduct.status)}
                  size="md"
                  dot
                >
                  {viewingProduct.status === 'Inactive' ? 'Inactive' : 'Active'}
                </Badge>
              </div>
            </div>

            {/* Product Attributes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-slate-400" /> Product Name
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                  {viewingProduct.name || '-'}
                </p>
              </div>

              {/* Client */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" /> Client
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {viewingProduct.client || 'N/A'}
                </p>
              </div>

              {/* Category */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-400" /> Category
                </span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {viewingProduct.category || '-'}
                </p>
              </div>

              {/* Project Value */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-slate-400" /> Project Value
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-base">
                  {formatCurrency(viewingProduct.value !== undefined ? viewingProduct.value : viewingProduct.price)}
                </p>
              </div>

              {/* Date Logged */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date Logged
                </span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDate(viewingProduct.createdAt || viewingProduct.created_at)}
                </p>
              </div>
            </div>

            {/* Description / Engagement Scope */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Description / Engagement Scope
              </span>
              <p className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap text-xs">
                {viewingProduct.description || 'No description provided.'}
              </p>
            </div>

            {/* Footer with only one Close button */}
            <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setViewingProduct(null)}
                className="px-5"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deletingProduct?.name}" (${deletingProduct?.code || deletingProduct?.sku})? This record will be permanently removed.`}
      />
    </div>
  );
};

export default Products;
