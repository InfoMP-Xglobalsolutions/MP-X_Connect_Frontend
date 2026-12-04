import React, { useState } from 'react';
import {
  FileText,
  LifeBuoy,
  Lock,
  Mail,
  Clock,
} from 'lucide-react';

export const AboutSettings = () => {
  const [activeSection, setActiveSection] = useState('privacy'); // 'privacy' | 'terms' | 'support'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-navigation Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'privacy', label: 'Privacy Policy', icon: Lock },
          { id: 'terms', label: 'Terms of Service', icon: FileText },
          { id: 'support', label: 'Support & Helpdesk', icon: LifeBuoy },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeSection === 'privacy' && (
        <div className="p-6 rounded-2xl bg-slate-50/60 dark:bg-slate-800/40 space-y-4 animate-fade-in text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Lock className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Enterprise Privacy & Data Governance Policy
            </h3>
          </div>
          <p>
            At MP-X Global Solutions, data sovereignty, confidentiality, and operational integrity are paramount.
            This platform adheres to rigorous international standards for workforce and enterprise telemetry management.
          </p>
          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-900 dark:text-slate-100">1. Data Collection & Usage</h4>
            <p className="text-slate-500 dark:text-slate-400">
              Personal identifiable information (PII) collected—including employee rosters, payroll indices, client engagements, and shift attendance—is processed strictly for organizational operations. We never broker, monetize, or transfer corporate telemetry to third parties.
            </p>
            <h4 className="font-bold text-slate-900 dark:text-slate-100">2. Cryptographic Storage & Encryption</h4>
            <p className="text-slate-500 dark:text-slate-400">
              All credentials, session tokens, and financial ledgers utilize salted hashing algorithms and industry-grade AES-256 encryption both in flight (TLS 1.3) and at rest.
            </p>
            <h4 className="font-bold text-slate-900 dark:text-slate-100">3. Role-Based Access Control (RBAC)</h4>
            <p className="text-slate-500 dark:text-slate-400">
              Every data access request is validated against strict role permissions, ensuring staff only access information strictly within their authorized departmental purview.
            </p>
          </div>
        </div>
      )}

      {activeSection === 'terms' && (
        <div className="p-6 rounded-2xl bg-slate-50/60 dark:bg-slate-800/40 space-y-4 animate-fade-in text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Terms of Service & Acceptable Use
            </h3>
          </div>
          <p>
            By accessing or operating the MP-X Enterprise Workspace, all authorized personnel, administrators, and contractors agree to comply with the terms stipulated below.
          </p>
          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-900 dark:text-slate-100">1. Authorized Corporate Access</h4>
            <p className="text-slate-500 dark:text-slate-400">
              User credentials assigned by Super Administrators are non-transferable. Users are strictly responsible for safeguarding their login credentials and adhering to first-time password reset protocols.
            </p>
            <h4 className="font-bold text-slate-900 dark:text-slate-100">2. Telemetry & Audit Trails</h4>
            <p className="text-slate-500 dark:text-slate-400">
              All actions—including ledger updates, project sprint transitions, attendance punch records, and employee additions—are cryptographically logged for corporate compliance and internal auditing.
            </p>
            <h4 className="font-bold text-slate-900 dark:text-slate-100">3. Intellectual Property</h4>
            <p className="text-slate-500 dark:text-slate-400">
              All dashboard software designs, interface workflows, brand marks, and analytics calculation engines remain the exclusive intellectual property of MP-X Global Solutions.
            </p>
          </div>
        </div>
      )}

      {activeSection === 'support' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-6 rounded-2xl bg-slate-50/60 dark:bg-slate-800/40 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <LifeBuoy className="w-4 h-4 text-primary-600 dark:text-primary-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Enterprise Support & Operational Helpdesk
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Need assistance with provisioning, payroll configuration, or report generation? Our engineering and IT support staff are available to assist you.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Mail className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                  <span>Direct Helpdesk Email</span>
                </div>
                <p className="text-xs text-slate-500 font-mono">
                  support@mpx-globalsolutions.com
                </p>
                <p className="text-[11px] text-slate-400">Average response time: &lt; 15 minutes</p>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-800/60 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Support Availability</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                  24/7/365 Dedicated Coverage
                </p>
                <p className="text-[11px] text-slate-400">Priority SLA for Super Administrators</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AboutSettings;
