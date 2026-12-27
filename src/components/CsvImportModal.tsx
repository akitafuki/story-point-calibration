import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileJson,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { CalibrationSession, CsvColumnMapping, IssueCard } from '../types';
import {
  buildIssuesFromCsv,
  parseCsvPreview,
  type CsvParsePreview,
} from '../utils/csvParser';
import {
  downloadTextFile,
  generateSampleCsvTemplate,
  parseSessionJson,
} from '../utils/exporters';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportIssues: (issues: IssueCard[], mode: 'replace' | 'append') => void;
  onLoadSample: () => void;
  onLoadSessionJson: (session: CalibrationSession) => void;
}

const MAPPING_FIELDS: { key: keyof CsvColumnMapping; label: string; required?: boolean }[] = [
  { key: 'key', label: 'Issue Key / ID' },
  { key: 'summary', label: 'Summary / Title', required: true },
  { key: 'issueType', label: 'Issue Type (Story, Bug...)' },
  { key: 'description', label: 'Description' },
  { key: 'originalPoints', label: 'Old Story Points' },
  { key: 'cycleTimeDays', label: 'Cycle Time (Days)' },
  { key: 'createdAt', label: 'Created / Started Date' },
  { key: 'resolvedAt', label: 'Resolved / Done Date' },
  { key: 'labels', label: 'Labels / Tags' },
  { key: 'assignee', label: 'Assignee' },
];

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImportIssues,
  onLoadSample,
  onLoadSessionJson,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [preview, setPreview] = useState<CsvParsePreview | null>(null);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [error, setError] = useState<string | null>(null);

  const mappedPreviewCards = useMemo(() => {
    if (!preview || !mapping) return [];
    return buildIssuesFromCsv(
      { ...preview, rows: preview.rows.slice(0, 5) },
      mapping
    );
  }, [preview, mapping]);

  if (!isOpen) return null;

  const resetState = () => {
    setPreview(null);
    setMapping(null);
    setPastedText('');
    setPasteMode(false);
    setError(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleCsvText = (text: string) => {
    setError(null);
    const parsed = parseCsvPreview(text);
    if (parsed.headers.length === 0 || parsed.totalRows === 0) {
      setError('Could not find any data rows in that CSV. Make sure the first row has column headers.');
      return;
    }
    setPreview(parsed);
    setMapping(parsed.suggestedMapping);
  };

  const handleFileSelected = async (file: File) => {
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const snapshot = parseSessionJson(text);
        onLoadSessionJson(snapshot);
        handleClose();
        return;
      }
      handleCsvText(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file.');
    }
  };

  const handleConfirmImport = () => {
    if (!preview || !mapping) return;
    const issues = buildIssuesFromCsv(preview, mapping);
    if (issues.length === 0) {
      setError('No valid issues could be mapped. Make sure Summary or Issue Key is mapped.');
      return;
    }
    onImportIssues(issues, importMode);
    handleClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Import Issues or Load Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% browser-local — your CSV data never leaves this laptop.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
              {error}
            </div>
          )}

          {!preview || !mapping ? (
            <div className="space-y-5">
              {/* Drag & Drop CSV Box */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFileSelected(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30"
              >
                <Upload className="mb-3 h-9 w-9 text-indigo-500 dark:text-indigo-400" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Drop a CSV export here, or click to browse
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Works with Jira CSV exports (auto-detects Issue key, Summary, Story Points,
                  Created/Resolved dates, duplicate Labels) or any spreadsheet CSV.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileSelected(file);
                  }}
                />
              </div>

              {/* Paste CSV/TSV Toggle */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <ClipboardPaste className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    Or paste CSV / spreadsheet rows directly
                  </div>
                  <button
                    type="button"
                    onClick={() => setPasteMode((p) => !p)}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {pasteMode ? 'Hide' : 'Open Paste Box'}
                  </button>
                </div>

                {pasteMode && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={5}
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      placeholder={'Key,Summary,Issue Type,Story Points,Cycle Time\nPROJ-101,Fix login redirect,Bug,2,3'}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => handleCsvText(pastedText)}
                      disabled={!pastedText.trim()}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                    >
                      Parse Pasted Data
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Actions: Sample CSV Template, Load Saved JSON, or Demo Dataset */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'calibration-template.csv',
                      generateSampleCsvTemplate(),
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-sky-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-sky-500 dark:hover:bg-slate-800"
                >
                  <Download className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Sample CSV Template
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Download a ready-to-edit CSV
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-indigo-500 dark:hover:bg-slate-800"
                >
                  <FileJson className="h-5 w-5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Load Session (.json)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Resume a saved board
                    </div>
                  </div>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileSelected(file);
                    }}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onLoadSample();
                    handleClose();
                  }}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-emerald-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-emerald-500 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Sample Kanban Data
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Reset to 15 demo tickets
                    </div>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Step 2: Column Mapping */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                <span className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Found {preview.totalRows} rows and {preview.headers.length} columns. Confirm
                  field mapping below:
                </span>
                <button
                  type="button"
                  onClick={resetState}
                  className="font-semibold text-emerald-800 underline dark:text-emerald-300"
                >
                  Choose another file
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {MAPPING_FIELDS.map(({ key, label, required }) => (
                  <div key={key} className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {label} {required && <span className="text-rose-500">*</span>}
                    </label>
                    <select
                      value={mapping[key] ?? ''}
                      onChange={(e) =>
                        setMapping((prev) =>
                          prev ? { ...prev, [key]: e.target.value || null } : prev
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">— Not mapped —</option>
                      {preview.headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* Preview Table */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Preview (First {mappedPreviewCards.length} Issues)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Key</th>
                        <th className="px-3 py-2">Summary</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Old Pts</th>
                        <th className="px-3 py-2">Cycle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {mappedPreviewCards.map((c) => (
                        <tr key={c.id}>
                          <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600 dark:text-slate-400">
                            {c.key}
                          </td>
                          <td className="max-w-xs truncate px-3 py-2 font-medium text-slate-800 dark:text-slate-100">
                            {c.summary}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">
                            {c.issueType}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">
                            {c.originalPoints ?? '—'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">
                            {c.cycleTimeDays !== null && c.cycleTimeDays !== undefined
                              ? `${c.cycleTimeDays}d`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Replace vs Append */}
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                <span className="font-semibold">Import mode:</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="accent-indigo-600 dark:accent-indigo-400"
                  />
                  Replace current board
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="accent-indigo-600 dark:accent-indigo-400"
                  />
                  Append to Unplaced Deck
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          {preview && mapping && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Import {preview.totalRows} Issues
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
