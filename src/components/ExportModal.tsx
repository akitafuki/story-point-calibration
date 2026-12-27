import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import type { CalibrationSession } from '../types';
import {
  downloadTextFile,
  exportSessionToCsv,
  exportSessionToJson,
  exportSessionToMarkdown,
} from '../utils/exporters';

interface ExportModalProps {
  isOpen: boolean;
  session: CalibrationSession;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, session, onClose }) => {
  const [copied, setCopied] = useState(false);

  const markdown = useMemo(() => exportSessionToMarkdown(session), [session]);
  const slug = useMemo(
    () =>
      session.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'calibration-baseline',
    [session.name]
  );

  if (!isOpen) return null;

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Export Calibration Baseline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Share your team’s new reference anchors or save a session backup.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => downloadTextFile(`${slug}.md`, markdown, 'text/markdown;charset=utf-8')}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/40"
            >
              <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Markdown (.md)
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Wiki / Confluence
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${slug}.csv`,
                  exportSessionToCsv(session),
                  'text/csv;charset=utf-8'
                )
              }
              className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/40"
            >
              <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Recalibrated CSV
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                With new buckets
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${slug}.json`,
                  exportSessionToJson(session),
                  'application/json;charset=utf-8'
                )
              }
              className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:border-amber-300 hover:bg-amber-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-amber-500 dark:hover:bg-amber-950/40"
            >
              <FileJson className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Session Backup
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Reload anytime
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 100);
              }}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-slate-500 dark:hover:bg-slate-800"
            >
              <Printer className="h-5 w-5 text-slate-700 dark:text-slate-300" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Print / Save PDF
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Team poster view
              </span>
            </button>
          </div>

          {/* Markdown Preview */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Markdown Reference Guide Preview
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMarkdown()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-slate-100 dark:border-slate-700 dark:bg-slate-950">
              {markdown}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Done
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile(`${slug}.md`, markdown, 'text/markdown;charset=utf-8')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            <Download className="h-3.5 w-3.5" />
            Download Markdown
          </button>
        </div>
      </div>
    </div>
  );
};
