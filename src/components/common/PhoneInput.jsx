import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search } from '@/icons/pageIcons';
import { cn } from '../../utils/cn';
import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES } from '../../utils/phoneCountries';
import {
  getMaximumNationalPhoneNumberLength,
  getNationalPhoneNumberLengthHint,
  getNationalPhoneNumberPlaceholder,
  isNationalPhoneNumberLengthValid,
} from '../../utils/phoneNumberValidation';

const FlagEmoji = ({ code, className }) => (
  <span className={cn('inline-flex items-center justify-center text-[14px] leading-none', className)} aria-hidden="true">
    {String(code || '').toUpperCase().replace(/[A-Z]/g, (letter) =>
      String.fromCodePoint(0x1f1e6 + letter.charCodeAt(0) - 65)
    )}
  </span>
);

const RemoteFlag = ({ code, className }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => setHasError(false), [code]);

  if (hasError) return <FlagEmoji code={code} className={className} />;

  return (
    <img
      src={`https://flagcdn.com/w40/${String(code).toLowerCase()}.png`}
      alt=""
      aria-hidden="true"
      onError={() => setHasError(true)}
      className={cn('object-cover', className)}
    />
  );
};

const FlagIcon = ({ code, className = 'w-5 h-3.5 rounded-[2px] shrink-0 overflow-hidden shadow-xs border border-slate-200/70 dark:border-slate-700/70' }) => {
  switch (code) {
    case 'IN':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="5.33" fill="#FF9933" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#138808" />
          <circle cx="12" cy="8" r="1.8" fill="none" stroke="#000080" strokeWidth="0.7" />
          <circle cx="12" cy="8" r="0.4" fill="#000080" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y="0" width="24" height="2.3" fill="#B22234" />
          <rect y="4.6" width="24" height="2.3" fill="#B22234" />
          <rect y="9.2" width="24" height="2.3" fill="#B22234" />
          <rect y="13.7" width="24" height="2.3" fill="#B22234" />
          <rect width="10.5" height="9.2" fill="#3C3B6E" />
          <circle cx="2.5" cy="2.3" r="0.6" fill="#FFF" />
          <circle cx="5.2" cy="2.3" r="0.6" fill="#FFF" />
          <circle cx="8" cy="2.3" r="0.6" fill="#FFF" />
          <circle cx="3.8" cy="4.6" r="0.6" fill="#FFF" />
          <circle cx="6.6" cy="4.6" r="0.6" fill="#FFF" />
          <circle cx="2.5" cy="6.9" r="0.6" fill="#FFF" />
          <circle cx="5.2" cy="6.9" r="0.6" fill="#FFF" />
          <circle cx="8" cy="6.9" r="0.6" fill="#FFF" />
        </svg>
      );
    case 'GB':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.5" />
          <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
        </svg>
      );
    case 'AE':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect x="6" y="0" width="18" height="5.33" fill="#00732F" />
          <rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF" />
          <rect x="6" y="10.67" width="18" height="5.33" fill="#000000" />
          <rect x="0" y="0" width="6.5" height="16" fill="#FF0000" />
        </svg>
      );
    case 'SG':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="8" fill="#EF3340" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
          <circle cx="5.5" cy="4" r="2.4" fill="#FFFFFF" />
          <circle cx="6.4" cy="4" r="2" fill="#EF3340" />
        </svg>
      );
    case 'AU':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#00008B" />
          <rect width="10" height="8" fill="#012169" />
          <path d="M0 0 L10 8 M10 0 L0 8" stroke="#FFFFFF" strokeWidth="1.4" />
          <path d="M5 0 V8 M0 4 H10" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M5 0 V8 M0 4 H10" stroke="#C8102E" strokeWidth="1.2" />
          <circle cx="17" cy="5" r="0.9" fill="#FFFFFF" />
          <circle cx="19.5" cy="8.5" r="0.8" fill="#FFFFFF" />
          <circle cx="16.5" cy="12" r="1" fill="#FFFFFF" />
          <circle cx="5" cy="12" r="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 'SA':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#006C35" />
          <rect x="5" y="5.5" width="14" height="2" rx="1" fill="#FFFFFF" />
          <rect x="6" y="10" width="12" height="1.4" rx="0.7" fill="#FFFFFF" />
        </svg>
      );
    case 'QA':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#8D1B3D" />
          <polygon points="0,0 7,0 9,2 7,4 9,6 7,8 9,10 7,12 9,14 7,16 0,16" fill="#FFFFFF" />
        </svg>
      );
    case 'OM':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect x="6" y="0" width="18" height="5.33" fill="#FFFFFF" />
          <rect x="6" y="5.33" width="18" height="5.34" fill="#DB161B" />
          <rect x="6" y="10.67" width="18" height="5.33" fill="#008000" />
          <rect x="0" y="0" width="6.5" height="16" fill="#DB161B" />
        </svg>
      );
    case 'KW':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="5.33" fill="#007A3D" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#CE1126" />
          <polygon points="0,0 7,5.33 7,10.67 0,16" fill="#000000" />
        </svg>
      );
    case 'BH':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#CE1126" />
          <polygon points="0,0 7,0 9.5,2.6 7,5.3 9.5,8 7,10.6 9.5,13.3 7,16 0,16" fill="#FFFFFF" />
        </svg>
      );
    case 'MY':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y="0" width="24" height="2.3" fill="#CC0001" />
          <rect y="4.6" width="24" height="2.3" fill="#CC0001" />
          <rect y="9.2" width="24" height="2.3" fill="#CC0001" />
          <rect y="13.7" width="24" height="2.3" fill="#CC0001" />
          <rect width="11" height="9.2" fill="#010066" />
          <circle cx="4.8" cy="4.6" r="2.2" fill="#FFCC00" />
          <circle cx="5.6" cy="4.6" r="1.8" fill="#010066" />
        </svg>
      );
    case 'LK':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#FFBE29" />
          <rect x="1.5" y="1.5" width="3.5" height="13" fill="#00534E" />
          <rect x="5" y="1.5" width="3.5" height="13" fill="#EB7400" />
          <rect x="9.5" y="1.5" width="13" height="13" fill="#8D153A" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="5.33" fill="#000000" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect x="0" width="8" height="16" fill="#002395" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#ED2939" />
        </svg>
      );
    case 'JP':
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
        </svg>
      );
    default:
      return <RemoteFlag key={code} code={code} className={className} />;
  }
};

