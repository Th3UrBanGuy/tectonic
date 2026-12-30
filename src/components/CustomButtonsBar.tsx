import { useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Layers,
  Mail,
} from 'lucide-react';
import type { CustomButtonSpec } from '../types/customButton';

interface CustomButtonsBarProps {
  buttons?: CustomButtonSpec[];
  onBeforeNavigate?: () => void;
  inverted?: boolean;
  compact?: boolean;
}

export function CustomButtonsBar({
  buttons,
  onBeforeNavigate,
  inverted = false,
  compact = false,
}: CustomButtonsBarProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!buttons || buttons.length === 0) return null;

  const baseClass = compact
    ? 'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10.5px] font-semibold transition-colors whitespace-nowrap'
    : 'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap';

  const getVariantClass = (variant: 'primary' | 'secondary' = 'secondary') => {
    if (variant === 'primary') {
      return inverted
        ? 'bg-white text-[#111111] hover:bg-[#F0287A] hover:text-white'
        : 'bg-[#111111] text-white hover:bg-[#F0287A]';
    }
    return inverted
      ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
      : 'border border-black/20 bg-white/85 text-[#111111] hover:border-[#111111] hover:bg-white';
  };

  const handleAction = async (btn: CustomButtonSpec) => {
    if (btn.actionType === 'scroll_section') {
      onBeforeNavigate?.();
      const selector = btn.target.startsWith('#') ? btn.target : `#${btn.target}`;
      const el = document.querySelector(selector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.hash = selector;
      }
      return;
    }

    if (btn.actionType === 'navigate_page') {
      onBeforeNavigate?.();
      const hash = btn.target.startsWith('#') ? btn.target : `#${btn.target}`;
      window.location.hash = hash;
      return;
    }

    if (btn.actionType === 'inspect_project') {
      onBeforeNavigate?.();
      const projectsEl = document.querySelector('#projects');
      projectsEl?.scrollIntoView({ behavior: 'smooth' });
      window.dispatchEvent(
        new CustomEvent('tectonic:inspect-project', { detail: { projectId: btn.target } }),
      );
      return;
    }

    if (btn.actionType === 'copy_text') {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(btn.target);
        }
      } catch {
        // Ignore clipboard restrictions
      }
      setCopiedId(btn.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === btn.id ? null : curr)), 1800);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {buttons.map((btn) => {
        const cls = `${baseClass} ${getVariantClass(btn.variant)}`;

        if (btn.actionType === 'external_url') {
          return (
            <a
              key={btn.id}
              href={btn.target}
              target="_blank"
              rel="noopener noreferrer"
              className={cls}
            >
              <span>{btn.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          );
        }

        if (btn.actionType === 'file_download') {
          return (
            <a
              key={btn.id}
              href={btn.target}
              target="_blank"
              rel="noopener noreferrer"
              download={btn.fileName || btn.label}
              className={cls}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{btn.label}</span>
            </a>
          );
        }

        if (btn.actionType === 'mailto') {
          const href = btn.target.startsWith('mailto:') ? btn.target : `mailto:${btn.target}`;
          return (
            <a key={btn.id} href={href} className={cls}>
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{btn.label}</span>
            </a>
          );
        }

        return (
          <button
            key={btn.id}
            type="button"
            onClick={() => handleAction(btn)}
            className={cls}
          >
            {btn.actionType === 'copy_text' &&
              (copiedId === btn.id ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              ))}
            {btn.actionType === 'scroll_section' && (
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {btn.actionType === 'inspect_project' && (
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {btn.actionType === 'copy_text' && copiedId === btn.id ? 'Copied!' : btn.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
