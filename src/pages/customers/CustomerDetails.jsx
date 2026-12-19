import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ArrowLeft, Loader2 } from '@/icons/pageIcons';
import CustomerProfile from '../../components/customers/CustomerProfile';
import AddCustomer from './AddCustomer';
import CustomerReports from '../reports/CustomerReports';
import Button from '../../components/common/Button';
import Skeleton from '../../components/common/Skeleton';
import { customerService } from '../../services/customerService';
import { setCustomers } from '../../store/slices/customerSlice';

export const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { customers, loading } = useSelector((state) => state.customers);

  const fetchedRef = useRef(false);
  useEffect(() => {
    if (fetchedRef.current) return;
    if (!customers || customers.length === 0) {
      fetchedRef.current = true;
      customerService
        .getCustomers()
        .then((data) => {
          if (Array.isArray(data)) {
            dispatch(setCustomers(data));
          }
        })
        .catch((err) => console.error('Failed to load customers:', err));
    }
  }, [customers, dispatch]);

  if (id === 'add') {
    return <AddCustomer />;
  }
  if (id === 'reports') {
    return <CustomerReports />;
  }

  const targetStr = String(id || '');
  const targetRaw = targetStr.replace('CUST-', '');

  const customer = customers.find(
    (c) =>
      c.id === targetStr ||
      String(c.rawId) === targetRaw ||
      String(c.id).replace('CUST-', '') === targetRaw
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/customers')}>
        Back to Clients
      </Button>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-8 shadow-sm">
        {loading && !customer ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500 mb-3" />
            <p className="text-sm font-medium">Loading client account details...</p>
          </div>
        ) : customer ? (
          <CustomerProfile
            customer={customer}
            onClose={() => navigate('/customers')}
          />
        ) : (
          <div className="text-center py-12 text-slate-400">
            <p className="text-sm font-medium">Client account not found.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerDetails;
