import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import { Plus, Check, ArrowLeft, ArrowRight } from '@/icons/pageIcons';

const PRESET_STATUSES = [
  { title: 'On Hold', color: 'bg-amber-500', placement: 'before_done', positionType: 'before', target: 'done' },
  { title: 'Blocked', color: 'bg-rose-500', placement: 'before_done', positionType: 'before', target: 'done' },
  { title: 'Client Review', color: 'bg-indigo-500', placement: 'before_done', positionType: 'before', target: 'done' },
  { title: 'Design / UI', color: 'bg-pink-500', placement: 'before_done', positionType: 'after', target: 'todo' },
  { title: 'Staging', color: 'bg-teal-500', placement: 'before_done', positionType: 'after', target: 'testing' },
  { title: 'Ready for Release', color: 'bg-cyan-500', placement: 'before_done', positionType: 'before', target: 'done' },
  { title: 'Under Investigation', color: 'bg-orange-500', placement: 'before_done', positionType: 'after', target: 'todo' },
  { title: 'Archived', color: 'bg-slate-500', placement: 'end', positionType: 'after', target: 'done' },
];

export const AddKanbanStatusModal = ({
  isOpen,
  onClose,
  onSave,
  initialData = null,
  existingColumns = [],
}) => {
  const [title, setTitle] = useState('');
  const [color, setColor] = useState('bg-indigo-500');
  const [positionType, setPositionType] = useState('before'); // 'before' | 'after'
  const [targetColumnId, setTargetColumnId] = useState('done');
  const [error, setError] = useState('');

  const isEditing = Boolean(initialData?.id);

  // Available reference columns: exclude the column itself when editing
  const availableColumns = useMemo(() => {
    const list = (existingColumns || []).filter((col) => !isEditing || col.id !== initialData?.id);
    return list.length > 0 ? list : existingColumns;
  }, [existingColumns, isEditing, initialData?.id]);

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setTitle(initialData.title || '');
      setColor(initialData.color || 'bg-indigo-500');
      setError('');

      if (initialData.positionType && initialData.targetColumnId) {
        setPositionType(initialData.positionType);
        setTargetColumnId(initialData.targetColumnId);
      } else {
        // Compute relative position based on current column index in existingColumns
        const curIdx = existingColumns.findIndex((c) => c.id === initialData.id);
        if (curIdx !== -1) {
          if (curIdx < existingColumns.length - 1) {
            // There is a column following it -> it is "Before" that column
            setPositionType('before');
            setTargetColumnId(existingColumns[curIdx + 1]?.id || 'done');
          } else if (curIdx > 0) {
            // It is the last column -> it is "After" the previous column
            setPositionType('after');
            setTargetColumnId(existingColumns[curIdx - 1]?.id || 'done');
          } else {
            setPositionType('before');
            setTargetColumnId(existingColumns[1]?.id || 'done');
          }
        } else if (initialData.placement === 'end') {
          setPositionType('after');
          setTargetColumnId('done');
        } else {
          setPositionType('before');
          const doneCol = existingColumns.find(
            (c) => c.id === 'done' || c.title?.toLowerCase().includes('complet')
          );
          setTargetColumnId(doneCol ? doneCol.id : (existingColumns[existingColumns.length - 1]?.id || 'done'));
        }
      }
    } else {
      setTitle('');
      setColor('bg-indigo-500');
      setPositionType('before');
      const doneCol = existingColumns.find(
        (c) => c.id === 'done' || c.title?.toLowerCase().includes('complet')
      );
      setTargetColumnId(doneCol ? doneCol.id : (existingColumns[existingColumns.length - 1]?.id || 'done'));
      setError('');
    }
  }, [initialData, isOpen, existingColumns]);

  const targetCol = useMemo(() => {
    return (
      availableColumns.find((c) => c.id === targetColumnId) ||
      availableColumns.find((c) => c.id === 'done' || c.title?.toLowerCase().includes('complet')) ||
      availableColumns[availableColumns.length - 1]
    );
  }, [availableColumns, targetColumnId]);

  const handleSelectPreset = (preset) => {
    setTitle(preset.title);
    setColor(preset.color);

    const doneCol = availableColumns.find(
      (c) => c.id === 'done' || c.title?.toLowerCase().includes('complet')
    );
    const todoCol = availableColumns.find(
      (c) => c.id === 'todo' || c.title?.toLowerCase().includes('todo') || c.title?.toLowerCase().includes('backlog')
    );
    const testCol = availableColumns.find(
      (c) => c.id === 'testing' || c.title?.toLowerCase().includes('test')
    );

    if (preset.target === 'todo' && todoCol) {
      setPositionType(preset.positionType || 'after');
      setTargetColumnId(todoCol.id);
    } else if (preset.target === 'testing' && testCol) {
      setPositionType(preset.positionType || 'after');
      setTargetColumnId(testCol.id);
    } else if (preset.placement === 'end') {
      setPositionType('after');
      setTargetColumnId(doneCol ? doneCol.id : (availableColumns[availableColumns.length - 1]?.id || 'done'));
    } else {
      setPositionType('before');
      setTargetColumnId(doneCol ? doneCol.id : (availableColumns[availableColumns.length - 1]?.id || 'done'));
    }
    setError('');
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError('Please enter a status name.');
      return;
    }

    // Check duplicate titles (excluding currently edited column)
    const isDuplicate = existingColumns.some((col) => {
      if (isEditing && col.id === initialData?.id) return false;
      return col.title?.trim().toLowerCase() === cleanTitle.toLowerCase();
    });

    if (isDuplicate) {
      setError('A status column with this name already exists.');
      return;
    }

    // Generate unique column ID if not editing
    const id = isEditing
      ? initialData.id
      : `custom_${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}`;

    const resolvedTargetId = targetCol?.id || targetColumnId || 'done';

    onSave({
      id,
      title: cleanTitle,
      color,
      positionType,
      targetColumnId: resolvedTargetId,
      placement: positionType === 'after' && resolvedTargetId === 'done' ? 'end' : 'before_done',
      isCustom: true,
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Status Column' : 'Add New Status Column'}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
        {/* Preset Suggestions (only in add mode) */}
        {!isEditing && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Quick Preset Statuses:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_STATUSES.map((preset) => {
                const isSelected = title.toLowerCase() === preset.title.toLowerCase();
                return (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 border-primary-300 dark:border-primary-700 ring-1 ring-primary-500/20'
                        : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{preset.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Status Title Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Status Name <span className="text-rose-500">*</span>
          </label>
          <Input
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. On Hold, Blocked, Ready for Deploy..."
            error={error}
          />
        </div>

        {/* Column Placement Options (Before or After which status) */}
        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Column Position
          </label>

          {/* Before or After Cards with embedded status selection */}
          <div className="grid grid-cols-2 gap-2.5 items-start">
            {/* Before Status Card */}
            <div
              onClick={() => setPositionType('before')}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                positionType === 'before'
                  ? 'bg-white dark:bg-slate-900 border-primary-500 dark:border-primary-500 ring-2 ring-primary-500/20 shadow-sm'
                  : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                  <ArrowLeft className="w-3.5 h-3.5 text-primary-500" />
                  <span>Before Status</span>
                </div>
                <span
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    positionType === 'before'
                      ? 'border-primary-500 bg-primary-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {positionType === 'before' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </div>

              {positionType === 'before' ? (
                <div className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
                  <select
                    autoFocus
                    value={targetCol?.id || targetColumnId}
                    onChange={(e) => setTargetColumnId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer shadow-sm"
                  >
                    {availableColumns.map((col) => (
                      <option key={col.id} value={col.id}>
                        Before: {col.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Insert column before a selected status
                </div>
              )}
            </div>

            {/* After Status Card */}
            <div
              onClick={() => setPositionType('after')}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                positionType === 'after'
                  ? 'bg-white dark:bg-slate-900 border-primary-500 dark:border-primary-500 ring-2 ring-primary-500/20 shadow-sm'
                  : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5 text-primary-500" />
                  <span>After Status</span>
                </div>
                <span
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    positionType === 'after'
                      ? 'border-primary-500 bg-primary-500 text-white'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {positionType === 'after' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </div>

              {positionType === 'after' ? (
                <div className="mt-2 space-y-1" onClick={(e) => e.stopPropagation()}>
                  <select
                    autoFocus
                    value={targetCol?.id || targetColumnId}
                    onChange={(e) => setTargetColumnId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer shadow-sm"
                  >
                    {availableColumns.map((col) => (
                      <option key={col.id} value={col.id}>
                        After: {col.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Insert column after a selected status
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Column Header Preview */}
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <label className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Live Column Preview:
          </label>
          <div className="p-3 bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                {title.trim() || 'New Status Title'}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                0
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {positionType === 'before' ? 'Before' : 'After'} "{targetCol?.title || 'Completed'}"
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" icon={isEditing ? Check : Plus}>
            {isEditing ? 'Save Changes' : 'Add Status'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddKanbanStatusModal;
