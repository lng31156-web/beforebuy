'use client';

import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';

interface InlineEditableTextProps {
  value: string;
  onChange: (nextValue: string) => void;
  accentColor: string;
  className?: string;
}

const PLACEHOLDER_REGEX = /(\[[^\]]+\])/g;

export function InlineEditableText({
  value,
  onChange,
  accentColor,
  className = '',
}: InlineEditableTextProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftPlaceholder, setDraftPlaceholder] = useState('');
  const [editingFull, setEditingFull] = useState(false);
  const [draftFull, setDraftFull] = useState('');

  const parts = value.split(PLACEHOLDER_REGEX);

  const commitPlaceholder = (targetPartIndex: number) => {
    const trimmed = draftPlaceholder.trim();
    if (!trimmed) {
      setEditingIndex(null);
      return;
    }
    const nextParts = parts.map((p, idx) =>
      idx === targetPartIndex ? trimmed : p
    );
    onChange(nextParts.join(''));
    setEditingIndex(null);
    setDraftPlaceholder('');
  };

  const commitFull = () => {
    const trimmed = draftFull.trim();
    if (trimmed) {
      onChange(trimmed);
    }
    setEditingFull(false);
  };

  if (editingFull) {
    return (
      <div className="space-y-2.5">
        <textarea
          value={draftFull}
          onChange={(e) => setDraftFull(e.target.value)}
          rows={3}
          autoFocus
          className="w-full rounded-xl border border-[#0B0F19] bg-white p-3.5 text-[14.5px] font-medium leading-[1.7] text-[#0B0F19] focus:outline-none focus:ring-4 focus:ring-[#0B0F19]/5"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={commitFull}
            style={{ backgroundColor: accentColor }}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
          >
            <Check className="h-3.5 w-3.5" />
            적용 (에셋 즉시 반영)
          </button>
          <button
            type="button"
            onClick={() => setEditingFull(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] hover:text-[#0B0F19]"
          >
            <X className="h-3.5 w-3.5" />
            취소
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <p className={`leading-[1.78] ${className}`}>
        “
        {parts.map((part, idx) => {
          const isPlaceholder = /^\[[^\]]+\]$/.test(part);
          if (!isPlaceholder) {
            return <span key={idx}>{part}</span>;
          }

          if (editingIndex === idx) {
            return (
              <span
                key={idx}
                className="mx-1 inline-flex items-center gap-1 align-middle"
              >
                <input
                  type="text"
                  value={draftPlaceholder}
                  onChange={(e) => setDraftPlaceholder(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitPlaceholder(idx);
                    } else if (e.key === 'Escape') {
                      setEditingIndex(null);
                    }
                  }}
                  placeholder={part.slice(1, -1)}
                  autoFocus
                  className="w-40 rounded-lg border border-[#0B0F19] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#0B0F19]/10"
                />
                <button
                  type="button"
                  onClick={() => commitPlaceholder(idx)}
                  style={{ backgroundColor: accentColor }}
                  className="rounded-lg px-2 py-1 text-[11px] font-bold text-white"
                >
                  적용
                </button>
              </span>
            );
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setEditingIndex(idx);
                setDraftPlaceholder('');
              }}
              title="클릭하여 실제 수치 입력 (PPT · 카드뉴스 즉시 반영)"
              style={{ borderColor: accentColor, color: accentColor }}
              className="mx-0.5 inline-flex items-center gap-1 rounded-lg border border-dashed bg-white/95 px-2 py-0.5 font-mono text-[12px] font-bold transition-all hover:bg-[#0B0F19] hover:text-white"
            >
              <Pencil className="h-2.5 w-2.5" />
              {part}
            </button>
          );
        })}
        ”
      </p>

      <button
        type="button"
        onClick={() => {
          setDraftFull(value);
          setEditingFull(true);
        }}
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] underline decoration-dotted underline-offset-4 transition-colors hover:text-[#0B0F19]"
      >
        <Pencil className="h-3 w-3" />
        문구 전체 직접 편집
      </button>
    </div>
  );
}
