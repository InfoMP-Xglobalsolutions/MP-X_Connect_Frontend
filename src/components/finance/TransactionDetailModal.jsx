import React, { useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { PaymentMethodBadge } from './PaymentMethodSelect';
import { formatCurrency } from '../../utils/formatCurrency';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CreditCard,
  Tag,
  Hash,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  FileText,
  Trash2,
  Layers,
} from '@/icons/pageIcons';

export const TransactionDetailModal = ({
  isOpen,
  onClose,
  transaction,
  onDelete,
  onEditStatus,
}) => {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const txnId = transaction.transaction_id || transaction.id || '';
  const isIncome = (transaction.type || '').toLowerCase() === 'income';
  const isPaid = ['paid', 'settled'].includes(String(transaction.status || '').toLowerCase());

  const handleCopyId = () => {
    if (!txnId) return;
    navigator.clipboard.writeText(txnId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Transaction Ledger Details"
      subtitle="Complete entry audit log and settlement record"
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {/* Amount & Status Banner Card */}
        <div
          className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isIncome
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-950 dark:text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-950 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`p-3 rounded-2xl shadow-sm ${
                isIncome
                  ? 'bg-emerald-500 text-white dark:bg-emerald-600'
                  : 'bg-rose-500 text-white dark:bg-rose-600'
              }`}
            >
              {isIncome ? (
                <ArrowDownLeft className="w-6 h-6" />
              ) : (
                <ArrowUpRight className="w-6 h-6" />
              )}
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider opacity-75 block">
                {isIncome ? 'Total Inflow (Revenue)' : 'Total Outflow (Expense)'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-medium tracking-tight">
                {isIncome ? '+' : '-'}{formatCurrency(transaction.amount)}
              </h2>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {transaction.plan && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                    transaction.plan.toLowerCase().includes('enterprise')
                      ? 'bg-purple-100/90 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/80'
                      : transaction.plan.toLowerCase().includes('premier')
                      ? 'bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80'
                      : 'bg-blue-100/90 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/80'
                  }`}
                >
                  {transaction.plan}
                </span>
              )}
              <Badge
                variant={isPaid ? 'success' : 'warning'}
                size="md"
                dot
              >
                {isPaid ? 'Paid' : 'Pending'}
              </Badge>
            </div>
            <span className="text-[11px] font-mono opacity-70">
              {transaction.date || 'Today'}
            </span>
          </div>
        </div>

        {/* Transaction Description */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
            <FileText className="w-4 h-4 text-primary-500" />
            <span>Description / Memo</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
            {transaction.description || 'No description provided'}
          </p>
        </div>

        {/* Detailed Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {/* Transaction ID */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5" /> Transaction ID
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">
                {txnId}
              </span>
            </div>
            <button
              onClick={handleCopyId}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              title="Copy Transaction ID"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* Category */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-0.5">
            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Category
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm block">
              {transaction.category || 'General Operations'}
            </span>
          </div>

          {/* Payment Method */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5" /> Payment Method
            </span>
            <div className="pt-0.5">
              <PaymentMethodBadge method={transaction.paymentMethod || 'Net Banking'} />
            </div>
          </div>

          {/* Date */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-0.5">
            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Posting Date
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm block">
              {transaction.date || 'N/A'}
            </span>
          </div>

          {/* Type */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-0.5">
            <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Ledger Entry Type
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm capitalize block">
              {transaction.type || 'Expense'}
            </span>
          </div>

          {/* Status Details */}
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                {isPaid ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                Settlement Status
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm capitalize block">
                {transaction.status || 'paid'}
              </span>
            </div>
            {onEditStatus && (
              <button
                type="button"
                onClick={() => {
                  const targetId = transaction.id || transaction.transaction_id;
                  onEditStatus(targetId, isPaid ? 'pending' : 'paid');
                }}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all active:scale-95 shadow-sm ${
                  isPaid
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                }`}
              >
                Mark {isPaid ? 'Pending' : 'Paid'}
              </button>
            )}
          </div>
        </div>

        {/* Associated Transactions History (if multiple entries exist for this account) */}
        {Array.isArray(transaction.transactions) && transaction.transactions.length > 1 && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary-500" />
                Transaction History Log ({transaction.transactions.length} entries)
              </span>
            </div>
            <div className="divide-y divide-slate-200/60 dark:divide-slate-700/60 max-h-40 overflow-y-auto pr-1">
              {transaction.transactions.map((tx, i) => (
                <div key={tx.id || tx.transaction_id || i} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {tx.description || tx.client || 'Enterprise Remittance'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {tx.date || tx.created_at || 'Recorded'} • {tx.category || 'Operations'}
                    </p>
                  </div>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0 text-sm">
                    +{formatCurrency(tx.amount || 0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          {onDelete ? (
            <Button
              variant="outline"
              size="sm"
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900/40"
              icon={Trash2}
              onClick={() => {
                const targetId = transaction.id || transaction.transaction_id;
                onDelete(targetId);
                onClose();
              }}
            >
              Delete Entry
            </Button>
          ) : <div />}

          <Button variant="secondary" size="md" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default TransactionDetailModal;
