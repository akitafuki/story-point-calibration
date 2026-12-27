import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

interface AddIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: {
    key: string;
    summary: string;
    description?: string;
    issueType?: string;
    labels?: string[];
    originalPoints?: number | null;
    cycleTimeDays?: number | null;
  }) => void;
}

export const AddIssueModal: React.FC<AddIssueModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [key, setKey] = useState('');
  const [summary, setSummary] = useState('');
  const [issueType, setIssueType] = useState('Story');
  const [description, setDescription] = useState('');
  const [labelsRaw, setLabelsRaw] = useState('');
  const [originalPoints, setOriginalPoints] = useState('');
  const [cycleTimeDays, setCycleTimeDays] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    onAdd({
      key: key.trim(),
      summary: summary.trim(),
      description: description.trim() || undefined,
      issueType,
      labels: labelsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      originalPoints: originalPoints === '' ? null : Number(originalPoints),
      cycleTimeDays: cycleTimeDays === '' ? null : Number(cycleTimeDays),
    });
    setKey('');
    setSummary('');
    setDescription('');
    setLabelsRaw('');
    setOriginalPoints('');
    setCycleTimeDays('');
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Add Issue Card</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 px-5 py-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Issue Key
              </label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="e.g. ENG-501"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Issue Type
              </label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Story">Story</option>
                <option value="Bug">Bug</option>
                <option value="Task">Task</option>
                <option value="Spike">Spike</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
              Summary <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short description of the work item..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional technical context or acceptance criteria..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Old Points
              </label>
              <input
                type="number"
                step="0.5"
                value={originalPoints}
                onChange={(e) => setOriginalPoints(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Cycle (Days)
              </label>
              <input
                type="number"
                step="0.5"
                value={cycleTimeDays}
                onChange={(e) => setCycleTimeDays(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-300">
                Labels
              </label>
              <input
                type="text"
                value={labelsRaw}
                onChange={(e) => setLabelsRaw(e.target.value)}
                placeholder="api, billing"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            Add to Deck
          </button>
        </div>
      </form>
    </div>
  );
};
