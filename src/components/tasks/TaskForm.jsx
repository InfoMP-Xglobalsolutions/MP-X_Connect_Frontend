import React, { useState, useEffect } from 'react';
import Input from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';
import { employeeService } from '../../services/employeeService';
import { projectService } from '../../services/projectService';

const formatToISODate = (val) => {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const ddmmyyyy = trimmed.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/);
    if (ddmmyyyy) {
      return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
    }
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const TaskForm = ({ initialData, onSubmit, onCancel, isLoading }) => {
  const [employeesList, setEmployeesList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectName: '',
    assignee: '',
    reviewerName: '',
    priority: '',
    status: 'todo',
    progress: 0,
    task_progress: 0,
    efficiency_status: '0%',
    efficiencyStatus: '0%',
    dueDate: '',
    tagsString: '',
  });

  useEffect(() => {
    employeeService.getEmployees()
      .then((data) => setEmployeesList(data || []))
      .catch((err) => console.error('Failed fetching employees for TaskForm:', err));
    projectService.getProjects()
      .then((data) => setProjectsList(data || []))
      .catch((err) => console.error('Failed fetching projects for TaskForm:', err));
  }, []);

  const matchedProject = projectsList.find(
    (p) =>
      (p.title || p.project_title || p.name || '').trim().toLowerCase() ===
      (formData.projectName || '').trim().toLowerCase()
  );
  const matchedProjectDueDate = formatToISODate(
    matchedProject?.dueDate || matchedProject?.due_date || matchedProject?.deadline || ''
  );

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        projectName: initialData.projectName || initialData.project_association || initialData.project || '',
        tagsString: initialData.tags ? initialData.tags.join(', ') : '',
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'projectName') {
      const proj = projectsList.find(
        (p) => (p.title || p.project_title || p.name || '').trim().toLowerCase() === value.trim().toLowerCase()
      );
      const pDue = formatToISODate(proj?.dueDate || proj?.due_date || proj?.deadline || '');
      setFormData(prev => ({
        ...prev,
        projectName: value,
        dueDate: (!prev.dueDate || (pDue && prev.dueDate > pDue)) ? (pDue || prev.dueDate) : prev.dueDate,
      }));
      return;
    }
    if (name === 'dueDate') {
      if (matchedProjectDueDate && value && value > matchedProjectDueDate) {
        setFormData(prev => ({ ...prev, dueDate: matchedProjectDueDate }));
        return;
      }
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const finalDueDate = formData.dueDate || matchedProjectDueDate || '';
    if (matchedProjectDueDate && finalDueDate && finalDueDate > matchedProjectDueDate) {
      alert(`Task due date cannot exceed project due date (${matchedProjectDueDate}). Only dates up to ${matchedProjectDueDate} can be selected.`);
      return;
    }

    const tags = formData.tagsString
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const isCompleted = formData.status === 'done';
    const isTodo = formData.status === 'todo';
    const numProg = isCompleted ? 100 : (isTodo ? 0 : (formData.progress !== undefined ? Number(formData.progress) : 0));

    onSubmit({
      ...formData,
      dueDate: finalDueDate,
      progress: numProg,
      task_progress: numProg,
      efficiency_status: `${numProg}%`,
      efficiencyStatus: `${numProg}%`,
      is_sprint_task: false,
      isSprintTask: false,
      tags,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Task Title"
        name="title"
        value={formData.title}
        onChange={handleChange}
        required
        placeholder="e.g. Implement Webhook retry queue with exponential backoff"
      />

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Task Description & Acceptance Criteria
        </label>
        <textarea
          name="description"
          rows="3"
          value={formData.description}
          onChange={handleChange}
          placeholder="Details, steps, and prerequisites..."
          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Input
            label="Project Association (Required for Kanban Board)"
            name="projectName"
            list="task-form-project-list"
            value={formData.projectName}
            onChange={handleChange}
            required
            placeholder="Select project or type name..."
          />
          <datalist id="task-form-project-list">
            {projectsList.map((p) => {
              const pTitle = p.title || p.project_title || p.name;
              return <option key={p.id || p.project_id || pTitle} value={pTitle} />;
            })}
          </datalist>
        </div>

        <Input
          label="Assignee Name"
          name="assignee"
          list="task-form-employee-list"
          value={formData.assignee}
          onChange={handleChange}
          placeholder="Select employee or type name..."
        />

        <datalist id="task-form-employee-list">
          {employeesList.map((emp) => (
            <option key={emp.id || emp.name} value={emp.name || emp.full_name} />
          ))}
        </datalist>

        <Select
          label="Priority"
          name="priority"
          placeholder="Select Priority"
          value={formData.priority}
          onChange={handleChange}
          options={[
            { label: 'High', value: 'high' },
            { label: 'Medium', value: 'medium' },
            { label: 'Low', value: 'low' },
          ]}
        />

        <Select
          label="Status Column"
          name="status"
          value={formData.status}
          onChange={handleChange}
          options={[
            { label: 'To Do / Backlog', value: 'todo' },
            { label: 'In Progress', value: 'in_progress' },
            { label: 'Testing', value: 'testing' },
            { label: 'Review', value: 'review' },
            { label: 'Completed', value: 'done' },
            ...(() => {
              try {
                const saved = localStorage.getItem('mpx_kanban_custom_columns');
                if (saved) {
                  const parsed = JSON.parse(saved);
                  if (Array.isArray(parsed)) {
                    return parsed.map((c) => ({ label: c.title, value: c.id }));
                  }
                }
              } catch {}
              return [];
            })(),
          ]}
        />

        <Input
          label="Due Date"
          name="dueDate"
          type="date"
          value={formData.dueDate || matchedProjectDueDate || ''}
          max={matchedProjectDueDate || undefined}
          onChange={handleChange}
        />

        <Input
          label="Tags (Comma separated)"
          name="tagsString"
          value={formData.tagsString}
          onChange={handleChange}
          placeholder="e.g. Backend, Redis, Security"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        {onCancel && (
          <Button variant="secondary" size="md" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" size="md" type="submit" isLoading={isLoading}>
          {initialData ? 'Update Task' : 'Create Task'}
        </Button>
      </div>
    </form>
  );
};

export default TaskForm;
