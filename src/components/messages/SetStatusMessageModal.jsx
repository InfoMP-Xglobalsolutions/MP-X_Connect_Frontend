// CHANGES
import React, { useState, useEffect, useMemo } from 'react';
// CHANGES
import { MessageSquare, X, Clock, Loader2, AlertCircle, Check } from '@/icons/pageIcons';
// CHANGES
import Modal from '../common/Modal';
// CHANGES
import messageService from '../../services/messageService';

// CHANGES
export const SetStatusMessageModal = ({
  // CHANGES
  isOpen,
  // CHANGES
  onClose,
  // CHANGES
  currentUserId,
  // CHANGES
  existingStatus,
  // CHANGES
  onStatusSaved,
  // CHANGES
  onStatusCleared,
// CHANGES
}) => {
  // CHANGES
  const [text, setText] = useState('');
  // CHANGES
  const [showWhenMessaging, setShowWhenMessaging] = useState(true);
  // CHANGES
  const [clearAfter, setClearAfter] = useState('today');
  // CHANGES
  const [customDate, setCustomDate] = useState('');
  // CHANGES
  const [customTime, setCustomTime] = useState('');
  // CHANGES
  const [isSaving, setIsSaving] = useState(false);
  // CHANGES
  const [isClearing, setIsClearing] = useState(false);
  // CHANGES
  const [error, setError] = useState(null);

  // CHANGES
  // Initialize form state whenever modal opens or existingStatus changes
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (!isOpen) {
      // CHANGES
      setError(null);
      // CHANGES
      return;
    // CHANGES
    }

    // CHANGES
    if (existingStatus && existingStatus.is_active && existingStatus.status_message) {
      // CHANGES
      setText(existingStatus.status_message || '');
      // CHANGES
      setShowWhenMessaging(Boolean(existingStatus.show_when_messaging));
      // CHANGES
      setClearAfter(existingStatus.clear_after || 'today');
      // CHANGES
      if (existingStatus.clear_after === 'customised' && existingStatus.expires_at) {
        // CHANGES
        const dt = new Date(existingStatus.expires_at);
        // CHANGES
        if (!isNaN(dt.getTime())) {
          // CHANGES
          setCustomDate(dt.toISOString().slice(0, 10));
          // CHANGES
          setCustomTime(dt.toTimeString().slice(0, 5));
        // CHANGES
        }
      // CHANGES
      }
    // CHANGES
    } else {
      // CHANGES
      setText('');
      // CHANGES
      setShowWhenMessaging(true);
      // CHANGES
      setClearAfter('today');
      // CHANGES
      const now = new Date();
      // CHANGES
      now.setHours(now.getHours() + 2);
      // CHANGES
      setCustomDate(now.toISOString().slice(0, 10));
      // CHANGES
      setCustomTime(now.toTimeString().slice(0, 5));
    // CHANGES
    }
    // CHANGES
    setError(null);
  // CHANGES
  }, [isOpen, existingStatus]);

  // CHANGES
  const charsRemaining = 280 - text.length;

  // CHANGES
  const handleSave = async (e) => {
    // CHANGES
    e?.preventDefault?.();
    // CHANGES
    const trimmed = text.trim();
    // CHANGES
    if (!trimmed) {
      // If user saved blank text, clear status message
      // CHANGES
      handleClear();
      // CHANGES
      return;
    // CHANGES
    }

    // CHANGES
    setIsSaving(true);
    // CHANGES
    setError(null);

    // CHANGES
    let customExpiry = null;
    // CHANGES
    if (clearAfter === 'customised') {
      // CHANGES
      if (!customDate || !customTime) {
        // CHANGES
        setError('Please choose a valid date and time for the custom expiration.');
        // CHANGES
        setIsSaving(false);
        // CHANGES
        return;
      // CHANGES
      }
      // CHANGES
      customExpiry = `${customDate}T${customTime}:00`;
    // CHANGES
    }

    // CHANGES
    try {
      // CHANGES
      const res = await messageService.setStatusMessage({
        // CHANGES
        userId: currentUserId,
        // CHANGES
        statusMessage: trimmed,
        // CHANGES
        showWhenMessaging,
        // CHANGES
        clearAfter,
        // CHANGES
        customExpiry,
        // CHANGES
        currentUserId,
      // CHANGES
      });
      // CHANGES
      if (onStatusSaved) {
        // CHANGES
        onStatusSaved(res);
      // CHANGES
      }
      // CHANGES
      onClose();
    // CHANGES
    } catch (err) {
      // CHANGES
      console.error('Failed to save status message:', err);
      // CHANGES
      setError(err?.response?.data?.detail || 'Failed to save status message. Please try again.');
    // CHANGES
    } finally {
      // CHANGES
      setIsSaving(false);
    // CHANGES
    }
  // CHANGES
  };

  // CHANGES
  const handleClear = async () => {
    // CHANGES
    setIsClearing(true);
    // CHANGES
    setError(null);
    // CHANGES
    try {
      // CHANGES
      await messageService.clearStatusMessage(currentUserId, currentUserId);
      // CHANGES
      if (onStatusCleared) {
        // CHANGES
        onStatusCleared();
      // CHANGES
      }
      // CHANGES
      onClose();
    // CHANGES
    } catch (err) {
      // CHANGES
      console.error('Failed to clear status message:', err);
      // CHANGES
      setError(err?.response?.data?.detail || 'Failed to clear status message.');
    // CHANGES
    } finally {
      // CHANGES
      setIsClearing(false);
    // CHANGES
    }
  // CHANGES
  };

  // CHANGES
  const hasExistingMessage = Boolean(
    // CHANGES
    existingStatus && existingStatus.is_active && existingStatus.status_message
  // CHANGES
  );

  // CHANGES
  return (
    // CHANGES
    <Modal
      // CHANGES
      isOpen={isOpen}
      // CHANGES
      onClose={onClose}
      // CHANGES
      title="Set status message"
      // CHANGES
      maxWidth="max-w-md"
    // CHANGES
    >
      {/* // CHANGES */}
      <form onSubmit={handleSave} className="space-y-4 pt-1">
        {/* // CHANGES */}
        {error && (
          // CHANGES
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-rose-700 dark:text-rose-400 text-xs animate-fade-in">
            {/* // CHANGES */}
            <AlertCircle className="w-4 h-4 shrink-0" />
            {/* // CHANGES */}
            <span className="flex-1 font-medium">{error}</span>
            {/* // CHANGES */}
            <button
              // CHANGES
              type="button"
              // CHANGES
              onClick={() => setError(null)}
              // CHANGES
              className="p-1 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded cursor-pointer"
            // CHANGES
            >
              {/* // CHANGES */}
              <X className="w-3.5 h-3.5" />
            {/* // CHANGES */}
            </button>
          {/* // CHANGES */}
          </div>
        // CHANGES
        )}

        {/* // CHANGES */}
        {/* Status Message Text Area with Live Counter */}
        {/* // CHANGES */}
        <div className="space-y-1.5">
          {/* // CHANGES */}
          <div className="relative">
            {/* // CHANGES */}
            <textarea
              // CHANGES
              value={text}
              // CHANGES
              onChange={(e) => setText(e.target.value.slice(0, 280))}
              // CHANGES
              placeholder="Type a status message..."
              // CHANGES
              maxLength={280}
              // CHANGES
              rows={4}
              // CHANGES
              className="w-full px-3.5 py-3 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3155D9] focus:border-transparent transition-all resize-none"
              // CHANGES
              autoFocus
            // CHANGES
            />
          {/* // CHANGES */}
          </div>
          {/* // CHANGES */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            {/* // CHANGES */}
            <span>Teams-style status note</span>
            {/* // CHANGES */}
            <span className={charsRemaining <= 20 ? 'text-amber-500 font-semibold' : ''}>
              {/* // CHANGES */}
              {charsRemaining} / 280
            {/* // CHANGES */}
            </span>
          {/* // CHANGES */}
          </div>
        {/* // CHANGES */}
        </div>

        {/* // CHANGES */}
        {/* Checkbox: Show when people message me */}
        {/* // CHANGES */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80">
          {/* // CHANGES */}
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            {/* // CHANGES */}
            <input
              // CHANGES
              type="checkbox"
              // CHANGES
              checked={showWhenMessaging}
              // CHANGES
              onChange={(e) => setShowWhenMessaging(e.target.checked)}
              // CHANGES
              className="mt-0.5 w-4 h-4 rounded text-[#3155D9] border-slate-300 dark:border-slate-600 focus:ring-[#3155D9] cursor-pointer"
            // CHANGES
            />
            {/* // CHANGES */}
            <div className="min-w-0 flex-1">
              {/* // CHANGES */}
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                {/* // CHANGES */}
                Show when people message me
              {/* // CHANGES */}
              </span>
              {/* // CHANGES */}
              <span className="text-[11px] text-slate-400 block mt-0.5 leading-snug">
                {/* // CHANGES */}
                People will see your status message when they message you or @mention you in chat.
              {/* // CHANGES */}
              </span>
            {/* // CHANGES */}
            </div>
          {/* // CHANGES */}
          </label>
        {/* // CHANGES */}
        </div>

        {/* // CHANGES */}
        {/* Clear status message after dropdown */}
        {/* // CHANGES */}
        <div className="space-y-1.5">
          {/* // CHANGES */}
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {/* // CHANGES */}
            Clear status message after
          {/* // CHANGES */}
          </label>
          {/* // CHANGES */}
          <select
            // CHANGES
            value={clearAfter}
            // CHANGES
            onChange={(e) => setClearAfter(e.target.value)}
            // CHANGES
            className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#3155D9] cursor-pointer"
          // CHANGES
          >
            {/* // CHANGES */}
            <option value="never">Never</option>
            {/* // CHANGES */}
            <option value="today">Today</option>
            {/* // CHANGES */}
            <option value="1 hour">1 hour</option>
            {/* // CHANGES */}
            <option value="4 hours">4 hours</option>
            {/* // CHANGES */}
            <option value="this week">This week</option>
            {/* // CHANGES */}
            <option value="customised">Customised</option>
          {/* // CHANGES */}
          </select>
        {/* // CHANGES */}
        </div>

        {/* // CHANGES */}
        {/* Custom Date & Time Picker (if Customised is chosen) */}
        {/* // CHANGES */}
        {clearAfter === 'customised' && (
          // CHANGES
          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 space-y-2.5 animate-fade-in">
            {/* // CHANGES */}
            <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
              {/* // CHANGES */}
              Select expiration date and time
            {/* // CHANGES */}
            </p>
            {/* // CHANGES */}
            <div className="grid grid-cols-2 gap-2">
              {/* // CHANGES */}
              <div>
                {/* // CHANGES */}
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  {/* // CHANGES */}
                  Date
                {/* // CHANGES */}
                </label>
                {/* // CHANGES */}
                <input
                  // CHANGES
                  type="date"
                  // CHANGES
                  value={customDate}
                  // CHANGES
                  onChange={(e) => setCustomDate(e.target.value)}
                  // CHANGES
                  min={new Date().toISOString().slice(0, 10)}
                  // CHANGES
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                // CHANGES
                />
              {/* // CHANGES */}
              </div>
              {/* // CHANGES */}
              <div>
                {/* // CHANGES */}
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  {/* // CHANGES */}
                  Time
                {/* // CHANGES */}
                </label>
                {/* // CHANGES */}
                <input
                  // CHANGES
                  type="time"
                  // CHANGES
                  value={customTime}
                  // CHANGES
                  onChange={(e) => setCustomTime(e.target.value)}
                  // CHANGES
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                // CHANGES
                />
              {/* // CHANGES */}
              </div>
            {/* // CHANGES */}
            </div>
          {/* // CHANGES */}
          </div>
        // CHANGES
        )}

        {/* // CHANGES */}
        {/* Buttons: Cancel and Save (and Clear if previously set) */}
        {/* // CHANGES */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* // CHANGES */}
          <div>
            {/* // CHANGES */}
            {hasExistingMessage && (
              // CHANGES
              <button
                // CHANGES
                type="button"
                // CHANGES
                onClick={handleClear}
                // CHANGES
                disabled={isClearing || isSaving}
                // CHANGES
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:underline transition-colors disabled:opacity-50 cursor-pointer"
              // CHANGES
              >
                {/* // CHANGES */}
                {isClearing ? 'Clearing...' : 'Clear message'}
              {/* // CHANGES */}
              </button>
            // CHANGES
            )}
          {/* // CHANGES */}
          </div>

          {/* // CHANGES */}
          <div className="flex items-center gap-2">
            {/* // CHANGES */}
            <button
              // CHANGES
              type="button"
              // CHANGES
              onClick={onClose}
              // CHANGES
              disabled={isSaving || isClearing}
              // CHANGES
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
            // CHANGES
            >
              {/* // CHANGES */}
              Cancel
            {/* // CHANGES */}
            </button>
            {/* // CHANGES */}
            <button
              // CHANGES
              type="submit"
              // CHANGES
              disabled={isSaving || isClearing}
              // CHANGES
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#3155D9] hover:bg-[#2544b8] rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            // CHANGES
            >
              {/* // CHANGES */}
              {isSaving ? (
                // CHANGES
                <>
                  {/* // CHANGES */}
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {/* // CHANGES */}
                  <span>Saving...</span>
                {/* // CHANGES */}
                </>
              // CHANGES
              ) : (
                // CHANGES
                <span>Done</span>
              // CHANGES
              )}
            {/* // CHANGES */}
            </button>
          {/* // CHANGES */}
          </div>
        {/* // CHANGES */}
        </div>
      {/* // CHANGES */}
      </form>
    {/* // CHANGES */}
    </Modal>
  // CHANGES
  );
// CHANGES
};

// CHANGES
export default SetStatusMessageModal;
