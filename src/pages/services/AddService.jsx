import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Menu } from '@/icons/pageIcons';
import ServiceForm from '../../components/services/ServiceForm';
import { addService } from '../../store/slices/serviceSlice';
import { serviceService } from '../../services/serviceService';
import { useSidebar } from '../../context/SidebarContext';

export const AddService = () => {
  const { toggleMobileMenu } = useSidebar();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCreate = async (data) => {
    setIsLoading(true);
    setError(null);
    try {
      const created = await serviceService.createService(data);
      dispatch(addService(created));
      navigate('/services');
    } catch (err) {
      console.error('Failed to create service:', err);
      setError(err.message || 'Failed to create service');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 animate-fade-in pb-12">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Add Service
          </h1>
        </div>
        <button
          type="button"
          onClick={toggleMobileMenu}
          className="lg:hidden p-2 -mr-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold">
          {error}
        </div>
      )}

      <ServiceForm
        onSubmit={handleCreate}
        onCancel={() => navigate('/services')}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AddService;
