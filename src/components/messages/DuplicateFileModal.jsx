// CHANGES
import React, { useState, useEffect } from 'react';
// CHANGES
import {
  // CHANGES
  X,
  // CHANGES
  FileText,
  // CHANGES
  FileSpreadsheet,
  // CHANGES
  FileArchive,
  // CHANGES
  ImageIcon,
  // CHANGES
  Video,
  // CHANGES
  Eye,
  // CHANGES
  Check,
// CHANGES
} from '@/icons/pageIcons';

// CHANGES
const getFileBadgeInfo = (filename = '', fileType = '') => {
  // CHANGES
  const ext = (filename || '').split('.').pop()?.toLowerCase() || '';
  // CHANGES
  if (ext === 'pdf') {
    // CHANGES
    return { bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60', text: 'text-rose-600 dark:text-rose-400', label: 'PDF', icon: FileText };
  // CHANGES
  }
  // CHANGES
  if (['doc', 'docx'].includes(ext)) {
    // CHANGES
    return { bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/60', text: 'text-[#3155D9] dark:text-blue-400', label: 'DOC', icon: FileText };
  // CHANGES
  }
  // CHANGES
  if (['xls', 'xlsx', 'csv'].includes(ext)) {
    // CHANGES
    return { bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60', text: 'text-emerald-600 dark:text-emerald-400', label: 'XLS', icon: FileSpreadsheet };
  // CHANGES
  }
  // CHANGES
  if (['ppt', 'pptx'].includes(ext)) {
    // CHANGES
    return { bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60', text: 'text-amber-600 dark:text-amber-400', label: 'PPT', icon: FileText };
  // CHANGES
  }
  // CHANGES
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext) || fileType === 'zip') {
    // CHANGES
    return { bg: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900/60', text: 'text-indigo-600 dark:text-indigo-400', label: 'ZIP', icon: FileArchive };
  // CHANGES
  }
  // CHANGES
  if (fileType?.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
    // CHANGES
    return { bg: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/60', text: 'text-purple-600 dark:text-purple-400', label: 'IMG', icon: ImageIcon };
  // CHANGES
  }
  // CHANGES
  if (fileType?.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    // CHANGES
    return { bg: 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60', text: 'text-red-600 dark:text-red-400', label: 'VID', icon: Video };
  // CHANGES
  }
  // CHANGES
  return { bg: 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700', text: 'text-slate-600 dark:text-slate-400', label: ext.toUpperCase().slice(0, 4) || 'FILE', icon: FileText };
// CHANGES
};

// CHANGES
const formatFileSize = (bytes) => {
  // CHANGES
  if (!bytes || isNaN(bytes)) return '0 B';
  // CHANGES
  const k = 1024;
  // CHANGES
  const sizes = ['B', 'KB', 'MB', 'GB'];
  // CHANGES
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  // CHANGES
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i] || 'MB'}`;
// CHANGES
};

// CHANGES
const formatDateTime = (dateStr) => {
  // CHANGES
  if (!dateStr) return 'Recently';
  // CHANGES
  try {
    // CHANGES
    const d = new Date(dateStr);
    // CHANGES
    if (isNaN(d.getTime())) return String(dateStr);
    // CHANGES
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      // CHANGES
      month: 'short',
      // CHANGES
      day: 'numeric',
      // CHANGES
      year: 'numeric',
      // CHANGES
      hour: 'numeric',
      // CHANGES
      minute: 'numeric',
      // CHANGES
      hour12: true,
    // CHANGES
    }).format(d);
  // CHANGES
  } catch {
    // CHANGES
    return String(dateStr);
  // CHANGES
  }
// CHANGES
};

// CHANGES
export const DuplicateFileModal = ({
  // CHANGES
  isOpen,
  // CHANGES
  onClose,
  // CHANGES
  existingFile,
  // CHANGES
  suggestedCopyName,
  // CHANGES
  onUploadCopy,
  // CHANGES
  onShareExisting,
// CHANGES
}) => {
  // CHANGES
  const [selectedOption, setSelectedOption] = useState('copy'); // 'copy' | 'existing'

  // Reset selected option whenever modal opens
  // CHANGES
  useEffect(() => {
    // CHANGES
    if (isOpen) {
      // CHANGES
      setSelectedOption('copy');
    // CHANGES
    }
  // CHANGES
  }, [isOpen]);

  // CHANGES
  if (!isOpen || !existingFile) return null;

  // CHANGES
  const badge = getFileBadgeInfo(existingFile.filename, existingFile.file_type);
  // CHANGES
  const BadgeIcon = badge.icon;

  // CHANGES
  const handleConfirm = () => {
    // CHANGES
    if (selectedOption === 'copy') {
      // CHANGES
      if (onUploadCopy) {
        // CHANGES
        onUploadCopy(suggestedCopyName || `${existingFile.filename}(1)`);
      // CHANGES
      }
    // CHANGES
    } else {
      // CHANGES
      if (onShareExisting) {
        // CHANGES
        onShareExisting();
      // CHANGES
      }
    // CHANGES
    }
  // CHANGES
  };

  // CHANGES
  return (
    // CHANGES
    <div
      // CHANGES
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      // CHANGES
      onClick={onClose}
    // CHANGES
    >
      {/* // CHANGES */}
      <div
        // CHANGES
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform transition-all"
        // CHANGES
        onClick={(e) => e.stopPropagation()}
        // CHANGES
        role="dialog"
        // CHANGES
        aria-modal="true"
        // CHANGES
        aria-labelledby="duplicate-modal-title"
      // CHANGES
      >
        {/* Modal Header */}
        {/* // CHANGES */}
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
          {/* // CHANGES */}
          <h2
            // CHANGES
            id="duplicate-modal-title"
            // CHANGES
            className="text-lg font-medium text-slate-900 dark:text-slate-100"
          // CHANGES
          >
            {/* // CHANGES */}
            This file is already uploaded
          {/* // CHANGES */}
          </h2>
          {/* // CHANGES */}
          <button
            // CHANGES
            type="button"
            // CHANGES
            onClick={onClose}
            // CHANGES
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            // CHANGES
            aria-label="Close dialog"
          // CHANGES
          >
            {/* // CHANGES */}
            <X className="w-4 h-4" />
          {/* // CHANGES */}
          </button>
        {/* // CHANGES */}
        </div>

        {/* Modal Content */}
        {/* // CHANGES */}
        <div className="px-6 py-2">
          {/* Main prompt message */}
          {/* // CHANGES */}
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            {/* // CHANGES */}
            A file with the same name already exists in this chat. Do you want to upload a copy of this file or use the existing file instead?
          {/* // CHANGES */}
          </p>

          {/* Existing File Info Card */}
          {/* // CHANGES */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/60 p-3.5 mb-5 flex items-center justify-between gap-3">
            {/* // CHANGES */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* File Icon Badge */}
              {/* // CHANGES */}
              <div
                // CHANGES
                className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 ${badge.bg} ${badge.text}`}
              // CHANGES
              >
                {/* // CHANGES */}
                <BadgeIcon className="w-5 h-5 mb-0.5" />
              {/* // CHANGES */}
              </div>

              {/* Filename & Metadata */}
              {/* // CHANGES */}
              <div className="min-w-0 flex-1">
                {/* // CHANGES */}
                <p
                  // CHANGES
                  className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate"
                  // CHANGES
                  title={existingFile.filename}
                // CHANGES
                >
                  {/* // CHANGES */}
                  {existingFile.filename}
                {/* // CHANGES */}
                </p>
                {/* // CHANGES */}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {/* // CHANGES */}
                  <span>{formatFileSize(existingFile.file_size)}</span>
                  {/* // CHANGES */}
                  <span>•</span>
                  {/* // CHANGES */}
                  <span>{formatDateTime(existingFile.created_at)}</span>
                  {/* // CHANGES */}
                  {existingFile.uploader_name && (
                    // CHANGES
                    <>
                      {/* // CHANGES */}
                      <span>•</span>
                      {/* // CHANGES */}
                      <span>Uploaded by {existingFile.uploader_name}</span>
                    {/* // CHANGES */}
                    </>
                  // CHANGES
                  )}
                {/* // CHANGES */}
                </p>
              {/* // CHANGES */}
              </div>
            {/* // CHANGES */}
            </div>

            {/* View File Action Option */}
            {/* // CHANGES */}
            {existingFile.attachment_url && (
              // CHANGES
              <a
                // CHANGES
                href={existingFile.attachment_url}
                // CHANGES
                target="_blank"
                // CHANGES
                rel="noopener noreferrer"
                // CHANGES
                className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3155D9] hover:text-[#2544B8] dark:text-blue-400 dark:hover:text-blue-300 px-3 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 transition-colors cursor-pointer"
                // CHANGES
                title="View existing file"
              // CHANGES
              >
                {/* // CHANGES */}
                <Eye className="w-3.5 h-3.5" />
                {/* // CHANGES */}
                <span>View File</span>
              {/* // CHANGES */}
              </a>
            // CHANGES
            )}
          {/* // CHANGES */}
          </div>

          {/* Two Selectable Options (Radio Cards) */}
          {/* // CHANGES */}
          <div className="space-y-3 mb-2">
            {/* Option 1: Upload a copy of this file */}
            {/* // CHANGES */}
            <div
              // CHANGES
              onClick={() => setSelectedOption('copy')}
              // CHANGES
              className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                // CHANGES
                selectedOption === 'copy'
                  // CHANGES
                  ? 'border-[#3155D9] bg-blue-50/50 dark:bg-blue-950/25 ring-1 ring-[#3155D9] shadow-xs'
                  // CHANGES
                  : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40'
              // CHANGES
              }`}
            // CHANGES
            >
              {/* Radio Selector */}
              {/* // CHANGES */}
              <div className="pt-0.5 shrink-0">
                {/* // CHANGES */}
                <input
                  // CHANGES
                  type="radio"
                  // CHANGES
                  id="opt-upload-copy"
                  // CHANGES
                  name="duplicate_file_action"
                  // CHANGES
                  checked={selectedOption === 'copy'}
                  // CHANGES
                  onChange={() => setSelectedOption('copy')}
                  // CHANGES
                  className="w-4 h-4 text-[#3155D9] accent-[#3155D9] cursor-pointer"
                // CHANGES
                />
              {/* // CHANGES */}
              </div>

              {/* Option Details */}
              {/* // CHANGES */}
              <div className="flex-1 min-w-0">
                {/* // CHANGES */}
                <label
                  // CHANGES
                  htmlFor="opt-upload-copy"
                  // CHANGES
                  className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer block"
                // CHANGES
                >
                  {/* // CHANGES */}
                  Upload a copy of this file
                {/* // CHANGES */}
                </label>
                {/* // CHANGES */}
                <div className="mt-1 flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                  {/* // CHANGES */}
                  <span>New filename:</span>
                  {/* // CHANGES */}
                  <span className="font-mono font-medium text-[#3155D9] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md border border-blue-100 dark:border-blue-900/60 text-[11px]">
                    {/* // CHANGES */}
                    {suggestedCopyName}
                  {/* // CHANGES */}
                  </span>
                {/* // CHANGES */}
                </div>
              {/* // CHANGES */}
              </div>
            {/* // CHANGES */}
            </div>

            {/* Option 2: Use the existing file */}
            {/* // CHANGES */}
            <div
              // CHANGES
              onClick={() => setSelectedOption('existing')}
              // CHANGES
              className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                // CHANGES
                selectedOption === 'existing'
                  // CHANGES
                  ? 'border-[#3155D9] bg-blue-50/50 dark:bg-blue-950/25 ring-1 ring-[#3155D9] shadow-xs'
                  // CHANGES
                  : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40'
              // CHANGES
              }`}
            // CHANGES
            >
              {/* Radio Selector */}
              {/* // CHANGES */}
              <div className="pt-0.5 shrink-0">
                {/* // CHANGES */}
                <input
                  // CHANGES
                  type="radio"
                  // CHANGES
                  id="opt-use-existing"
                  // CHANGES
                  name="duplicate_file_action"
                  // CHANGES
                  checked={selectedOption === 'existing'}
                  // CHANGES
                  onChange={() => setSelectedOption('existing')}
                  // CHANGES
                  className="w-4 h-4 text-[#3155D9] accent-[#3155D9] cursor-pointer"
                // CHANGES
                />
              {/* // CHANGES */}
              </div>

              {/* Option Details */}
              {/* // CHANGES */}
              <div className="flex-1 min-w-0">
                {/* // CHANGES */}
                <label
                  // CHANGES
                  htmlFor="opt-use-existing"
                  // CHANGES
                  className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer block"
                // CHANGES
                >
                  {/* // CHANGES */}
                  Use the existing file
                {/* // CHANGES */}
                </label>
                {/* // CHANGES */}
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-normal">
                  {/* // CHANGES */}
                  Share a valid reference to the existing attachment in this chat without uploading again.
                {/* // CHANGES */}
                </p>
              {/* // CHANGES */}
              </div>
            {/* // CHANGES */}
            </div>
          {/* // CHANGES */}
          </div>
        {/* // CHANGES */}
        </div>

        {/* Modal Footer Actions */}
        {/* // CHANGES */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-end gap-3">
          {/* Cancel button */}
          {/* // CHANGES */}
          <button
            // CHANGES
            type="button"
            // CHANGES
            onClick={onClose}
            // CHANGES
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors border border-slate-300 dark:border-slate-600 cursor-pointer"
          // CHANGES
          >
            {/* // CHANGES */}
            Cancel
          {/* // CHANGES */}
          </button>

          {/* Dynamic Action Button: Upload Copy / Share Existing */}
          {/* // CHANGES */}
          <button
            // CHANGES
            type="button"
            // CHANGES
            onClick={handleConfirm}
            // CHANGES
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#3155D9] hover:bg-[#2544B8] shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
          // CHANGES
          >
            {/* // CHANGES */}
            {selectedOption === 'copy' ? 'Upload Copy' : 'Share Existing'}
          {/* // CHANGES */}
          </button>
        {/* // CHANGES */}
        </div>
      {/* // CHANGES */}
      </div>
    {/* // CHANGES */}
    </div>
  // CHANGES
  );
// CHANGES
};

// CHANGES
export default DuplicateFileModal;
