import React from 'react';
import { Mail, Phone, MapPin, Building2, Calendar, IndianRupee, Activity } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { formatCurrency } from '../../utils/formatCurrency';
import { getCustomerStatusBadge } from '../../services/customerService';

export const CustomerProfile = ({ customer, onEdit, onClose }) => {
  if (!customer) return null;
  const statusBadge = getCustomerStatusBadge(customer.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg shrink-0">
          <Building2 className="w-8 h-8" />
        </div>
        <div className="space-y-1 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-medium text-slate-900 dark:text-slate-100">{customer.name}</h3>
              <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold">{customer.industry}</p>
            </div>
            <div className="flex items-center gap-2 justify-center sm:justify-end">
              <Badge variant={customer.plan === 'Enterprise Tier' ? 'primary' : 'neutral'} size="md">
                {customer.plan}
              </Badge>
              <Badge variant={statusBadge.variant} size="md" dot>
                {statusBadge.label}
              </Badge>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Primary Contact: {customer.contactPerson}</p>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
          <span className="text-[10px] font-semibold uppercase text-slate-400">Lifetime Revenue</span>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{formatCurrency(customer.spent)}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
          <span className="text-[10px] font-semibold uppercase text-slate-400">Monthly Run-rate</span>
          <p className="text-lg font-extrabold text-primary-600 dark:text-primary-400">{formatCurrency(customer.mrr)}/mo</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center col-span-2 sm:col-span-1">
          <span className="text-[10px] font-semibold uppercase text-slate-400">Client Since</span>
          <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{customer.joinDate || '2023'}</p>
        </div>
      </div>

      {/* Details */}
      <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Email Address</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{customer.email}</span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/60">
          <span className="text-slate-400 flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> Phone</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{customer.phone}</span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="text-slate-400 flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Location</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{customer.location}</span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {onClose && (
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        )}
        {onEdit && (
          <Button variant="primary" size="sm" onClick={() => onEdit(customer)}>
            Edit Client
          </Button>
        )}
      </div>
    </div>
  );
};

export default CustomerProfile;
