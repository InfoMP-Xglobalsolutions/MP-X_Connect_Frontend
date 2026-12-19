import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plug, CheckCircle2, XCircle } from '@/icons/pageIcons';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { toggleIntegration } from '../../store/slices/userSlice';

export const IntegrationSettings = () => {
  const dispatch = useDispatch();
  const integrations = useSelector((state) => state.user.systemIntegrations);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
          Third-Party SaaS Integrations
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <div
            key={item.id}
            className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.name}</h4>
                <Badge variant={item.connected ? 'success' : 'neutral'} size="sm" dot>
                  {item.connected ? 'Connected' : 'Disconnected'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
            </div>

            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex justify-end">
              <Button
                variant={item.connected ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => dispatch(toggleIntegration(item.id))}
              >
                {item.connected ? 'Disconnect' : 'Connect Integration'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default IntegrationSettings;
