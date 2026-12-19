import React from 'react';
import { Wrench, MoreVertical, Edit2, Trash2, Eye, Building2 } from '@/icons/pageIcons';
import Badge from '../common/Badge';
import Dropdown from '../common/Dropdown';
import { formatCurrency } from '../../utils/formatCurrency';

export const ServiceCard = ({ service, onView, onEdit, onDelete }) => {
  const itemCode = service.code || service.sku || '-';
  const itemValue = service.value !== undefined ? service.value : service.price;

  const getStatusBadgeVariant = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'active') return 'success';
    if (s === 'inactive') return 'neutral';
    return 'default';
  };

  const dropdownItems = [
    { label: 'View Details', icon: Eye, onClick: () => onView(service) },
    { label: 'Edit Service', icon: Edit2, onClick: () => onEdit(service) },
    { divider: true },
    { label: 'Delete Service', icon: Trash2, danger: true, onClick: () => onDelete(service.id) },
  ];

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 block">
                {itemCode}
              </span>
              <h4
                onClick={() => onView(service)}
                className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-purple-600 dark:group-hover:text-purple-400 cursor-pointer transition-colors leading-tight"
              >
                {service.name}
              </h4>
            </div>
          </div>

          <Dropdown
            trigger={
              <button className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                <MoreVertical className="w-4 h-4" />
              </button>
            }
            items={dropdownItems}
          />
        </div>

        {/* Client */}
        {service.client && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{service.client}</span>
          </div>
        )}

        {/* Description */}
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
          {service.description || 'No description provided.'}
        </p>

        {/* Status badge */}
        <div className="mt-4 flex items-center gap-2">
          <Badge variant={getStatusBadgeVariant(service.status)} size="sm" dot>
            {service.status === 'Inactive' ? 'Inactive' : 'Active'}
          </Badge>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
          {service.category}
        </span>
        <span className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          {formatCurrency(itemValue)}
        </span>
      </div>
    </div>
  );
};

export default ServiceCard;
