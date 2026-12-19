import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  AlertCircle,
  Search,
  Building2,
  User,
  ShieldCheck,
  IndianRupee,
} from '@/icons/pageIcons';
import Input from '../common/Input';
import Select from '../common/Select';
import PhoneInput from '../common/PhoneInput';
import Button from '../common/Button';
import { setCustomers } from '../../store/slices/customerSlice';
import customerService from '../../services/customerService';

const IT_INDUSTRY_OPTIONS = [
  'Technology & Software',
  'Banking & Financial Services',
  'Healthcare',
  'Education',
  'Retail & E-commerce',
  'Manufacturing',
  'Textile & Apparel',
  'Logistics & Transportation',
  'Real Estate',
  'Hospitality',
  'Media & Entertainment',
  'Professional Services',
  'Government',
  'Other',
];

const SUBSCRIPTION_PLANS = [
  'Enterprise Tier',
  'Professional',
  'Starter',
  'Custom Enterprise',
];

const EMPTY_ARRAY = [];

export const CustomerForm = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const dispatch = useDispatch();
  const reduxCustomers = useSelector((state) => state.customers?.customers) || EMPTY_ARRAY;

  const defaultFormData = {
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    location: '',
    industry: '',
    plan: 'Enterprise Tier',
    mrr: '',
    spent: '',
    status: 'active',
  };

  const [formData, setFormData] = useState(defaultFormData);
  const [customIndustry, setCustomIndustry] = useState('');
  const [isOtherIndustry, setIsOtherIndustry] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);

  // Autocomplete state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [existingCustomers, setExistingCustomers] = useState(reduxCustomers);
  const autocompleteRef = useRef(null);

  // Sync or fetch customers for autocomplete suggestions
  useEffect(() => {
    if (reduxCustomers && reduxCustomers.length > 0) {
      setExistingCustomers(reduxCustomers);
    }
  }, [reduxCustomers]);

  const fetchedRef = useRef(false);
  useEffect(() => {
    let isMounted = true;
    if (fetchedRef.current) return;
    if (!reduxCustomers || reduxCustomers.length === 0) {
      fetchedRef.current = true;
      customerService
        .getCustomers()
        .then((data) => {
          if (isMounted && Array.isArray(data)) {
            setExistingCustomers(data);
            dispatch(setCustomers(data));
          }
        })
        .catch((err) => {
          console.error('Failed to load clients for suggestions:', err);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [dispatch, reduxCustomers]);

  // Click outside listener to dismiss autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize or reset form state
  useEffect(() => {
    if (initialData) {
      const ind = initialData.industry || '';
      const isKnown = IT_INDUSTRY_OPTIONS.includes(ind);
      const isOther = ind === 'Other' || (!isKnown && Boolean(ind));

      setFormData({
        name: initialData.name || '',
        contactPerson: initialData.contactPerson || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        location: initialData.location || '',
        industry: ind,
        plan: initialData.plan || 'Enterprise Tier',
        mrr: initialData.mrr !== undefined && initialData.mrr !== null ? initialData.mrr : '',
        spent: initialData.spent !== undefined && initialData.spent !== null ? initialData.spent : '',
        status: initialData.status || 'active',
      });

      if (isOther && ind !== 'Other') {
        setIsOtherIndustry(true);
        setCustomIndustry(ind);
      } else if (ind === 'Other') {
        setIsOtherIndustry(true);
        setCustomIndustry('');
      } else {
        setIsOtherIndustry(false);
        setCustomIndustry('');
      }
    } else {
      setFormData(defaultFormData);
      setIsOtherIndustry(false);
      setCustomIndustry('');
    }
    setErrors({});
    setGlobalError(null);
    setShowSuggestions(false);
  }, [initialData]);

  // Calculate industry options with current selection
  const industryOptions = useMemo(() => {
    if (
      formData.industry &&
      !IT_INDUSTRY_OPTIONS.includes(formData.industry) &&
      formData.industry !== 'Other'
    ) {
      return [formData.industry, ...IT_INDUSTRY_OPTIONS];
    }
    return IT_INDUSTRY_OPTIONS;
  }, [formData.industry]);

  // Autocomplete matching list
  const trimmedName = (formData.name || '').trim().toLowerCase();

  const matchingClients = useMemo(() => {
    if (!trimmedName) return [];
    return existingCustomers.filter((c) => {
      if (!c?.name) return false;
      const isCurrent = initialData && (c.id === initialData.id || c.rawId === initialData.rawId);
      return c.name.toLowerCase().includes(trimmedName) && !isCurrent;
    });
  }, [existingCustomers, trimmedName, initialData]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedName) return false;
    return existingCustomers.some((c) => {
      if (!c?.name) return false;
      const isCurrent = initialData && (c.id === initialData.id || c.rawId === initialData.rawId);
      return c.name.trim().toLowerCase() === trimmedName && !isCurrent;
    });
  }, [existingCustomers, trimmedName, initialData]);

  const handleSelectSuggestion = (client) => {
    setFormData((prev) => ({
      ...prev,
      name: client.name,
    }));
    setShowSuggestions(false);
    if (errors.name) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.name;
        return next;
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Prevent negative numbers on financial fields
    if ((name === 'mrr' || name === 'spent') && value !== '') {
      if (Number(value) < 0) return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear individual field error when edited
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    // Clear top global error message when user starts typing
    if (globalError) {
      setGlobalError(null);
    }
  };

  const handleIndustryChange = (e) => {
    const val = e.target.value;
    if (val === 'Other') {
      setIsOtherIndustry(true);
      setFormData((prev) => ({
        ...prev,
        industry: customIndustry.trim() || 'Other',
      }));
    } else {
      setIsOtherIndustry(false);
      setFormData((prev) => ({
        ...prev,
        industry: val,
      }));
    }

    if (errors.industry) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.industry;
        return next;
      });
    }
    if (globalError) setGlobalError(null);
  };

  const handleCustomIndustryChange = (e) => {
    const val = e.target.value;
    setCustomIndustry(val);
    setFormData((prev) => ({
      ...prev,
      industry: val.trim() ? val : 'Other',
    }));

    if (errors.industry) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.industry;
        return next;
      });
    }
    if (globalError) setGlobalError(null);
  };

  const accountStatusOptions = useMemo(() => {
    const base = [
      { label: 'Active', value: 'active' },
      { label: 'Inactive', value: 'inactive' },
      { label: 'On Hold', value: 'on_hold' },
    ];
    if (
      formData.status &&
      !base.some((o) => o.value === formData.status || o.label.toLowerCase() === formData.status.toLowerCase())
    ) {
      base.push({ label: formData.status, value: formData.status });
    }
    return base;
  }, [formData.status]);

  const validate = () => {
    const newErrors = {};

    if (!formData.name?.trim()) {
      newErrors.name = 'Company / Client Name is required.';
    }

    if (isOtherIndustry) {
      if (!customIndustry.trim()) {
        newErrors.industry = 'Please specify the industry vertical.';
      }
    } else if (!formData.industry?.trim() || formData.industry.trim() === 'Other') {
      newErrors.industry = 'Industry Vertical is required.';
    }

    if (!formData.location?.trim()) {
      newErrors.location = 'Headquarters Location is required.';
    }

    if (!formData.contactPerson?.trim()) {
      newErrors.contactPerson = 'Primary Contact Person is required.';
    }

    if (!formData.email?.trim()) {
      newErrors.email = 'Business Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid business email.';
    }

    if (!formData.phone?.trim()) {
      newErrors.phone = 'Phone Number is required.';
    }

    if (!formData.plan?.trim()) {
      newErrors.plan = 'Subscription Tier is required.';
    }

    if (!formData.status?.trim()) {
      newErrors.status = 'Account Status is required.';
    }

    if (formData.mrr === '' || formData.mrr === null || formData.mrr === undefined) {
      newErrors.mrr = 'Monthly Recurring Revenue is required.';
    } else if (isNaN(Number(formData.mrr)) || Number(formData.mrr) < 0) {
      newErrors.mrr = 'Please enter a valid amount.';
    }

    if (formData.spent === '' || formData.spent === null || formData.spent === undefined) {
      newErrors.spent = 'Total Lifetime Spend is required.';
    } else if (isNaN(Number(formData.spent)) || Number(formData.spent) < 0) {
      newErrors.spent = 'Please enter a valid amount.';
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
      name: formData.name.trim(),
      contactPerson: formData.contactPerson.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      location: formData.location.trim(),
      industry: formData.industry.trim(),
      plan: formData.plan.trim(),
      status: formData.status.trim(),
      mrr: Number(formData.mrr),
      spent: Number(formData.spent),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
      {globalError && (
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold animate-shake">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{globalError}</span>
        </div>
      )}

      {/* 1. Company Information */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Company Information
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {/* Autocomplete Input */}
          <div className="relative" ref={autocompleteRef}>
            <Input
              label="Company / Client Name"
              name="name"
              icon={Search}
              value={formData.name}
              onChange={(e) => {
                handleChange(e);
                setShowSuggestions(true);
              }}
              onFocus={() => {
                if (formData.name.trim()) setShowSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setShowSuggestions(false);
                }
              }}
              required
              error={errors.name}
              placeholder="Search or enter company name"
              autoComplete="off"
            />

            {/* Dropdown Suggestions */}
            {showSuggestions && matchingClients.length > 0 && (
              <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
                <div className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
                  Suggested Clients
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                  {matchingClients.map((client) => {
                    const isExact =
                      client.name.trim().toLowerCase() === formData.name.trim().toLowerCase();
                    return (
                      <button
                        key={client.id || client.name}
                        type="button"
                        onClick={() => handleSelectSuggestion(client)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-hover:text-primary-600 dark:group-hover:text-primary-400 truncate">
                            {client.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {client.industry || 'General Industry'}
                          </p>
                        </div>
                        {isExact && (
                          <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60">
                            Already exists
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Duplicate warning indicator */}
            {hasExactMatch && !errors.name && (
              <div className="flex items-center gap-1.5 mt-1.5 px-0.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Client with this name already exists. You may still proceed with registration.</span>
              </div>
            )}
          </div>

          {/* Industry Vertical */}
          <Select
            label="Industry Vertical"
            name="industry"
            value={isOtherIndustry ? 'Other' : formData.industry}
            onChange={handleIndustryChange}
            required
            error={errors.industry}
            placeholder="e.g. Textile & Manufacturing"
            options={industryOptions}
          />

          {/* Headquarters Location */}
          <div className="sm:col-span-1">
            <Input
              label="Headquarters Location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              required
              error={errors.location}
              placeholder="e.g. Chennai, India"
            />
          </div>

          {/* Specify Other Industry (conditionally displayed) */}
          {isOtherIndustry && (
            <div className="sm:col-span-1">
              <Input
                label="Specify Other Industry"
                name="customIndustry"
                value={customIndustry}
                onChange={handleCustomIndustryChange}
                required
                error={errors.industry}
                placeholder="e.g. Textile & Manufacturing"
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. Primary Contact */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Primary Contact
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <Input
            label="Primary Contact Person"
            name="contactPerson"
            value={formData.contactPerson}
            onChange={handleChange}
            required
            error={errors.contactPerson}
            placeholder="e.g. Jonathan Vance"
          />
          <Input
            label="Business Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
            error={errors.email}
            placeholder="e.g. billing@company.com"
          />
          <PhoneInput
            label="Phone Number"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            required
            error={errors.phone}
          />
        </div>
      </div>

      {/* 3. Account Information */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Account Information
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <Select
            label="Subscription Tier"
            name="plan"
            value={formData.plan}
            onChange={handleChange}
            required
            error={errors.plan}
            options={SUBSCRIPTION_PLANS}
          />
          <Select
            label="Account Status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            required
            error={errors.status}
            options={accountStatusOptions}
          />
        </div>
      </div>

      {/* 4. Financial Information */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Financial Information
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <Input
            label="Monthly Recurring Revenue (₹)"
            name="mrr"
            type="number"
            min="0"
            step="any"
            value={formData.mrr}
            onChange={handleChange}
            onKeyDown={(e) => {
              if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                e.preventDefault();
              }
            }}
            required
            error={errors.mrr}
            placeholder="e.g. 12500"
          />
          <Input
            label="Total Lifetime Spend (₹)"
            name="spent"
            type="number"
            min="0"
            step="any"
            value={formData.spent}
            onChange={handleChange}
            onKeyDown={(e) => {
              if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                e.preventDefault();
              }
            }}
            required
            error={errors.spent}
            placeholder="e.g. 145000"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        )}
        <Button
          variant="primary"
          size="sm"
          type="submit"
          isLoading={isLoading}
          disabled={isLoading}
        >
          {initialData ? 'Update Client' : 'Save Client'}
        </Button>
      </div>
    </form>
  );
};

export default CustomerForm;
