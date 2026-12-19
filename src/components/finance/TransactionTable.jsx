import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Trash2, XCircle, CheckCircle2, Eye } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import ConfirmDialog from '../common/ConfirmDialog';
import { formatCurrency } from '../../utils/formatCurrency';
import { PaymentMethodBadge } from './PaymentMethodSelect';
import TransactionDetailModal from './TransactionDetailModal';

export const TransactionTable = ({ transactions = [], onDelete, onEditStatus }) => {
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [deletingTxnId, setDeletingTxnId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Keep modal data in sync if transactions list updates
  const activeTxn = selectedTransaction
    ? transactions.find(t => (t.transaction_id || t.id) === (selectedTransaction.transaction_id || selectedTransaction.id)) || selectedTransaction
    : null;

  const handleConfirmDelete = async () => {
    if (!deletingTxnId || !onDelete) return;
    try {
      setIsDeleting(true);
      await onDelete(deletingTxnId);
      setDeletingTxnId(null);
      if (selectedTransaction && ((selectedTransaction.transaction_id || selectedTransaction.id) === deletingTxnId)) {
        setSelectedTransaction(null);
      }
    } catch (err) {
      console.error('Failed to delete transaction:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="w-full overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-4">Transaction Description</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Payment Method</th>
              <th className="py-3.5 px-4">Date</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Amount</th>
              {(onDelete || onEditStatus) && <th className="py-3.5 px-4 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {transactions.map((txn) => {
              const targetId = txn.transaction_id || txn.id;
              const isIncome = txn.type === 'income';
              const isPaidOrSettled = ['paid', 'settled'].includes(String(txn.status || '').toLowerCase());
              return (
                <tr
                  key={targetId}
                  onClick={() => setSelectedTransaction(txn)}
                  className="cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-xl shrink-0 transition-transform group-hover:scale-105 ${
                          isIncome
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 dark:text-slate-100 block group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                          {txn.description}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono block">
                          {txn.transaction_id || txn.id}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {txn.category}
                  </td>

                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    <PaymentMethodBadge method={txn.paymentMethod || 'Net Banking'} />
                  </td>

                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {txn.date}
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge 
                      variant={isPaidOrSettled ? 'success' : 'warning'} 
                      size="sm" 
                      dot
                      onClick={onEditStatus ? (e) => {
                        e.stopPropagation();
                        onEditStatus(targetId, isPaidOrSettled ? 'pending' : 'paid');
                      } : undefined}
                      className={onEditStatus ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}
                    >
                      {txn.status}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 text-right font-extrabold">
                    <span className={isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}>
                      {isIncome ? '+' : '-'}{formatCurrency(txn.amount)}
                    </span>
                  </td>

                  {(onDelete || onEditStatus) && (
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        {onEditStatus && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditStatus(targetId, isPaidOrSettled ? 'pending' : 'paid');
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title={isPaidOrSettled ? "Paid (Click to mark as Pending)" : "Pending (Click to mark as Paid)"}
                          >
                            {isPaidOrSettled ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 hover:text-emerald-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-amber-500 hover:text-amber-600" />
                            )}
                          </button>
                        )}
                        {onDelete && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingTxnId(targetId);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Delete Transaction"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Transaction Detail Popup Modal */}
      <TransactionDetailModal
        isOpen={Boolean(activeTxn)}
        onClose={() => setSelectedTransaction(null)}
        transaction={activeTxn}
        onDelete={onDelete ? (id) => setDeletingTxnId(id) : undefined}
        onEditStatus={onEditStatus}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTxnId)}
        onClose={() => setDeletingTxnId(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction?"
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
};

export default TransactionTable;
