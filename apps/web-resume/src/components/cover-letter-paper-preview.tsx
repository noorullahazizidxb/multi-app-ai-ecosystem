'use client';

import * as React from 'react';
import {
  RESUME_ACCENTS,
  RESUME_TEMPLATES,
  type ResumeAccentId,
  type ResumeData,
  type ResumePaperSize,
  type ResumeTemplateId,
} from '../lib/resume-types';
import { PaperLetterhead } from './paper-letterhead';

export interface CoverLetterPaperPreviewProps {
  data: ResumeData;
  companyName: string;
  targetRole: string;
  recipientName: string;
  dateLabel: string;
  subjectLine: string;
  letterBody: string;
  keyHighlights: string[];
  template: ResumeTemplateId;
  paperSize: ResumePaperSize;
  accent: ResumeAccentId;
}

/**
 * Executive Cover Letter paper sheet preview, visually paired 1:1 with the Resume template,
 * accent palette, and paper format.
 */
export function CoverLetterPaperPreview({
  data,
  companyName,
  targetRole,
  recipientName,
  dateLabel,
  subjectLine,
  letterBody,
  keyHighlights,
  template,
  paperSize,
  accent,
}: CoverLetterPaperPreviewProps) {
  const accentHex = RESUME_ACCENTS[accent]?.hex || '#1e3a5f';
  const isClassic = template === 'wall-street-classic';
  const isMinimal = template === 'principal-minimal';

  const paragraphs = letterBody
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Strip trailing signature if user kept one in text, since we render a formatted signature block below
  const bodyParagraphs = paragraphs.filter(
    (p, idx) => !(idx === paragraphs.length - 1 && /^(sincerely|best|regards|warmly)/i.test(p)),
  );

  const cleanedHighlights = keyHighlights.map((h) => h.trim()).filter(Boolean);

  return (
    <div
      className={`relative bg-white text-neutral-900 rounded-lg border border-neutral-300/90 shadow-[0_18px_45px_-15px_rgba(15,23,42,0.28)] mx-auto transition-all overflow-hidden ${
        paperSize === 'A4' ? 'max-w-[660px]' : 'max-w-[680px]'
      }`}
      style={{
        fontFamily: isClassic
          ? 'Georgia, "Times New Roman", Times, serif'
          : 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {!isClassic && !isMinimal && <div className="h-1.5 w-full" style={{ backgroundColor: accentHex }} />}

      <div className="p-7 sm:p-9 text-[12.2px] leading-[1.58] text-neutral-700">
        <PaperLetterhead data={data} template={template} accentHex={accentHex} />

        {/* Date & Recipient */}
        <div className="mt-5 mb-4 space-y-2.5 text-[11.5px]">
          <p className="text-neutral-500">{dateLabel}</p>
          <div>
            <p className="font-semibold text-neutral-900">{recipientName || 'Hiring Committee & Talent Acquisition'}</p>
            <p className="text-neutral-600">{companyName || 'Target Company'}</p>
          </div>
        </div>

        {/* RE: Subject Callout Strip */}
        <div
          className="mb-5 px-3 py-2 rounded-r border border-l-[3px] text-[11.5px] font-semibold text-neutral-900"
          style={{
            borderColor: `${accentHex}33`,
            borderLeftColor: accentHex,
            backgroundColor: `${accentHex}0b`,
          }}
        >
          <span className="uppercase tracking-wider mr-1.5" style={{ color: accentHex }}>
            RE:
          </span>
          {subjectLine || `Application for ${targetRole} — ${companyName}`}
        </div>

        {/* Letter Paragraphs + Mid-Letter Key Alignment Callout */}
        <div className="space-y-3.5">
          {bodyParagraphs.map((para, idx) => (
            <React.Fragment key={idx}>
              <p className={idx === 0 && /^(dear|hello|to )/i.test(para) ? 'font-semibold text-neutral-900' : ''}>
                {para}
              </p>

              {cleanedHighlights.length > 0 && idx === 1 && (
                <div
                  className="my-4 px-3.5 py-3 rounded-r-md border border-l-[3px]"
                  style={{
                    borderColor: `${accentHex}38`,
                    borderLeftColor: accentHex,
                    backgroundColor: `${accentHex}0a`,
                  }}
                >
                  <p
                    className="text-[10px] font-bold uppercase tracking-wider mb-1.5"
                    style={{ color: accentHex }}
                  >
                    Key Alignment &amp; Quantified Impact
                  </p>
                  <ul className="space-y-1 text-[11.2px] text-neutral-700 pl-3.5">
                    {cleanedHighlights.map((hl, hIdx) => (
                      <li key={hIdx} className="relative list-none pl-1">
                        <span
                          aria-hidden="true"
                          className="absolute -left-3 top-[0.55em] w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: accentHex }}
                        />
                        {hl}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Executive Sign-Off Block */}
        <div className="mt-6 pt-2">
          <p className="text-neutral-700">Sincerely,</p>
          <div className="mt-5 pt-2 border-t border-neutral-200 w-52">
            <p className="font-bold text-[13px] text-neutral-950">{data.fullName || 'Candidate Name'}</p>
            {data.headline && (
              <p className="text-[10.5px] italic mt-0.5" style={{ color: accentHex }}>
                {data.headline}
              </p>
            )}
            <p className="text-[10px] text-neutral-500 mt-0.5">
              {[data.email, data.phone].map((s) => s.trim()).filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </div>

      {/* Footer Strip */}
      <div className="px-7 py-2 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between text-[10px] text-neutral-500">
        <span>
          {RESUME_TEMPLATES[template].name} Suite · {paperSize === 'A4' ? 'ISO A4' : 'US Letter'}
        </span>
        <span>Paired Letterhead • Vector PDF Ready</span>
      </div>
    </div>
  );
}
