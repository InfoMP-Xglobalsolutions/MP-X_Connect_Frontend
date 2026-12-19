import React from 'react';
import { Mail, Phone, MapPin, Building2, MoreVertical, Eye, Edit2, Trash2 } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import Dropdown from '../common/Dropdown';
import { formatCurrency } from '../../utils/formatCurrency';
import { getCustomerStatusBadge } from '../../services/customerService';

export const CustomerCard = ({ customer, onView, onEdit, onDelete }) => {
  const statusBadge = getCustomerStatusBadge(customer.status);
  const dropdownItems = [
    { label: 'View Client Profile', icon: Eye, onClick: () => onView(customer) },
    { label: 'Edit Client', icon: Edit2, onClick: () => onEdit(customer) },
    { divider: true },
    { label: 'Delete Client', icon: Trash2, danger: true, onClick: () => onDelete(customer.id) },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-base shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4
                onClick={() => onView(customer)}
                className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 cursor-pointer transition-colors"
              >
                {customer.name}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">{customer.industry}</p>
            </div>
          </div>
          <Dropdown
            trigger={
              <button className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <MoreVertical className="w-4 h-4" />
              </button>
            }
            items={dropdownItems}
          />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Badge variant={customer.plan === 'Enterprise Tier' ? 'primary' : 'neutral'} size="sm">
            {customer.plan}
          </Badge>
          <Badge variant={statusBadge.variant} size="sm" dot>
            {statusBadge.label}
          </Badge>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{customer.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{customer.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{customer.location}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400">Total Spend</span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          {formatCurrency(customer.spent)}
        </span>
      </div>
    </div>
  );
};

export default CustomerCard;
