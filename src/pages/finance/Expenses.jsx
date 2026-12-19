import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus } from '@/icons/pageIcons';
import ProfitVsExpenseChart from '../../components/finance/ProfitVsExpenseChart';
import ExpenseChart from '../../components/finance/ExpenseChart';
import TransactionTable from '../../components/finance/TransactionTable';
import ExpenseForm from '../../components/finance/ExpenseForm';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import PageSkeleton from '../../components/common/PageSkeleton';
import { addTransaction, deleteTransaction, updateTransaction, setTransactions, setExpenseCategories } from '../../store/slices/financeSlice';
import { setOverview } from '../../store/slices/dashboardSlice';
import { financeService } from '../../services/financeService';
import { dashboardService } from '../../services/dashboardService';

export const Expenses = () => {
  const dispatch = useDispatch();
  const { transactions, expenseCategories } = useSelector((state) => state.finance);
  const revenueSeries = useSelector((state) => state.dashboard.revenueSeries);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const expenseTransactions = transactions.filter((t) => t.type === 'expense');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [txnRes, expRes, overviewRes] = await Promise.allSettled([
          transactions.length === 0 ? financeService.getTransactions() : Promise.resolve(null),
          expenseCategories.length === 0 ? financeService.getExpenses() : Promise.resolve(null),
          dashboardService.getOverview(),
        ]);

        if (txnRes.status === 'fulfilled' && txnRes.value) {
          dispatch(setTransactions(txnRes.value));
        }
        if (expRes.status === 'fulfilled' && expRes.value) {
          dispatch(setExpenseCategories(expRes.value));
        }
        if (overviewRes.status === 'fulfilled' && overviewRes.value) {
          dispatch(setOverview(overviewRes.value));
        }
      } catch (err) {
        console.error('Failed to fetch expense data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [dispatch, transactions.length, expenseCategories.length]);

  const refreshExpenses = async () => {
    try {
      const [expRes, overviewRes] = await Promise.allSettled([
        financeService.getExpenses(),
        dashboardService.getOverview(),
      ]);
      if (expRes.status === 'fulfilled' && expRes.value) {
        dispatch(setExpenseCategories(expRes.value));
      }
      if (overviewRes.status === 'fulfilled' && overviewRes.value) {
        dispatch(setOverview(overviewRes.value));
      }
    } catch (err) {
      console.error('Failed to refresh expense categories:', err);
    }
  };

  if (isLoading && expenseTransactions.length === 0 && expenseCategories.length === 0) {
    return <PageSkeleton type="finance" />;
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Operating Expenditures
          </h1>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Log Expense
        </Button>
      </div>

      {/* Visualizers Grid: Profit vs Expense Comparative Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ProfitVsExpenseChart data={revenueSeries} />
        </div>
        <div className="lg:col-span-1">
          <ExpenseChart data={expenseCategories} />
        </div>
      </div>

      {/* Recorded Expenditure Invoices Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100 mb-4">
          Recorded Expenditure Invoices
        </h3>
        <TransactionTable
          transactions={expenseTransactions}
          onDelete={async (id) => {
            try {
              await financeService.deleteTransaction(id);
              dispatch(deleteTransaction(id));
              await refreshExpenses();
            } catch (err) {
              console.error('Failed to delete expense:', err);
            }
          }}
          onEditStatus={async (id, newStatus) => {
            try {
              const res = await financeService.updateTransaction(id, { status: newStatus });
              dispatch(updateTransaction(res));
              await refreshExpenses();
            } catch (err) {
              console.error('Failed to update expense status:', err);
            }
          }}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Expense"
        subtitle="Post a new operating expense entry into expenses"
        theme="expense"
      >
        <ExpenseForm
          onSubmit={async (data) => {
            try {
              const res = await financeService.createTransaction({ ...data, type: 'expense' });
              if (res) {
                dispatch(addTransaction(res));
                await refreshExpenses();
              }
              setIsModalOpen(false);
            } catch (err) {
              console.error('Failed to create expense:', err);
            }
          }}
          onCancel={() => setIsModalOpen(false)}
          defaultType="expense"
          isTypeLocked={true}
          submitLabel="Record Expense"
        />
      </Modal>
    </div>
  );
};

export default Expenses;
