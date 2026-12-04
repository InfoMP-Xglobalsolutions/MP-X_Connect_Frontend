import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { PaymentMethodSelect } from './PaymentMethodSelect';
import { financeService } from '../../services/financeService';
import { cn } from '../../utils/cn';

const EMPTY_ARRAY = [];

export const computeNextSequentialId = (transactions = [], type = 'income') => {
  const prefix = type === 'expense' ? 'FIN-EXP' : 'FIN-INC';
  const usedNumbers = new Set();

  transactions.forEach((txn) => {
    const rawId = txn?.transaction_id || txn?.id || '';
    if (typeof rawId === 'string' && rawId.startsWith(`${prefix}-`)) {
      const numPart = rawId.replace(`${prefix}-`, '').trim();
      const num = parseInt(numPart, 10);
      if (!isNaN(num) && num > 0) {
        usedNumbers.add(num);
      }
    }
  });

  let nextNum = 1;
  while (usedNumbers.has(nextNum)) {
    nextNum++;
  }

  const padded = String(nextNum).padStart(3, '0');
  return `${prefix}-${padded}`;
};

export const INCOME_CATEGORIES = [
  'Software Development',
  'Web Development',
  'Mobile App Development',
  'AI & Machine Learning',
  'IoT Solutions',
  'Cloud Solutions',
  'Engineering Simulation',
  'Power & Electrical Engineering',
  'UI/UX Design',
  'Consulting',
  'SaaS & Software Licensing',
  'Product Sales',
  'Client Remittance',
  'Maintenance & Support',
  'Other Revenue',
];

export const EXPENSE_CATEGORIES = [
  'Employee Salaries & Benefits',
  'Office & Rent',
  'Utilities',
  'Software & Subscriptions',
  'Cloud & Hosting',
  'Hardware & Equipment',
  'Engineering & Development Tools',
  'Marketing & Advertising',
  'Sales & Business Development',
  'Travel & Transportation',
  'Client & Business Meetings',
  'Professional Services',
  'Training & Certification',
  'Taxes & Government Fees',
  'Bank & Payment Charges',
  'Maintenance & Repairs',
  'Research & Development',
  'Other Expenses',
];

