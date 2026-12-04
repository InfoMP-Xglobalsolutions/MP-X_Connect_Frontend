import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import CustomerForm from '../../components/customers/CustomerForm';
import { addCustomer } from '../../store/slices/customerSlice';
import { customerService } from '../../services/customerService';

export const AddCustomer = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCreate = async (data) => {
    setIsLoading(true);
    setError(null);
    try {
      const created = await customerService.createCustomer(data);
      dispatch(addCustomer(created));
      navigate('/customers');
    } catch (err) {
      console.error('Failed to create customer:', err);
      setError(err.message || 'Failed to create client');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 animate-fade-in pb-12">
      <div>
        <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Add New Client
        </h1>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      <CustomerForm
        onSubmit={handleCreate}
        onCancel={() => navigate('/customers')}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AddCustomer;
