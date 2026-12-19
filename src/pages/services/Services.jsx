import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import ServiceFilters from '../../components/services/ServiceFilters';
import ServiceCard from '../../components/services/ServiceCard';
import ServiceTable from '../../components/services/ServiceTable';
import ServiceForm from '../../components/services/ServiceForm';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Wrench, Loader2, Building2, Calendar, IndianRupee, Tag, Menu, Plus } from '@/icons/pageIcons';
import {
  setServices,
  setLoading,
  setError,
  addService,
  updateService,
  deleteService,
  setFilterCategory,
  setFilterStatus,
  setSearchQuery,
} from '../../store/slices/serviceSlice';
import { serviceService } from '../../services/serviceService';
import { downloadCSV } from '../../utils/helpers';
import { formatCurrency } from '../../utils/formatCurrency';
import { usePagination } from '../../hooks/usePagination';
import { useSidebar } from '../../context/SidebarContext';
import PageSkeleton from '../../components/common/PageSkeleton';

export const Services = () => {
  const { toggleMobileMenu } = useSidebar();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { services, filterCategory, filterStatus, searchQuery, loading } = useSelector((state) => state.services);

  const [viewMode, setViewMode] = useState('table');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [viewingService, setViewingService] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      dispatch(setLoading(true));
      const data = await serviceService.getServices();
      dispatch(setServices(data));
    } catch (err) {
      console.error('Failed to load services:', err);
      dispatch(setError(err.message || 'Failed to load services'));
    }
  };

  const filteredServices = services.filter((svc) => {
    const matchesCategory =
      !filterCategory || filterCategory === 'All' || filterCategory === 'All Categories' || svc.category === filterCategory;
    const matchesStatus =
      !filterStatus || filterStatus === 'All' || filterStatus === 'All Statuses' || svc.status === filterStatus;

    const q = (searchQuery || '').toLowerCase();
    const matchesSearch =
      !q ||
      (svc.name && svc.name.toLowerCase().includes(q)) ||
      (svc.code && svc.code.toLowerCase().includes(q)) ||
      (svc.sku && svc.sku.toLowerCase().includes(q)) ||
      (svc.client && svc.client.toLowerCase().includes(q)) ||
      (svc.category && svc.category.toLowerCase().includes(q)) ||
      (svc.description && svc.description.toLowerCase().includes(q));

    return matchesCategory && matchesStatus && matchesSearch;
  });

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredServices, 10);

  // Reset pagination to page 1 whenever search, category, or status filter changes
  useEffect(() => {
    goToPage(1);
  }, [searchQuery, filterCategory, filterStatus]);

  const handleCreate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const created = await serviceService.createService(data);
      dispatch(addService(created));
      setIsAddModalOpen(false);
    } catch (err) {
      console.error('Failed to create service:', err);
      setFormError(err.message || 'Failed to create service');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const targetId = editingService?.rawId || editingService?.id || data.id;
      const updated = await serviceService.updateService(targetId, data);
      dispatch(updateService(updated));
      setEditingService(null);
    } catch (err) {
      console.error('Failed to update service:', err);
      setFormError(err.message || 'Failed to update service');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deletingService) {
      setIsSubmitting(true);
      try {
        const targetId = deletingService.rawId || deletingService.id;
        await serviceService.deleteService(targetId);
        dispatch(deleteService(deletingService.id));
        setDeletingService(null);
      } catch (err) {
        console.error('Failed to delete service:', err);
        alert(err.message || 'Failed to delete service');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleExport = () => {
    const exportData = filteredServices.map((s) => ({
      Code: s.code || s.sku || '',
      Type: 'Service',
      Name: s.name,
      Client: s.client || '',
      Category: s.category || '',
      Value: s.value !== undefined ? s.value : s.price,
      Status: s.status || '',
      Description: s.description || '',
      CreatedAt: s.createdAt || '',
    }));
    downloadCSV(exportData, 'mpx-services.csv');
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
              Services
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
            Add Service
          </Button>
        </div>
      </div>

      <ServiceFilters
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

      {loading && services.length === 0 ? (
        <PageSkeleton type="grid" />
      ) : paginatedData.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No services found"
          description="Try changing your search keywords or filter criteria."
          actionLabel="Add Service"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : viewMode === 'grid' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedData.map((svc) => (
              <ServiceCard
                key={svc.id}
                service={svc}
                onView={(s) => setViewingService(s)}
                onEdit={(s) => setEditingService(s)}
                onDelete={(id) => setDeletingService(services.find((item) => item.id === id))}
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
        <ServiceTable
          services={paginatedData}
          onView={(s) => setViewingService(s)}
          onEdit={(s) => setEditingService(s)}
          onDelete={(id) => setDeletingService(services.find((item) => item.id === id))}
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
        title="Add Service"
        subtitle="Create a new client service engagement"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <ServiceForm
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
        isOpen={!!editingService}
        onClose={() => {
          setEditingService(null);
          setFormError(null);
        }}
        title="Edit Service"
        subtitle={`Updating code ${editingService?.code || editingService?.sku}`}
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <ServiceForm
          initialData={editingService}
          onSubmit={handleUpdate}
          onCancel={() => {
            setEditingService(null);
            setFormError(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={!!viewingService}
        onClose={() => setViewingService(null)}
        title={viewingService?.name || 'Service Details'}
        subtitle="Service Specification"
        showCloseButton={false}
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        {viewingService && (
          <div className="space-y-5 text-sm">
            {/* Header info card */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Service Code
                </span>
                <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                  {viewingService.code || viewingService.sku || '-'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant="info"
                  size="md"
                >
                  Service
                </Badge>
                <Badge
                  variant={getStatusBadgeVariant(viewingService.status)}
                  size="md"
                  dot
                >
                  {viewingService.status === 'Inactive' ? 'Inactive' : 'Active'}
                </Badge>
              </div>
            </div>

            {/* Service Attributes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Service Name */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-slate-400" /> Service Name
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                  {viewingService.name || '-'}
                </p>
              </div>

              {/* Client */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" /> Client
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {viewingService.client || 'N/A'}
                </p>
              </div>

              {/* Category */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-400" /> Category
                </span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {viewingService.category || '-'}
                </p>
              </div>

              {/* Service Value */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-slate-400" /> Service Value
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-base">
                  {formatCurrency(viewingService.value !== undefined ? viewingService.value : viewingService.price)}
                </p>
              </div>

              {/* Date Logged */}
              <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Date Logged
                </span>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDate(viewingService.createdAt || viewingService.created_at)}
                </p>
              </div>
            </div>

            {/* Description / Engagement Scope */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Description / Engagement Scope
              </span>
              <p className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap text-xs">
                {viewingService.description || 'No description provided.'}
              </p>
            </div>

            {/* Footer with only one Close button */}
            <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setViewingService(null)}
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
        isOpen={!!deletingService}
        onClose={() => setDeletingService(null)}
        onConfirm={handleDelete}
        title="Delete Service"
        message={`Are you sure you want to delete "${deletingService?.name}" (${deletingService?.code || deletingService?.sku})? This record will be permanently removed.`}
      />
    </div>
  );
};

export default Services;