export const ExpenseForm = ({
  onSubmit,
  onCancel,
  isLoading,
  defaultType = 'expense',
  isTypeLocked = false,
  submitLabel,
}) => {
  const transactions = useSelector((state) => state.finance?.transactions) || EMPTY_ARRAY;

  const [formData, setFormData] = useState(() => ({
    type: defaultType,
    transaction_id: computeNextSequentialId(transactions, defaultType),
    description: '',
    specify_other: '',
    amount: '',
    category: defaultType === 'income' ? 'Software Development' : 'Employee Salaries & Benefits',
    paymentMethod: 'Net Banking',
    status: 'paid',
  }));
  const [errorMessage, setErrorMessage] = useState('');
  const [isLocalSubmitting, setIsLocalSubmitting] = useState(false);

  // Sync and ensure sequential ID against backend and loaded transactions
  useEffect(() => {
    let isMounted = true;
    const initialId = computeNextSequentialId(transactions, formData.type);
    setFormData((prev) => ({ ...prev, transaction_id: initialId }));

    financeService.getNextTransactionId(formData.type).then((serverNextId) => {
      if (isMounted && serverNextId) {
        setFormData((prev) => ({ ...prev, transaction_id: serverNextId }));
      }
    }).catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [formData.type, transactions]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'type') {
      const nextId = computeNextSequentialId(transactions, value);
      setFormData((prev) => ({
        ...prev,
        type: value,
        transaction_id: nextId,
        category: value === 'income' ? 'Software Development' : 'Employee Salaries & Benefits',
        specify_other: '',
      }));
    } else if (name === 'category') {
      const isOther = value === 'Other Revenue' || value === 'Other Expenses';
      setFormData((prev) => ({
        ...prev,
        category: value,
        specify_other: isOther ? prev.specify_other : '',
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanId = String(formData.transaction_id || '').trim();
    const isOtherCategory = (formData.type === 'income' && formData.category === 'Other Revenue') ||
      (formData.type === 'expense' && formData.category === 'Other Expenses');

    if (
      !formData.type ||
      !cleanId ||
      !String(formData.description).trim() ||
      formData.amount === '' ||
      Number(formData.amount) <= 0 ||
      !formData.category ||
      (isOtherCategory && !String(formData.specify_other || '').trim()) ||
      !formData.paymentMethod ||
      !formData.status
    ) {
      if (isOtherCategory && !String(formData.specify_other || '').trim()) {
        setErrorMessage(
          formData.type === 'income'
            ? 'Please specify the other revenue description.'
            : 'Please specify the other expense description.'
        );
      } else {
        setErrorMessage('Please fill in all required fields.');
      }
      return;
    }

    setErrorMessage('');
    try {
      setIsLocalSubmitting(true);
      await onSubmit({
        ...formData,
        specify_other: isOtherCategory ? String(formData.specify_other).trim() : '',
        amount: Number(formData.amount) || 0,
        date: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      setErrorMessage(err.message || 'Failed to record transaction');
    } finally {
      setIsLocalSubmitting(false);
    }
  };

  const isPending = isLoading || isLocalSubmitting;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold animate-shake">
          ⚠️ {errorMessage}
        </div>
      )}

      {!isTypeLocked && (
        <Select
          label="Transaction Type"
          name="type"
          value={formData.type}
          onChange={handleChange}
          required
          options={[
            { label: 'Expense / Outflow', value: 'expense' },
            { label: 'Income / Inflow', value: 'income' },
          ]}
        />
      )}

      {/* Automatic Sequential Transaction ID Display */}
      <div className="w-full space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Transaction ID
        </label>
        <div className="relative flex items-center">
          <input
            name="transaction_id"
            value={formData.transaction_id}
            readOnly
            disabled
            className="w-full rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-mono font-bold text-primary-600 dark:text-primary-400 cursor-not-allowed select-all"
          />
        </div>
      </div>

      {/* Transaction Description Message Box */}
      <div className="w-full space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Transaction Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          required
          rows={3}
          placeholder={formData.type === 'income' ? 'e.g. Client Project Retainer / Subscription' : 'e.g. AWS Cloud Infrastructure Billing'}
          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 resize-y min-h-[75px]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Amount (₹)"
          name="amount"
          type="number"
          value={formData.amount}
          onChange={handleChange}
          required
          placeholder="e.g. 5400"
        />

        <Select
          label="Category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
          options={formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES}
        />

        {formData.type === 'income' && formData.category === 'Other Revenue' && (
          <div className="sm:col-span-2 animate-fade-in">
            <Input
              label="Specify Other Revenue"
              name="specify_other"
              value={formData.specify_other}
              onChange={handleChange}
              required
              placeholder="e.g. Government Grant, IP Licensing Royalty, Asset Liquidation"
            />
          </div>
        )}

        {formData.type === 'expense' && formData.category === 'Other Expenses' && (
          <div className="sm:col-span-2 animate-fade-in">
            <Input
              label="Specify Other Expense"
              name="specify_other"
              value={formData.specify_other}
              onChange={handleChange}
              required
              placeholder="e.g. Emergency Relocation, Legal Settlement, Facility Repairs"
            />
          </div>
        )}

        <PaymentMethodSelect
          label="Payment Method"
          name="paymentMethod"
          value={formData.paymentMethod}
          onChange={handleChange}
          required
        />

        <Select
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          required
          options={[
            { label: 'Paid', value: 'paid' },
            { label: 'Pending', value: 'pending' },
          ]}
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button variant="secondary" size="md" onClick={onCancel} type="button">
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          size="md"
          isLoading={isPending}
          className={cn(
            'font-bold transition-all duration-200 active:scale-95 text-white shadow-md',
            formData.type === 'income'
              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
              : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/30'
          )}
        >
          {submitLabel || (formData.type === 'income' ? 'Record Income' : 'Record Expense')}
        </Button>
      </div>
    </form>
  );
};

export default ExpenseForm;

