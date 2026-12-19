import React from 'react';
import { Sparkles, Bot, TrendingUp, AlertCircle, ArrowUpRight, Zap, CheckCircle2 } from '@/icons/pageIcons';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';

export const AIInsights = () => {
  const recommendations = [];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-primary-900 via-indigo-900 to-slate-900 border border-primary-500/30 text-white relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Bot className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/20 border border-primary-400/30 text-primary-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> MP-X | Connect • Neural Engine
          </div>
          <h1 className="text-sm sm:text-base font-semibold tracking-tight">
            AI Operations & Revenue Insights
          </h1>
        </div>
      </div>

      {/* Recommendations Feed */}
      <div className="space-y-4">
        <h3 className="text-base font-medium text-slate-900 dark:text-slate-100">
          Generated Actionable Insights ({recommendations.length})
        </h3>

        {recommendations.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-sm hover:shadow-md transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 font-bold">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h4 className="text-sm font-medium text-slate-900 dark:text-slate-100">{rec.title}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success" size="sm">Confidence: {rec.confidence}</Badge>
                    <span className="text-xs font-bold text-primary-600 dark:text-primary-400 bg-primary-500/10 px-2.5 py-0.5 rounded-full">
                      {rec.impact}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-10">
                  {rec.summary}
                </p>

                <div className="flex items-center justify-end gap-3 pt-2 pl-10">
                  <Button variant="secondary" size="sm">Dismiss</Button>
                  <Button variant="primary" size="sm" icon={ArrowUpRight} iconPosition="right">
                    Execute Action
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-6">
            <EmptyState
              icon={Sparkles}
              title="No AI insights detected"
              description="System intelligence continuously scans operational telemetry. Predictive signals and recommendations will appear here."
              actionLabel="Trigger Telemetry Analysis"
              onAction={() => alert('Triggering AI anomaly scan...')}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AIInsights;
