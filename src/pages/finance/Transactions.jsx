import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, Download } from '@/icons/pageIcons';
import TransactionTable from '../../components/finance/TransactionTable';
import ExpenseForm from '../../components/finance/ExpenseForm';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import {
  addTransaction,
  deleteTransaction,
  updateTransaction,
  setFilterType,
  setFilterStatus,
  setSearchQuery,
  setTransactions,
} from '../../store/slices/financeSlice';
import { financeService } from '../../services/financeService';
import { downloadCSV } from '../../utils/helpers';
import { usePagination } from '../../hooks/usePagination';
import PageSkeleton from '../../components/common/PageSkeleton';

export const Transactions = () => {
  const dispatch = useDispatch();
  const { transactions, filterType, filterStatus, searchQuery } = useSelector((state) => state.finance);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const res = await financeService.getTransactions();
        if (res) dispatch(setTransactions(res));
      } catch (err) {
        console.error('Failed to fetch transactions:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, [dispatch]);

  const filteredTransactions = [...transactions]
    .filter((txn) => {
      const matchesType = filterType === 'All' || txn.type === filterType;
      const isPaid = ['paid', 'settled'].includes(String(txn.status || '').toLowerCase());
      const matchesStatus =
        filterStatus === 'All' ||
        (filterStatus === 'paid' && isPaid) ||
        (filterStatus === 'pending' && !isPaid) ||
        txn.status === filterStatus;
      const matchesSearch =
        (txn.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (txn.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (txn.transaction_id || txn.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (txn.paymentMethod || '').toLowerCase().includes(searchQuery.toLowerCase());

      return matchesType && matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      const timeA = new Date(a.created_at || a.date || 0).getTime();
      const timeB = new Date(b.created_at || b.date || 0).getTime();
      if (timeB !== timeA) return timeB - timeA;
      return String(b.transaction_id || b.id || '').localeCompare(String(a.transaction_id || a.id || ''));
    });

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedData,
    goToPage,
  } = usePagination(filteredTransactions, 10);

  const handleExport = async () => {
    try {
      await financeService.downloadLedgerAuditExcel(filterType, filterStatus);
    } catch (err) {
      console.error('Failed to export audit from server, generating client fallback:', err);
      const exportData = filteredTransactions.map(txn => ({
        'Transaction ID': txn.transaction_id || txn.id || '',
        'Description': txn.description || '',
        'Type': txn.type || '',
        'Category': txn.category || '',
        'Amount (₹)': txn.amount !== undefined ? Number(txn.amount) : '',
        'Payment Method': txn.paymentMethod || '',
        'Status': txn.status || '',
        'Date': txn.date ? String(txn.date) : '',
      }));
      downloadCSV(exportData, 'mpx-transactions-audit.xlsx');
    }
  };

  if (isLoading && transactions.length === 0) {
    return <PageSkeleton type="table" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Transaction History
          </h1>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <SearchBar
            value={searchQuery}
            onChange={(val) => dispatch(setSearchQuery(val))}
            placeholder="Search descriptions, categories..."
            className="max-w-xs"
          />
          <div className="w-36">
            <Select
              value={filterType}
              onChange={(e) => dispatch(setFilterType(e.target.value))}
              options={['All', 'income', 'expense']}
            />
          </div>
          <div className="w-48">
            <Select
              value={filterStatus}
              onChange={(e) => dispatch(setFilterStatus(e.target.value))}
              options={[
                { label: 'All Statuses', value: 'All' },
                { label: 'Paid', value: 'paid' },
                { label: 'Pending', value: 'pending' },
              ]}
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExport}
            title="Export Transactions"
            aria-label="Export Transactions"
            className="px-2.5 active:scale-95 transition-all shadow-sm"
          />
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddModalOpen(true)}>
            Record Transaction
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <TransactionTable
          transactions={paginatedData}
          onDelete={async (id) => {
            try {
              await financeService.deleteTransaction(id);
              dispatch(deleteTransaction(id));
            } catch (err) {
              console.error('Failed to delete transaction:', err);
            }
          }}
          onEditStatus={async (id, newStatus) => {
            try {
              const res = await financeService.updateTransaction(id, { status: newStatus });
              dispatch(updateTransaction(res));
            } catch (err) {
              console.error('Failed to update transaction status:', err);
            }
          }}
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={goToPage}
        />
      </div>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Record Financial Transaction"
        subtitle="Log an auditable payment or disbursement"
      >
        <ExpenseForm
          onSubmit={async (data) => {
            try {
              setIsSubmitting(true);
              const res = await financeService.createTransaction(data);
              if (res) dispatch(addTransaction(res));
              setIsAddModalOpen(false);
            } catch (err) {
              console.error('Failed to create transaction:', err);
              alert(err.message || 'Failed to create transaction');
            } finally {
              setIsSubmitting(false);
            }
          }}
          onCancel={() => setIsAddModalOpen(false)}
          isLoading={isSubmitting}
        />
      </Modal>
    </div>
  );
};

export default Transactions;
