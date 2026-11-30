'use client';

import * as React from 'react';
import {
  RESUME_ACCENTS,
  RESUME_TEMPLATES,
  resumeToPlainText,
  type ResumeAccentId,
  type ResumeData,
  type ResumePaperSize,
  type ResumeTemplateId,
} from '../lib/resume-types';
import { PaperLetterhead } from './paper-letterhead';

export interface ResumePaperPreviewProps {
  data: ResumeData;
  template: ResumeTemplateId;
  paperSize: ResumePaperSize;
  accent: ResumeAccentId;
  viewMode: 'visual' | 'ats-text';
}

export function ResumePaperPreview({
  data,
  template,
  paperSize,
  accent,
  viewMode,
}: ResumePaperPreviewProps) {
  const accentHex = RESUME_ACCENTS[accent]?.hex || '#1e3a5f';
  const isClassic = template === 'wall-street-classic';
  const isMinimal = template === 'principal-minimal';

  if (viewMode === 'ats-text') {
    return (
      <div className="rounded-xl border border-border bg-neutral-950 text-emerald-300 p-5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap shadow-inner max-h-[760px] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-800 text-[10px] uppercase tracking-wider text-neutral-400">
          <span>ATS Raw Linear Text Stream (100% Machine-Readable)</span>
          <span>Single-Column UTF-8 / WinAnsi</span>
        </div>
        {resumeToPlainText(data)}
      </div>
    );
  }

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
      {/* Executive Modern top accent bar */}
      {!isClassic && !isMinimal && <div className="h-1.5 w-full" style={{ backgroundColor: accentHex }} />}

      <div className={isMinimal ? 'p-6 sm:p-7 text-[11.5px] leading-[1.42]' : 'p-7 sm:p-9 text-[12px] leading-[1.48]'}>
        <PaperLetterhead data={data} template={template} accentHex={accentHex} />

        {/* Summary */}
        {data.summary.trim() && (
          <section className={isMinimal ? 'mb-3.5' : 'mb-4'}>
            <SectionHeading title="Professional Summary" accentHex={accentHex} template={template} />
            <p className="text-neutral-700 leading-[1.52]">{data.summary}</p>
          </section>
        )}

        {/* Skills */}
        {data.skills.some((s) => s.items.length > 0) && (
          <section className={isMinimal ? 'mb-3.5' : 'mb-4'}>
            <SectionHeading
              title="Core Competencies & Technical Skills"
              accentHex={accentHex}
              template={template}
            />
            <div className="space-y-1.5">
              {data.skills
                .filter((g) => g.items.length > 0)
                .map((group) => (
                  <div
                    key={group.id}
                    className={
                      isMinimal
                        ? 'grid grid-cols-1 sm:grid-cols-[155px_1fr] gap-x-2 text-neutral-700'
                        : 'text-neutral-700'
                    }
                  >
                    <span
                      className="font-semibold text-neutral-900"
                      style={isMinimal ? { color: accentHex } : undefined}
                    >
                      {group.category}
                      {!isMinimal && ': '}
                    </span>
                    <span>{group.items.join(' · ')}</span>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Experience */}
        {data.experience.length > 0 && (
          <section className={isMinimal ? 'mb-3.5' : 'mb-4'}>
            <SectionHeading title="Professional Experience" accentHex={accentHex} template={template} />
            <div className={isMinimal ? 'space-y-3' : 'space-y-4'}>
              {data.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <div>
                      <span className="font-bold text-neutral-950 text-[12.5px]">{exp.role}</span>
                      {exp.company && (
                        <span className="italic font-medium" style={{ color: accentHex }}>
                          {' '}
                          — {exp.company}
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] text-neutral-500 tabular-nums shrink-0">
                      {[exp.location, `${exp.startDate} – ${exp.endDate}`].filter(Boolean).join(' | ')}
                    </span>
                  </div>
                  <ul className="mt-1.5 space-y-1 pl-4 text-neutral-700">
                    {exp.bullets.filter((b) => b.trim()).map((bullet, bIdx) => (
                      <li key={bIdx} className="relative pl-1.5 list-none">
                        <span
                          aria-hidden="true"
                          className="absolute -left-3.5 top-[0.5em] w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: accentHex }}
                        />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {data.education.length > 0 && (
          <section className={isMinimal ? 'mb-3.5' : 'mb-4'}>
            <SectionHeading title="Education" accentHex={accentHex} template={template} />
            <div className="space-y-2">
              {data.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <div>
                      <span className="font-bold text-neutral-950">{edu.degree}</span>
                      <span className="text-neutral-700"> — {edu.institution}</span>
                    </div>
                    <span className="text-[10.5px] text-neutral-500 tabular-nums shrink-0">
                      {[edu.location, edu.graduationDate].filter(Boolean).join(' | ')}
                    </span>
                  </div>
                  {edu.details && <p className="text-[11px] italic text-neutral-600 mt-0.5">{edu.details}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certifications */}
        {data.certifications.length > 0 && (
          <section>
            <SectionHeading
              title="Certifications & Credentials"
              accentHex={accentHex}
              template={template}
            />
            <div className="space-y-1">
              {data.certifications.map((cert) => (
                <div key={cert.id} className="flex items-baseline justify-between gap-3 text-neutral-700">
                  <span>
                    <strong className="text-neutral-900">{cert.name}</strong> — {cert.issuer}
                  </span>
                  <span className="text-[10.5px] text-neutral-500 tabular-nums shrink-0">{cert.year}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Paper Footer Strip */}
      <div className="px-7 py-2 bg-neutral-50 border-t border-neutral-200 flex items-center justify-between text-[10px] text-neutral-500">
        <span>
          {RESUME_TEMPLATES[template].name} · {paperSize === 'A4' ? 'ISO A4 (210 × 297 mm)' : 'US Letter (8.5 × 11 in)'}
        </span>
        <span>Vector Single-Column • 100% ATS Parsable</span>
      </div>
    </div>
  );
}

function SectionHeading({
  title,
  accentHex,
  template,
}: {
  title: string;
  accentHex: string;
  template: ResumeTemplateId;
}) {
  if (template === 'wall-street-classic') {
    return (
      <div className="flex items-center gap-3 mb-2.5">
        <div className="flex-1 h-px bg-neutral-300" />
        <h3 className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: accentHex }}>
          {title}
        </h3>
        <div className="flex-1 h-px bg-neutral-300" />
      </div>
    );
  }

  if (template === 'principal-minimal') {
    return (
      <h3
        className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-1 mb-2 border-l-[2.5px] rounded-r"
        style={{
          color: accentHex,
          borderLeftColor: accentHex,
          backgroundColor: `${accentHex}0d`,
        }}
      >
        {title}
      </h3>
    );
  }

  return (
    <div className="mb-2.5">
      <div className="flex items-center gap-2 pb-1">
        <span className="w-[3px] h-3.5 rounded-full inline-block" style={{ backgroundColor: accentHex }} />
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-neutral-900">{title}</h3>
      </div>
      <div className="relative h-px bg-neutral-200">
        <div className="absolute left-0 top-0 h-[1.5px] w-12" style={{ backgroundColor: accentHex }} />
      </div>
    </div>
  );
}
