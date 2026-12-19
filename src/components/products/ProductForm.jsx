import React, { useState, useEffect } from 'react';
import { AlertCircle, Lock } from '@/icons/pageIcons';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import customerService from '../../services/customerService';
import { normalizeProductStatus } from '../../services/productService';
import { cn } from '../../utils/cn';

export const ProductForm = ({ initialData, onSubmit, onCancel, isLoading, isExpanded = false }) => {
  const isEditing = Boolean(initialData);

  const PRODUCT_CATEGORIES = [
    'Web Application',
    'Mobile Application',
    'SaaS Platform',
    'Cloud Infrastructure',
    'Enterprise Software',
    'Cybersecurity Solution',
    'AI & Analytics Platform',
    'Custom Software',
  ];

  const STATUS_OPTIONS = [
    'Active',
    'Inactive',
  ];

  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const defaultFormData = {
    type: 'Product',
    name: '',
    code: '',
    client: '',
    clientId: null,
    category: 'Web Application',
    value: '',
    status: 'Active',
    description: '',
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);

  // Load existing customers for the Client dropdown
  useEffect(() => {
    let isMounted = true;
    const fetchCustomers = async () => {
      setLoadingCustomers(true);
      try {
        const list = await customerService.getCustomers();
        if (isMounted) {
          setCustomers(list || []);
        }
      } catch (err) {
        console.error('Failed to load customers for client dropdown:', err);
      } finally {
        if (isMounted) {
          setLoadingCustomers(false);
        }
      }
    };
    fetchCustomers();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        type: 'Product',
        name: initialData.name || '',
        code: initialData.code || initialData.sku || '',
        client: initialData.client || '',
        clientId: initialData.clientId || initialData.client_id || null,
        category: initialData.category || 'Web Application',
        value: initialData.value !== undefined && initialData.value !== null
          ? initialData.value
          : (initialData.price !== undefined && initialData.price !== null ? initialData.price : ''),
        status: normalizeProductStatus(initialData.status),
        description: initialData.description || '',
      });
    } else {
      setFormData(defaultFormData);
    }
    setErrors({});
    setGlobalError(null);
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (globalError) {
      setGlobalError(null);
    }
  };

  const handleClientChange = (e) => {
    const clientName = e.target.value;
    const matchedCustomer = customers.find((c) => c.name === clientName);
    setFormData((prev) => ({
      ...prev,
      client: clientName,
      clientId: matchedCustomer ? (matchedCustomer.rawId || matchedCustomer.id) : null,
    }));

    if (errors.client) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.client;
        return next;
      });
    }
    if (globalError) {
      setGlobalError(null);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name?.trim()) {
      newErrors.name = 'Product Name is required';
    }

    if (!formData.client?.trim()) {
      newErrors.client = 'Client is required';
    }

    if (!formData.category?.trim()) {
      newErrors.category = 'Category is required';
    }

    if (formData.value === '' || formData.value === null || formData.value === undefined) {
      newErrors.value = 'Project Value is required';
    } else if (isNaN(Number(formData.value)) || Number(formData.value) < 0) {
      newErrors.value = 'Value must be a valid non-negative number';
    }

    if (!formData.status?.trim()) {
      newErrors.status = 'Status is required';
    }

    if (!formData.description?.trim()) {
      newErrors.description = 'Description is required';
    }

    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setGlobalError('All fields are required. Please fill in all details before submitting.');
      return;
    }

    setErrors({});
    setGlobalError(null);

    onSubmit({
      ...formData,
      type: 'Product',
      name: formData.name.trim(),
      client: formData.client.trim(),
      clientId: formData.clientId,
      category: formData.category.trim(),
      value: Number(formData.value),
      status: normalizeProductStatus(formData.status),
      description: formData.description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
      {globalError && (
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold animate-shake">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{globalError}</span>
        </div>
      )}

      {/* Code and Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <Input
            label="Product Code (AUTO-GENERATED)"
            name="code"
            value={
              isEditing && formData.code
                ? formData.code
                : 'MPX-PROD-XXX (Auto-generated)'
            }
            readOnly
            disabled
            icon={Lock}
            className="font-mono bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 cursor-not-allowed h-9.5 sm:h-10 text-sm"
            helperText="Code is generated automatically by backend"
          />
        </div>

        <Input
          label="Product Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
          error={errors.name}
          placeholder="e.g. MP-X Business Dashboard"
          className="h-9.5 sm:h-10 text-sm"
        />
      </div>

      {/* Client and Category */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <Select
          label="Client"
          name="client"
          value={formData.client}
          onChange={handleClientChange}
          required
          error={errors.client}
          placeholder={loadingCustomers ? 'Loading clients...' : 'Select a client'}
          options={
            customers.length > 0
              ? customers.map((c) => ({ value: c.name, label: c.name }))
              : formData.client
              ? [formData.client]
              : []
          }
          helperText={
            customers.length === 0 && !loadingCustomers
              ? 'No customers found in Customers module'
              : undefined
          }
          className="h-9.5 sm:h-10 text-sm"
        />

        <Select
          label="Category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
          error={errors.category}
          options={PRODUCT_CATEGORIES}
          className="h-9.5 sm:h-10 text-sm"
        />
      </div>

      {/* Value and Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <Input
          label="Project Value (₹)"
          name="value"
          type="number"
          step="any"
          value={formData.value}
          onChange={handleChange}
          required
          error={errors.value}
          placeholder="e.g. 5000"
          className="h-9.5 sm:h-10 text-sm"
        />

        <Select
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          required
          error={errors.status}
          options={STATUS_OPTIONS}
          className="h-9.5 sm:h-10 text-sm"
        />
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          name="description"
          rows={2}
          value={formData.description}
          onChange={handleChange}
          required
          placeholder="Business management dashboard developed for the client."
          className={cn(
            'w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 transition-all duration-200 resize-y min-h-[60px] sm:min-h-[68px] max-h-32',
            errors.description && 'border-rose-500 focus:ring-rose-500/30 focus:border-rose-500'
          )}
        />
        {errors.description && <p className="text-xs text-rose-500 font-medium">{errors.description}</p>}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button
            variant="secondary"
            size="md"
            onClick={onCancel}
            disabled={isLoading}
            className="px-5 py-2 text-sm font-semibold"
          >
            Cancel
          </Button>
        )}
        <Button
          variant="primary"
          size="md"
          type="submit"
          isLoading={isLoading}
          disabled={isLoading}
          className="px-6 py-2 text-sm font-semibold"
        >
          {initialData ? 'Update Product' : 'Save Product'}
        </Button>
      </div>
    </form>
  );
};

export default ProductForm;
