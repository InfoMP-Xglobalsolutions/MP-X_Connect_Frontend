import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  preferences: {
    language: 'English (US)',
    timezone: 'Asia/Kolkata (IST)',
    currency: 'INR',
    emailNotifications: true,
    pushNotifications: true,
    slackAlerts: false,
    twoFactorAuth: true,
    sessionTimeoutMinutes: 60,
  },
  systemIntegrations: [
    { id: 'int_1', name: 'Slack Workplace', connected: true, icon: 'MessageSquare', desc: 'Push alert channels to #mpx-ops-alerts' },
    { id: 'int_2', name: 'AWS CloudWatch & S3', connected: true, icon: 'Cloud', desc: 'Automatic log forwarding and backup snapshots' },
    { id: 'int_3', name: 'Stripe Billing & Invoicing', connected: true, icon: 'CreditCard', desc: 'Sync customer payments and subscriptions' },
    { id: 'int_4', name: 'GitHub Enterprise', connected: true, icon: 'GitBranch', desc: 'Link deployments and pull requests with tasks' },
    { id: 'int_5', name: 'Salesforce CRM', connected: false, icon: 'Users', desc: 'Bi-directional customer and deal sync' },
    { id: 'int_6', name: 'Jira Software', connected: false, icon: 'Kanban', desc: 'Sync engineering sprints with MP-X Projects' },
  ],
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    updatePreferences: (state, action) => {
      state.preferences = { ...state.preferences, ...action.payload, timezone: 'Asia/Kolkata (IST)' };
    },
    toggleIntegration: (state, action) => {
      const integration = state.systemIntegrations.find(i => i.id === action.payload);
      if (integration) {
        integration.connected = !integration.connected;
      }
    },
  },
});

export const { updatePreferences, toggleIntegration } = userSlice.actions;
export default userSlice.reducer;
