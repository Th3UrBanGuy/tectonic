import { Plus, Trash2, Upload } from 'lucide-react';
import type { CustomButtonActionType, CustomButtonSpec } from '../types/customButton';

interface CustomButtonBuilderProps {
  buttons: CustomButtonSpec[];
  onChange: (next: CustomButtonSpec[]) => void;
  title?: string;
}

const ACTION_OPTIONS: { value: CustomButtonActionType; label: string; placeholder: string }[] = [
  { value: 'external_url', label: 'Open External URL', placeholder: 'https://...' },
  { value: 'file_download', label: 'Download / Open File', placeholder: 'https://... or upload file' },
  { value: 'scroll_section', label: 'Scroll to Section', placeholder: '#projects, #clients, or #wings' },
  { value: 'navigate_page', label: 'Navigate to Page', placeholder: '#company or #contact' },
  { value: 'inspect_project', label: 'Open Project Card', placeholder: 'Project ID (e.g. amader-bazar)' },
  { value: 'copy_text', label: 'Copy Text to Clipboard', placeholder: 'Text or code to copy...' },
  { value: 'mailto', label: 'Open Email Compose', placeholder: 'support@tect0nic.com' },
];

async function readSmallFile(file: File): Promise<string> {
  if (file.size > 1_500_000) {
    throw new Error('File must be under 1.5 MB');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function CustomButtonBuilder({
  buttons,
  onChange,
  title = 'Custom Action Buttons',
}: CustomButtonBuilderProps) {
  const handleAdd = () => {
    const next: CustomButtonSpec = {
      id: `btn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: 'Custom Action',
      actionType: 'external_url',
      target: 'https://',
      variant: 'secondary',
    };
    onChange([...buttons, next]);
  };

  const handleUpdate = (id: string, patch: Partial<CustomButtonSpec>) => {
    onChange(buttons.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const handleRemove = (id: string) => {
    onChange(buttons.filter((b) => b.id !== id));
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10.5px] font-bold tracking-[0.08em] uppercase">
          {title} ({buttons.length})
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 py-1 font-mono text-[10.5px] font-semibold hover:border-[var(--tc-accent)]"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          <span>Add Button</span>
        </button>
      </div>

      {buttons.length === 0 ? (
        <p className="font-mono text-[11px] text-[var(--tc-muted)]">
          No custom buttons yet. Add a button to define its label and click action.
        </p>
      ) : (
        <div className="space-y-2.5">
          {buttons.map((btn) => {
            const actionMeta =
              ACTION_OPTIONS.find((a) => a.value === btn.actionType) || ACTION_OPTIONS[0];
            return (
              <div
                key={btn.id}
                className="space-y-2 rounded-xl border border-[var(--tc-border)] bg-[var(--tc-surface)] p-3"
              >
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="block text-[11px] font-semibold">
                    Button Text
                    <input
                      value={btn.label}
                      onChange={(e) => handleUpdate(btn.id, { label: e.target.value })}
                      placeholder="e.g. Read Whitepaper"
                      className="mt-1 w-full rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1.5 text-xs"
                    />
                  </label>

                  <label className="block text-[11px] font-semibold">
                    On Click Action
                    <select
                      value={btn.actionType}
                      onChange={(e) =>
                        handleUpdate(btn.id, {
                          actionType: e.target.value as CustomButtonActionType,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2 py-1.5 text-xs"
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-[11px] font-semibold">
                    Style
                    <select
                      value={btn.variant || 'secondary'}
                      onChange={(e) =>
                        handleUpdate(btn.id, {
                          variant: e.target.value as 'primary' | 'secondary',
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2 py-1.5 text-xs"
                    >
                      <option value="secondary">Secondary Outline</option>
                      <option value="primary">Primary Solid</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={btn.target}
                    onChange={(e) => handleUpdate(btn.id, { target: e.target.value })}
                    placeholder={actionMeta.placeholder}
                    aria-label="Button click target"
                    className="min-w-0 flex-1 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1.5 font-mono text-[11px]"
                  />

                  {btn.actionType === 'file_download' && (
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1.5 font-mono text-[10.5px] font-semibold">
                      <Upload className="h-3 w-3" aria-hidden="true" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.svg,.md,.txt"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const dataUrl = await readSmallFile(f);
                            handleUpdate(btn.id, { target: dataUrl, fileName: f.name });
                          } catch {
                            // Ignore oversized file
                          }
                        }}
                      />
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemove(btn.id)}
                    aria-label="Remove custom button"
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