const parsePhoneValue = (value) => {
  const raw = String(value || '').trim();
  if (!raw) {
    return { country: DEFAULT_PHONE_COUNTRY, digits: '' };
  }

  // Sort by dialCode length descending so +971 matches before +1 or +9
  const preferredSharedCodeRegions = { '+1': 'US', '+7': 'RU', '+39': 'IT', '+44': 'GB', '+47': 'NO', '+358': 'FI' };
  const sorted = [...PHONE_COUNTRIES].sort((a, b) => {
    const dialCodeOrder = b.dialCode.length - a.dialCode.length;
    if (dialCodeOrder !== 0) return dialCodeOrder;
    const preferredRegion = preferredSharedCodeRegions[a.dialCode];
    if (preferredRegion && a.dialCode === b.dialCode) {
      if (a.code === preferredRegion) return -1;
      if (b.code === preferredRegion) return 1;
    }
    return a.name.localeCompare(b.name, 'en');
  });
  const matched = sorted.find((c) => raw.startsWith(c.dialCode));
  if (matched) {
    const digits = raw.slice(matched.dialCode.length).replace(/\D/g, '').slice(0, 15);
    return { country: matched, digits };
  }

  const fallbackDigits = raw.replace(/\D/g, '').slice(0, 15);
  return { country: DEFAULT_PHONE_COUNTRY, digits: fallbackDigits };
};

