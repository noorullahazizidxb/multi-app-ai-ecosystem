'use client';

import * as React from 'react';
import { type ResumeData, type ResumeTemplateId } from '../lib/resume-types';

export interface PaperLetterheadProps {
  data: ResumeData;
  template: ResumeTemplateId;
  accentHex: string;
}

/**
 * Shared executive letterhead used across both the live Resume Paper Preview
 * and the Cover Letter Paper Preview for 1:1 visual & PDF parity.
 */
export function PaperLetterhead({ data, template, accentHex }: PaperLetterheadProps) {
  const isClassic = template === 'wall-street-classic';
  const isMinimal = template === 'principal-minimal';

  const contacts = [data.email, data.phone, data.location, data.linkedin, data.website]
    .map((v) => v.trim())
    .filter(Boolean);

  if (isMinimal) {
    return (
      <header
        className="mb-4 px-3.5 py-3 rounded-r-md border-l-[3px]"
        style={{
          borderLeftColor: accentHex,
          backgroundColor: `${accentHex}0d`,
        }}
      >
        <h2 className="text-[21px] font-bold tracking-tight text-neutral-950 leading-tight">
          {data.fullName || 'Your Name'}
        </h2>
        {data.headline && (
          <p className="mt-0.5 text-[12px] font-semibold" style={{ color: accentHex }}>
            {data.headline}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-neutral-600">
          {contacts.map((item, idx) => (
            <React.Fragment key={`${item}-${idx}`}>
              <span
                className={
                  item.includes('@') || item.includes('.')
                    ? 'font-medium underline decoration-neutral-300 underline-offset-2'
                    : ''
                }
                style={item.includes('@') || item.includes('.') ? { color: accentHex } : undefined}
              >
                {item}
              </span>
              {idx < contacts.length - 1 && <span className="text-neutral-400">·</span>}
            </React.Fragment>
          ))}
        </div>
      </header>
    );
  }

  return (
    <header className={`pb-3 mb-4 ${isClassic ? 'text-center' : 'text-left'}`}>
      <h2
        className={`font-bold text-neutral-950 leading-tight ${
          isClassic ? 'text-[22px] uppercase tracking-[0.08em]' : 'text-[24px] tracking-tight'
        }`}
      >
        {data.fullName || 'Your Name'}
      </h2>
      {data.headline && (
        <p
          className={`mt-1 text-[12.5px] ${isClassic ? 'italic' : 'font-semibold'}`}
          style={{ color: accentHex }}
        >
          {data.headline}
        </p>
      )}
      <div
        className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-neutral-600 ${
          isClassic ? 'justify-center' : 'justify-start'
        }`}
      >
        {contacts.map((item, idx) => (
          <React.Fragment key={`${item}-${idx}`}>
            <span
              className={
                item.includes('@') || item.includes('.')
                  ? 'underline decoration-neutral-300 underline-offset-2'
                  : ''
              }
              style={item.includes('@') || item.includes('.') ? { color: accentHex } : undefined}
            >
              {item}
            </span>
            {idx < contacts.length - 1 && <span className="text-neutral-400">·</span>}
          </React.Fragment>
        ))}
      </div>

      {isClassic ? (
        <div className="mt-3 space-y-[2.5px]">
          <div className="h-[1.5px] w-full" style={{ backgroundColor: accentHex }} />
          <div className="h-[0.5px] w-full bg-neutral-300" />
        </div>
      ) : (
        <div className="mt-3 h-[1.5px] w-full" style={{ backgroundColor: accentHex }} />
      )}
    </header>
  );
}
