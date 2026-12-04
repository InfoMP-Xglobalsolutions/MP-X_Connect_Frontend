import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { updatePreferences } from '../../store/slices/userSlice';

export const GeneralSettings = () => {
  const dispatch = useDispatch();
  const preferences = useSelector((state) => state.user.preferences);
  const [appName, setAppName] = useState('MP-X | Connect');
  const [timezone, setTimezone] = useState(preferences.timezone);
  const [currency, setCurrency] = useState(preferences.currency);
  const [domain, setDomain] = useState('mp-xglobal.com');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    dispatch(updatePreferences({ timezone, currency, domain, dateFormat }));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          General Workspace Configuration
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <Input
          label="Workspace Instance Name"
          value={appName}
          onChange={(e) => setAppName(e.target.value)}
          placeholder="MP-X | Connect"
          required
        />
        <Select
          label="Primary Operating Currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          options={[
            { label: 'INR (₹)', value: 'INR' },
            { label: 'USD ($)', value: 'USD' },
            { label: 'EUR (€)', value: 'EUR' },
            { label: 'GBP (£)', value: 'GBP' },
            { label: 'JPY (¥)', value: 'JPY' },
          ]}
        />
        <Select
          label="Default Timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          options={[
            'Asia/Kolkata (IST)',
            'America/Los_Angeles (PST)',
            'America/New_York (EST)',
            'Europe/London (GMT)',
            'Europe/Berlin (CET)',
            'Asia/Singapore (SGT)',
            'Asia/Dubai (GST)',
          ]}
        />
        <Input
          label="Support Contact Email"
          defaultValue="ops-support@mpx-globalsolutions.com"
          placeholder="ops-support@mpx-globalsolutions.com"
        />
        <Input
          label="Organization Domain"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="mp-xglobal.com"
        />
        <Select
          label="System Date Format"
          value={dateFormat}
          onChange={(e) => setDateFormat(e.target.value)}
          options={[
            'DD/MM/YYYY',
            'MM/DD/YYYY',
            'YYYY-MM-DD',
            'DD MMM YYYY',
          ]}
        />
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
        {saved ? (
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            ✓ General settings saved!
          </span>
        ) : <span />}
        <Button variant="primary" size="md" type="submit">
          Save Settings
        </Button>
      </div>
    </form>
  );
};

export default GeneralSettings;