export const PhoneInput = ({
  label,
  name = 'phone',
  value = '',
  onChange,
  required = false,
  disabled = false,
  error,
  helperText,
  id,
  className = '',
  labelClassName = '',
  onValidationChange,
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : 'contact-phone');
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('IN');
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerWrapperRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const parsed = useMemo(() => parsePhoneValue(value), [value]);

  const selectedCountry = useMemo(
    () => PHONE_COUNTRIES.find((country) => country.code === selectedCode) || DEFAULT_PHONE_COUNTRY,
    [selectedCode]
  );

  const activeCode = value && String(value).trim().startsWith('+')
    ? (String(value).trim().startsWith(selectedCountry.dialCode) ? selectedCountry.code : parsed.country.code)
    : selectedCode;

  const activeCountry = useMemo(
    () => PHONE_COUNTRIES.find((c) => c.code === activeCode) || PHONE_COUNTRIES[0],
    [activeCode]
  );
  const maxDigits = useMemo(
    () => getMaximumNationalPhoneNumberLength(activeCountry.code, activeCountry.digits),
    [activeCountry]
  );
  const lengthHint = useMemo(
    () => getNationalPhoneNumberLengthHint(activeCountry.code, activeCountry.digits),
    [activeCountry]
  );
  const phonePlaceholder = useMemo(
    () => getNationalPhoneNumberPlaceholder(activeCountry.code, activeCountry.digits, activeCountry.example),
    [activeCountry]
  );
  const isLengthValid = isNationalPhoneNumberLengthValid(parsed.digits, activeCountry.code, activeCountry.digits);
  const lengthError = parsed.digits.length >= maxDigits && !isLengthValid
    ? `Use a valid ${activeCountry.name} number length (${lengthHint.replace(/^Enter /, '').toLowerCase()}).`
    : '';

  useEffect(() => {
    onValidationChange?.({
      isValid: parsed.digits.length > 0 && isLengthValid,
      countryName: activeCountry.name,
      lengthHint,
    });
  }, [activeCountry.name, isLengthValid, lengthHint, onValidationChange, parsed.digits.length]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const updateDropdownPosition = useCallback(() => {
    if (!triggerWrapperRef.current) return;
    const rect = triggerWrapperRef.current.getBoundingClientRect();
    const dropdownWidth = Math.min(288, window.innerWidth - 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 270 && spaceAbove > spaceBelow;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - dropdownWidth - 8));

    setDropdownStyle({
      position: 'fixed',
      left: `${left}px`,
      width: `${dropdownWidth}px`,
      ...(openUpward
        ? { bottom: `${window.innerHeight - rect.top + 4}px`, top: 'auto' }
        : { top: `${rect.bottom + 4}px`, bottom: 'auto' }),
    });
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedInsideTrigger = containerRef.current?.contains(event.target);
      const clickedInsideDropdown = dropdownRef.current?.contains(event.target);
      if (!clickedInsideTrigger && !clickedInsideDropdown) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [isOpen, updateDropdownPosition]);

  const emitChange = (country, digits) => {
    const maximumDigits = getMaximumNationalPhoneNumberLength(country.code, country.digits);
    const trimmedDigits = digits.slice(0, maximumDigits);
    const nextValue = trimmedDigits ? `${country.dialCode} ${trimmedDigits}` : '';
    onChange?.({
      target: {
        name,
        value: nextValue,
      },
    });
  };

  const handleCountrySelect = (country) => {
    setSelectedCode(country.code);
    setIsOpen(false);
    setSearchQuery('');
    emitChange(country, parsed.digits);
  };

  const handleNumberChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, maxDigits);
    emitChange(activeCountry, digits);
  };

  return (
    <div ref={containerRef} className={cn('w-full space-y-1 relative', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn('block text-[11.5px] font-medium text-slate-700 dark:text-slate-300', labelClassName)}
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <div
        ref={triggerWrapperRef}
        className={cn(
          'flex items-center w-full rounded-none bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 transition-all duration-200 focus-within:border-primary-500',
          error && 'border-rose-500 focus-within:border-rose-500',
          disabled && 'bg-slate-100 dark:bg-slate-800 opacity-60 cursor-not-allowed'
        )}
      >
        {/* Country Code Selector */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Select country code"
          aria-expanded={isOpen}
          className="flex items-center gap-1.5 pl-2.5 pr-2 py-2 border-r border-slate-200 dark:border-slate-700 text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-none transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <FlagIcon code={activeCountry.code} />
          <span className="tabular-nums">{activeCountry.dialCode}</span>
          <ChevronDown className={cn('w-3.5 h-3.5 text-slate-400 transition-transform', isOpen && 'rotate-180')} />
        </button>

        {/* Phone Number Input */}
        <input
          id={inputId}
          name={name}
          type="tel"
          inputMode="numeric"
          value={parsed.digits}
          onChange={handleNumberChange}
          maxLength={maxDigits}
          required={required}
          disabled={disabled}
          placeholder={phonePlaceholder}
          className="w-full min-w-0 bg-transparent px-3 py-2 text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none tabular-nums"
        />
      </div>

      {/* Country Dropdown (Portal with auto upward/downward flip) */}
      {isOpen &&
        dropdownStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="z-[10002] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden animate-fade-in"
          >
            <div className="p-2 border-b border-slate-100 dark:border-slate-800">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search country or code..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary-500"
                />
              </div>
            </div>

            <div className="max-h-52 overflow-y-auto py-1">
              {filteredCountries.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-slate-400 text-center">
                  No matching countries
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const isSelected = country.code === activeCountry.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleCountrySelect(country)}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FlagIcon code={country.code} />
                        <span className="truncate">{country.name}</span>
                        <span className="text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                          {country.dialCode}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}

      {(error || lengthError) && <p className="text-xs text-rose-500 font-medium">{error || lengthError}</p>}
      {!error && !lengthError && helperText && <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>}
    </div>
  );
};

export default PhoneInput;
