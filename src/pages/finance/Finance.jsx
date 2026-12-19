import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { NavLink } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  CreditCard,
  PieChart as PieIcon,
  Plus,
  Download,
  ArrowRight,
} from '@/icons/pageIcons';
import FinanceCard from '../../components/finance/FinanceCard';
import RevenueChart from '../../components/finance/RevenueChart';
import ExpenseChart from '../../components/finance/ExpenseChart';
import ProfitChart from '../../components/finance/ProfitChart';
import TransactionTable from '../../components/finance/TransactionTable';
import ExpenseForm from '../../components/finance/ExpenseForm';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import { 
  setTransactions, 
  setSummary, 
  addTransaction, 
  deleteTransaction,
  updateTransaction,
  setExpenseCategories 
} from '../../store/slices/financeSlice';
import { setOverview } from '../../store/slices/dashboardSlice';
import { financeService } from '../../services/financeService';
import { dashboardService } from '../../services/dashboardService';
import { downloadCSV } from '../../utils/helpers';
import PageSkeleton from '../../components/common/PageSkeleton';

export const Finance = () => {
  const dispatch = useDispatch();
  const { transactions, expenseCategories, revenueStreams, summary } = useSelector((state) => state.finance);
  const revenueSeries = useSelector((state) => state.dashboard.revenueSeries);

  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [txnRes, summaryRes, expRes, overviewRes] = await Promise.allSettled([
          financeService.getTransactions(),
          financeService.getFinancialSummary(),
          financeService.getExpenses(),
          dashboardService.getOverview()
        ]);
        if (txnRes.status === 'fulfilled' && txnRes.value) dispatch(setTransactions(txnRes.value));
        if (summaryRes.status === 'fulfilled' && summaryRes.value) dispatch(setSummary(summaryRes.value));
        if (expRes.status === 'fulfilled' && expRes.value) dispatch(setExpenseCategories(expRes.value));
        if (overviewRes.status === 'fulfilled' && overviewRes.value) dispatch(setOverview(overviewRes.value));
      } catch (error) {
        console.error('Failed to fetch finance data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [dispatch]);

  const refreshFinancialMetrics = async () => {
    try {
      const [summaryRes, expRes, overviewRes] = await Promise.allSettled([
        financeService.getFinancialSummary(),
        financeService.getExpenses(),
        dashboardService.getOverview()
      ]);
      if (summaryRes.status === 'fulfilled' && summaryRes.value) dispatch(setSummary(summaryRes.value));
      if (expRes.status === 'fulfilled' && expRes.value) dispatch(setExpenseCategories(expRes.value));
      if (overviewRes.status === 'fulfilled' && overviewRes.value) dispatch(setOverview(overviewRes.value));
    } catch (err) {
      console.error('Error refreshing financial metrics:', err);
    }
  };

  const handleCreate = async (data) => {
    try {
      setIsSubmitting(true);
      const res = await financeService.createTransaction(data);
      if (res) {
        dispatch(addTransaction(res));
        await refreshFinancialMetrics();
      }
      setIsAddModalOpen(false);
    } catch (error) {
      console.error('Failed to create transaction:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExport = async () => {
    try {
      await financeService.downloadLedgerAuditExcel();
    } catch (err) {
      console.error('Failed to export audit from server, generating client fallback:', err);
      const exportData = transactions.map(txn => ({
        'Transaction ID': txn.transaction_id || txn.id || '',
        'Description': txn.description || '',
        'Type': txn.type || '',
        'Category': txn.category || '',
        'Amount (₹)': txn.amount !== undefined ? Number(txn.amount) : '',
        'Payment Method': txn.paymentMethod || '',
        'Status': txn.status || '',
        'Date': txn.date ? String(txn.date) : '',
      }));
      downloadCSV(exportData, 'mpx-financial-transactions.xlsx');
    }
  };

  if (isLoading && transactions.length === 0 && !summary?.totalRevenue) {
    return <PageSkeleton type="finance" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Financial Ledger & Operating Capital
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExport}
            title="Export Audit"
            aria-label="Export Audit"
            className="px-2.5 active:scale-95 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <FinanceCard
          title="Gross Revenue"
          amount={summary.totalRevenue}
          change={summary.revenueGrowth}
          icon={IndianRupee}
          variant="primary"
        />
        <FinanceCard
          title="Operating Expenses"
          amount={summary.totalExpenses}
          change={summary.expenseGrowth}
          icon={CreditCard}
          variant="rose"
        />
        <FinanceCard
          title="Net Operating Profit"
          amount={summary.netProfit}
          change={summary.profitGrowth}
          icon={TrendingUp}
          variant="emerald"
        />
        <FinanceCard
          title="Cash Reserves"
          amount={summary.cashFlow}
          change={summary.cashFlowGrowth}
          icon={PieIcon}
          variant="cyan"
        />
      </div>

      {/* Financial Analytics Charts Grid (Balanced 2-Column Row) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart data={revenueSeries} showControls={false} />
        <ExpenseChart data={expenseCategories} />
      </div>

      {/* Full-Width Recent General Ledger Registry (Eliminates awkward blank gaps) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
              Recent General Ledger Postings
            </h3>
          </div>
          <NavLink
            to="/finance/transactions"
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            View Full Ledger <ArrowRight className="w-3.5 h-3.5" />
          </NavLink>
        </div>

        <TransactionTable
          transactions={transactions}
          onDelete={async (id) => {
            try {
              await financeService.deleteTransaction(id);
              dispatch(deleteTransaction(id));
              await refreshFinancialMetrics();
            } catch (err) {
              console.error('Failed to delete transaction:', err);
            }
          }}
          onEditStatus={async (id, newStatus) => {
            try {
              const res = await financeService.updateTransaction(id, { status: newStatus });
              dispatch(updateTransaction(res));
              await refreshFinancialMetrics();
            } catch (err) {
              console.error('Failed to update transaction status:', err);
            }
          }}
        />
      </div>
    </div>
  );
};

export default Finance;
