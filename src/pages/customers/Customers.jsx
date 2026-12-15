import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import CustomerFilters from '../../components/customers/CustomerFilters';
import CustomerTable from '../../components/customers/CustomerTable';
import CustomerCard from '../../components/customers/CustomerCard';
import CustomerForm from '../../components/customers/CustomerForm';
import CustomerProfile from '../../components/customers/CustomerProfile';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import { UserCheck, Plus, AlertCircle, RefreshCw } from 'lucide-react';
import {
  setCustomers,
  setLoading,
  setError,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  setFilterPlan,
  setFilterStatus,
  setSearchQuery,
} from '../../store/slices/customerSlice';
import { customerService } from '../../services/customerService';
import { downloadCSV } from '../../utils/helpers';
import { usePagination } from '../../hooks/usePagination';
import PageSkeleton from '../../components/common/PageSkeleton';
import Button from '../../components/common/Button';

export const Customers = () => {
  const dispatch = useDispatch();
  const { customers, filterPlan, filterStatus, searchQuery, loading, error } = useSelector((state) => state.customers);

  const [viewMode, setViewMode] = useState('table');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      dispatch(setLoading(true));
      const data = await customerService.getCustomers();
      dispatch(setCustomers(data));
    } catch (err) {
      console.error('Failed to load customers:', err);
      dispatch(setError(err.message || 'Failed to load clients'));
    }
  };

  const normalizedQuery = (searchQuery || '').trim().toLowerCase();

  const filteredCustomers = customers.filter((cust) => {
    const matchesPlan =
      filterPlan === 'All' || filterPlan === 'All Plans' || cust.plan === filterPlan;
    const matchesStatus =
      filterStatus === 'All' || filterStatus === 'All Statuses' || cust.status === filterStatus;
    const matchesSearch =
      !normalizedQuery ||
      (cust.name || '').toLowerCase().includes(normalizedQuery) ||
      (cust.contactPerson || '').toLowerCase().includes(normalizedQuery) ||
      (cust.email || '').toLowerCase().includes(normalizedQuery) ||
      (cust.industry || '').toLowerCase().includes(normalizedQuery) ||
      (cust.location || '').toLowerCase().includes(normalizedQuery);

    return matchesPlan && matchesStatus && matchesSearch;
  });

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredCustomers, 8);

  const handleCreate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const created = await customerService.createCustomer(data);
      dispatch(addCustomer(created));
      setIsAddModalOpen(false);
    } catch (err) {
      console.error('Failed to create customer:', err);
      setFormError(err.message || 'Failed to create client');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (data) => {
    setIsSubmitting(true);
    setFormError(null);
    try {
      const targetId = editingCustomer?.rawId || editingCustomer?.id || data.id;
      const updated = await customerService.updateCustomer(targetId, data);
      dispatch(updateCustomer(updated));
      setEditingCustomer(null);
    } catch (err) {
      console.error('Failed to update customer:', err);
      setFormError(err.message || 'Failed to update client');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deletingId) {
      setIsSubmitting(true);
      setDeleteError(null);
      try {
        await customerService.deleteCustomer(deletingId);
        dispatch(deleteCustomer(deletingId));
        setDeletingId(null);
      } catch (err) {
        console.error('Failed to delete customer:', err);
        setDeleteError(err.message || 'Failed to delete client');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleExport = () => {
    if (filteredCustomers.length === 0) return;
    const exportData = filteredCustomers.map((cust) => ({
      'Account / Company': cust.name || '',
      'Contact Person': cust.contactPerson || cust.contact_person || '',
      'Corporate Email': cust.email || '',
      'Phone': cust.phone || '',
      'Location': cust.location || '',
      'Subscription Tier': cust.plan || cust.tier || 'Standard',
      'Account Status': cust.status || 'Active',
      'Monthly MRR (₹)': Number(cust.mrr || 0),
      'Lifetime Spend (₹)': Number(cust.spent || cust.revenue || cust.contract_value || 0),
      'Industry / Vertical': cust.industry || '',
      'Client Since': cust.joinDate || '',
    }));
    downloadCSV(exportData, 'mpx-client-accounts.xlsx');
  };

  if (loading && customers.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Client Accounts & Relationships
          </h1>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => {
            setFormError(null);
            setIsAddModalOpen(true);
          }}
        >
          Add Client
        </Button>
      </div>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="xs" icon={RefreshCw} onClick={loadCustomers}>
            Retry
          </Button>
        </div>
      )}

      <CustomerFilters
        searchQuery={searchQuery}
        onSearchChange={(val) => dispatch(setSearchQuery(val))}
        plan={filterPlan}
        onPlanChange={(val) => dispatch(setFilterPlan(val))}
        status={filterStatus}
        onStatusChange={(val) => dispatch(setFilterStatus(val))}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onExport={handleExport}
      />

      {paginatedData.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No client accounts found"
          description="Try changing your search keywords or subscription tier filters."
          actionLabel="Onboard New Client"
          onAction={() => setIsAddModalOpen(true)}
        />
      ) : viewMode === 'table' ? (
        <div className="space-y-4">
          <CustomerTable
            customers={paginatedData}
            onView={(c) => setViewingCustomer(c)}
            onEdit={(c) => setEditingCustomer(c)}
            onDelete={(id) => setDeletingId(id)}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedData.map((c) => (
              <CustomerCard
                key={c.id}
                customer={c}
                onView={(item) => setViewingCustomer(item)}
                onEdit={(item) => setEditingCustomer(item)}
                onDelete={(id) => setDeletingId(id)}
              />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={goToPage}
          />
        </div>
      )}

      {/* Add Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setFormError(null);
        }}
        title="Add New Client"
        subtitle="Create a client profile with company, contact, account, and financial information."
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <CustomerForm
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
        isOpen={!!editingCustomer}
        onClose={() => {
          setEditingCustomer(null);
          setFormError(null);
        }}
        title="Edit Account Details"
        subtitle={`Modifying ${editingCustomer?.name}`}
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {formError}
          </div>
        )}
        <CustomerForm
          initialData={editingCustomer}
          onSubmit={handleUpdate}
          onCancel={() => {
            setEditingCustomer(null);
            setFormError(null);
          }}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* View Profile Modal */}
      <Modal
        isOpen={!!viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        title="Client Intelligence View"
        maxWidth="max-w-2xl"
      >
        <CustomerProfile
          customer={viewingCustomer}
          onEdit={(c) => {
            setViewingCustomer(null);
            setEditingCustomer(c);
          }}
          onClose={() => setViewingCustomer(null)}
        />
      </Modal>

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => {
          if (!isSubmitting) {
            setDeletingId(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleDelete}
        isLoading={isSubmitting}
        error={deleteError}
        title="Delete Client Account"
        message="Are you sure you want to delete this client record? All linked subscription contracts will be archived."
      />
    </div>
  );
};

export default Customers;
