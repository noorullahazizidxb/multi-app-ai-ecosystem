import { PDFDocument, StandardFonts, rgb, PDFName, PDFString, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import {
  RESUME_ACCENTS,
  type ResumeAccentId,
  type ResumeData,
  type ResumePaperSize,
  type ResumeTemplateId,
} from './resume-types';

const PAGE_DIMENSIONS: Record<ResumePaperSize, [number, number]> = {
  A4: [595.28, 841.89],
  LETTER: [612, 792],
};

/**
 * Standard PDF Type1 fonts use WinAnsi (Windows-1252) encoding.
 * Normalize any unsupported Unicode glyphs cleanly so text extraction and encoding never fail.
 */
function sanitizeWinAnsi(input: string): string {
  return input
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2022\u00B7]/g, '');
}

function blendWithWhite(colorRgb: [number, number, number], whiteRatio: number): RGB {
  const r = colorRgb[0] * (1 - whiteRatio) + whiteRatio;
  const g = colorRgb[1] * (1 - whiteRatio) + whiteRatio;
  const b = colorRgb[2] * (1 - whiteRatio) + whiteRatio;
  return rgb(r, g, b);
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizeWinAnsi(text).trim();
  if (!clean) return [];

  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];

    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function addUriAnnotation(
  doc: PDFDocument,
  page: PDFPage,
  x: number,
  y: number,
  width: number,
  height: number,
  uri: string,
) {
  const normalizedUri =
    uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('mailto:')
      ? uri
      : `https://${uri}`;

  const linkAnnotation = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [x, y - 2, x + width, y + height + 2],
    Border: [0, 0, 0],
    A: {
      Type: 'Action',
      S: 'URI',
      URI: PDFString.of(normalizedUri),
    },
  });

  const annots = page.node.Annots();
  if (annots) {
    annots.push(doc.context.register(linkAnnotation));
  } else {
    page.node.set(PDFName.of('Annots'), doc.context.obj([doc.context.register(linkAnnotation)]));
  }
}

interface PaletteAndFonts {
  regularFont: PDFFont;
  boldFont: PDFFont;
  italicFont: PDFFont;
  accentColor: RGB;
  accentTintBg: RGB;
  accentTintBorder: RGB;
  inkPrimary: RGB;
  inkSecondary: RGB;
  inkMuted: RGB;
  ruleLight: RGB;
  isClassic: boolean;
  isMinimal: boolean;
}

async function createPaletteAndFonts(
  doc: PDFDocument,
  template: ResumeTemplateId,
  accent: ResumeAccentId,
): Promise<PaletteAndFonts> {
  const isClassic = template === 'wall-street-classic';
  const isMinimal = template === 'principal-minimal';

  const regularFont = await doc.embedFont(isClassic ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(isClassic ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);
  const italicFont = await doc.embedFont(
    isClassic ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique,
  );

  const accentSpec = RESUME_ACCENTS[accent] || RESUME_ACCENTS['executive-navy'];
  const accentColor = rgb(accentSpec.rgb[0], accentSpec.rgb[1], accentSpec.rgb[2]);
  const accentTintBg = blendWithWhite(accentSpec.rgb, 0.955);
  const accentTintBorder = blendWithWhite(accentSpec.rgb, 0.78);

  return {
    regularFont,
    boldFont,
    italicFont,
    accentColor,
    accentTintBg,
    accentTintBorder,
    inkPrimary: rgb(0.07, 0.09, 0.13),
    inkSecondary: rgb(0.22, 0.26, 0.33),
    inkMuted: rgb(0.42, 0.47, 0.54),
    ruleLight: rgb(0.84, 0.87, 0.91),
    isClassic,
    isMinimal,
  };
}

/**
 * Shared executive letterhead renderer for both Resume and Cover Letter PDFs.
 * Keeps single-column reading order and clickable contact URI links.
 */
function drawLetterhead(
  doc: PDFDocument,
  page: PDFPage,
  data: ResumeData,
  palette: PaletteAndFonts,
  pageWidth: number,
  pageHeight: number,
  marginX: number,
  startY: number,
): number {
  const { regularFont, boldFont, italicFont, accentColor, accentTintBg, inkPrimary, inkSecondary, inkMuted, ruleLight, isClassic, isMinimal } =
    palette;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = startY;

  if (!isClassic && !isMinimal) {
    // Executive Modern: subtle full-width top accent bar
    page.drawRectangle({
      x: 0,
      y: pageHeight - 5,
      width: pageWidth,
      height: 5,
      color: accentColor,
    });
  }

  const nameText = sanitizeWinAnsi(data.fullName || 'Candidate Name');
  const headlineText = sanitizeWinAnsi(data.headline?.trim() || '');
  const contactItems: Array<{ label: string; uri?: string }> = [];
  if (data.email.trim()) contactItems.push({ label: sanitizeWinAnsi(data.email.trim()), uri: `mailto:${data.email.trim()}` });
  if (data.phone.trim()) contactItems.push({ label: sanitizeWinAnsi(data.phone.trim()) });
  if (data.location.trim()) contactItems.push({ label: sanitizeWinAnsi(data.location.trim()) });
  if (data.linkedin.trim()) contactItems.push({ label: sanitizeWinAnsi(data.linkedin.trim()), uri: data.linkedin.trim() });
  if (data.website.trim()) contactItems.push({ label: sanitizeWinAnsi(data.website.trim()), uri: data.website.trim() });

  const contactFontSize = 8.7;
  const separator = '  ·  ';
  const sepWidth = regularFont.widthOfTextAtSize(separator, contactFontSize);

  if (isMinimal) {
    // Principal Tech Minimal: soft tinted header card with sharp left accent stripe
    const bandHeight = headlineText ? 64 : 49;
    const bandBottom = cursorY - bandHeight + 16;
    page.drawRectangle({
      x: marginX,
      y: bandBottom,
      width: contentWidth,
      height: bandHeight,
      color: accentTintBg,
    });
    page.drawRectangle({
      x: marginX,
      y: bandBottom,
      width: 3,
      height: bandHeight,
      color: accentColor,
    });

    const innerX = marginX + 12;
    page.drawText(nameText, {
      x: innerX,
      y: cursorY - 2,
      size: 20,
      font: boldFont,
      color: inkPrimary,
    });
    cursorY -= 16;

    if (headlineText) {
      page.drawText(headlineText, {
        x: innerX,
        y: cursorY - 1,
        size: 9.8,
        font: boldFont,
        color: accentColor,
      });
      cursorY -= 14;
    }

    let cx = innerX;
    for (let i = 0; i < contactItems.length; i++) {
      const item = contactItems[i];
      if (i > 0) {
        const nextW = regularFont.widthOfTextAtSize(item.label, contactFontSize) + sepWidth;
        if (cx + nextW > pageWidth - marginX - 10) {
          cursorY -= 11;
          cx = innerX;
        } else {
          page.drawText(separator, { x: cx, y: cursorY - 1, size: contactFontSize, font: regularFont, color: inkMuted });
          cx += sepWidth;
        }
      }
      const w = regularFont.widthOfTextAtSize(item.label, contactFontSize);
      page.drawText(item.label, {
        x: cx,
        y: cursorY - 1,
        size: contactFontSize,
        font: regularFont,
        color: item.uri ? accentColor : inkSecondary,
      });
      if (item.uri) {
        addUriAnnotation(doc, page, cx, cursorY - 1, w, contactFontSize, item.uri);
      }
      cx += w;
    }

    return bandBottom - 10;
  }

  // Executive Modern or Wall Street Classic
  const nameSize = isClassic ? 21 : 23;
  if (isClassic) {
    const trackedName = nameText.toUpperCase();
    const nw = boldFont.widthOfTextAtSize(trackedName, nameSize);
    page.drawText(trackedName, {
      x: Math.max(marginX, (pageWidth - nw) / 2),
      y: cursorY,
      size: nameSize,
      font: boldFont,
      color: inkPrimary,
    });
    cursorY -= 16;
  } else {
    page.drawText(nameText, {
      x: marginX,
      y: cursorY,
      size: nameSize,
      font: boldFont,
      color: inkPrimary,
    });
    cursorY -= 15.5;
  }

  if (headlineText) {
    const headlineSize = 10.4;
    if (isClassic) {
      const hw = italicFont.widthOfTextAtSize(headlineText, headlineSize);
      page.drawText(headlineText, {
        x: Math.max(marginX, (pageWidth - hw) / 2),
        y: cursorY,
        size: headlineSize,
        font: italicFont,
        color: accentColor,
      });
    } else {
      page.drawText(headlineText, {
        x: marginX,
        y: cursorY,
        size: headlineSize,
        font: boldFont,
        color: accentColor,
      });
    }
    cursorY -= 14;
  }

  const totalContactWidth = contactItems.reduce(
    (sum, item, idx) => sum + regularFont.widthOfTextAtSize(item.label, contactFontSize) + (idx > 0 ? sepWidth : 0),
    0,
  );
  let contactX = isClassic ? Math.max(marginX, (pageWidth - totalContactWidth) / 2) : marginX;

  for (let i = 0; i < contactItems.length; i++) {
    const item = contactItems[i];
    if (i > 0) {
      const nextWidth = regularFont.widthOfTextAtSize(item.label, contactFontSize) + sepWidth;
      if (contactX + nextWidth > pageWidth - marginX) {
        cursorY -= 12;
        contactX = marginX;
      } else {
        page.drawText(separator, {
          x: contactX,
          y: cursorY,
          size: contactFontSize,
          font: regularFont,
          color: inkMuted,
        });
        contactX += sepWidth;
      }
    }
    const itemWidth = regularFont.widthOfTextAtSize(item.label, contactFontSize);
    page.drawText(item.label, {
      x: contactX,
      y: cursorY,
      size: contactFontSize,
      font: regularFont,
      color: item.uri ? accentColor : inkSecondary,
    });
    if (item.uri) {
      addUriAnnotation(doc, page, contactX, cursorY, itemWidth, contactFontSize, item.uri);
    }
    contactX += itemWidth;
  }

  cursorY -= 10;
  if (isClassic) {
    // Classic double-rule divider
    page.drawLine({
      start: { x: marginX, y: cursorY },
      end: { x: pageWidth - marginX, y: cursorY },
      thickness: 1.25,
      color: accentColor,
    });
    page.drawLine({
      start: { x: marginX, y: cursorY - 2.6 },
      end: { x: pageWidth - marginX, y: cursorY - 2.6 },
      thickness: 0.4,
      color: ruleLight,
    });
    cursorY -= 7;
  } else {
    page.drawLine({
      start: { x: marginX, y: cursorY },
      end: { x: pageWidth - marginX, y: cursorY },
      thickness: 1.4,
      color: accentColor,
    });
    cursorY -= 4;
  }

  return cursorY;
}

function drawPageFooters(
  pages: PDFPage[],
  candidateName: string,
  font: PDFFont,
  color: RGB,
  ruleColor: RGB,
  pageWidth: number,
  marginX: number,
) {
  if (pages.length <= 1) return;
  const cleanName = sanitizeWinAnsi(candidateName || 'Candidate');
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const footerY = 22;
    p.drawLine({
      start: { x: marginX, y: footerY + 9 },
      end: { x: pageWidth - marginX, y: footerY + 9 },
      thickness: 0.4,
      color: ruleColor,
    });
    p.drawText(cleanName, {
      x: marginX,
      y: footerY,
      size: 7.8,
      font,
      color,
    });
    const pageLabel = `Page ${i + 1} of ${pages.length}`;
    const lw = font.widthOfTextAtSize(pageLabel, 7.8);
    p.drawText(pageLabel, {
      x: pageWidth - marginX - lw,
      y: footerY,
      size: 7.8,
      font,
      color,
    });
  }
}

export interface ExportResumePdfOptions {
  data: ResumeData;
  template: ResumeTemplateId;
  paperSize: ResumePaperSize;
  accent: ResumeAccentId;
}

/**
 * Generates an Elite, single-column, 100% ATS-parsable vector PDF resume.
 * Zero raster images, zero multi-column layout traps, real selectable text in logical reading order.
 */
export async function generateEliteAtsResumePdf({
  data,
  template,
  paperSize,
  accent,
}: ExportResumePdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const [pageWidth, pageHeight] = PAGE_DIMENSIONS[paperSize];
  const palette = await createPaletteAndFonts(doc, template, accent);
  const {
    regularFont,
    boldFont,
    italicFont,
    accentColor,
    accentTintBg,
    inkPrimary,
    inkSecondary,
    inkMuted,
    ruleLight,
    isClassic,
    isMinimal,
  } = palette;

  // Document metadata for ATS & recruiter tools
  const allKeywords = data.skills.flatMap((s) => s.items).slice(0, 30);
  doc.setTitle(`${sanitizeWinAnsi(data.fullName)} - Resume`);
  doc.setAuthor(sanitizeWinAnsi(data.fullName));
  doc.setSubject(sanitizeWinAnsi(data.headline || 'Professional Resume'));
  doc.setKeywords(allKeywords.map(sanitizeWinAnsi));
  doc.setCreator('CareerForge AI — Elite ATS Resume Builder');
  doc.setProducer('pdf-lib Vector ATS Engine');

  const marginX = isMinimal ? 40 : 46;
  const marginTop = isMinimal ? 34 : 40;
  const marginBottom = isMinimal ? 36 : 42;
  const contentWidth = pageWidth - marginX * 2;

  const bodySize = isMinimal ? 9.2 : 9.7;
  const bodyLeading = isMinimal ? 12.8 : 13.8;
  const sectionGap = isMinimal ? 11 : 13.5;

  const pages: PDFPage[] = [];
  let page = doc.addPage([pageWidth, pageHeight]);
  pages.push(page);
  let cursorY = pageHeight - marginTop;

  const startNewPage = () => {
    page = doc.addPage([pageWidth, pageHeight]);
    pages.push(page);
    cursorY = pageHeight - marginTop;

    const contLabel = sanitizeWinAnsi(`${data.fullName}  |  Curriculum Vitae`);
    page.drawText(contLabel, {
      x: marginX,
      y: cursorY + 11,
      size: 8,
      font: italicFont,
      color: inkMuted,
    });
    page.drawLine({
      start: { x: marginX, y: cursorY + 5 },
      end: { x: pageWidth - marginX, y: cursorY + 5 },
      thickness: 0.4,
      color: ruleLight,
    });
    cursorY -= 10;
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < marginBottom) {
      startNewPage();
    }
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(34);
    cursorY -= sectionGap;
    const upper = sanitizeWinAnsi(title.toUpperCase());

    if (isClassic) {
      const titleSize = 10.2;
      const w = boldFont.widthOfTextAtSize(upper, titleSize);
      const centerX = (pageWidth - w) / 2;
      const midY = cursorY + 3.5;
      const flankGap = 10;
      if (centerX - flankGap > marginX + 12) {
        page.drawLine({
          start: { x: marginX, y: midY },
          end: { x: centerX - flankGap, y: midY },
          thickness: 0.65,
          color: ruleLight,
        });
        page.drawLine({
          start: { x: centerX + w + flankGap, y: midY },
          end: { x: pageWidth - marginX, y: midY },
          thickness: 0.65,
          color: ruleLight,
        });
      }
      page.drawText(upper, {
        x: centerX,
        y: cursorY,
        size: titleSize,
        font: boldFont,
        color: accentColor,
      });
      cursorY -= 13;
    } else if (isMinimal) {
      page.drawRectangle({
        x: marginX,
        y: cursorY - 3,
        width: contentWidth,
        height: 15,
        color: accentTintBg,
      });
      page.drawRectangle({
        x: marginX,
        y: cursorY - 3,
        width: 2.5,
        height: 15,
        color: accentColor,
      });
      page.drawText(upper, {
        x: marginX + 7,
        y: cursorY + 1.2,
        size: 9.2,
        font: boldFont,
        color: accentColor,
      });
      cursorY -= 14;
    } else {
      // Executive Modern: crisp left accent bar + dual-tone horizontal rule
      page.drawRectangle({
        x: marginX,
        y: cursorY - 1,
        width: 2.8,
        height: 10.5,
        color: accentColor,
      });
      page.drawText(upper, {
        x: marginX + 7.5,
        y: cursorY,
        size: 10,
        font: boldFont,
        color: inkPrimary,
      });
      cursorY -= 5;
      page.drawLine({
        start: { x: marginX, y: cursorY },
        end: { x: pageWidth - marginX, y: cursorY },
        thickness: 0.6,
        color: ruleLight,
      });
      page.drawLine({
        start: { x: marginX, y: cursorY },
        end: { x: marginX + 44, y: cursorY },
        thickness: 1.4,
        color: accentColor,
      });
      cursorY -= 12.5;
    }
  };

  // ==================== HEADER BLOCK ====================
  cursorY = drawLetterhead(doc, page, data, palette, pageWidth, pageHeight, marginX, cursorY);

  // ==================== PROFESSIONAL SUMMARY ====================
  if (data.summary.trim()) {
    drawSectionHeader('Professional Summary');
    const summaryLines = wrapText(data.summary, regularFont, bodySize, contentWidth);
    for (const line of summaryLines) {
      ensureSpace(bodyLeading);
      page.drawText(line, {
        x: marginX,
        y: cursorY,
        size: bodySize,
        font: regularFont,
        color: inkSecondary,
      });
      cursorY -= bodyLeading;
    }
  }

  // ==================== CORE COMPETENCIES / SKILLS ====================
  const validSkills = data.skills.filter((g) => g.items.length > 0);
  if (validSkills.length > 0) {
    drawSectionHeader('Core Competencies & Technical Skills');
    for (const group of validSkills) {
      const catPrefix = sanitizeWinAnsi(`${group.category}: `);
      const itemsText = sanitizeWinAnsi(group.items.join(' · '));
      const catWidth = boldFont.widthOfTextAtSize(catPrefix, bodySize);
      const fullLines = wrapText(`${catPrefix}${itemsText}`, regularFont, bodySize, contentWidth);

      for (let i = 0; i < fullLines.length; i++) {
        ensureSpace(bodyLeading);
        if (i === 0 && fullLines[0].startsWith(catPrefix)) {
          page.drawText(catPrefix, {
            x: marginX,
            y: cursorY,
            size: bodySize,
            font: boldFont,
            color: isMinimal ? accentColor : inkPrimary,
          });
          const remainder = fullLines[0].slice(catPrefix.length);
          page.drawText(remainder, {
            x: marginX + catWidth,
            y: cursorY,
            size: bodySize,
            font: regularFont,
            color: inkSecondary,
          });
        } else {
          page.drawText(fullLines[i], {
            x: marginX,
            y: cursorY,
            size: bodySize,
            font: regularFont,
            color: inkSecondary,
          });
        }
        cursorY -= bodyLeading;
      }
      cursorY -= 2.2;
    }
  }

  // ==================== PROFESSIONAL EXPERIENCE ====================
  if (data.experience.length > 0) {
    drawSectionHeader('Professional Experience');
    for (let idx = 0; idx < data.experience.length; idx++) {
      const exp = data.experience[idx];
      ensureSpace(46);

      const roleText = sanitizeWinAnsi(exp.role);
      const companyText = sanitizeWinAnsi(exp.company ? exp.company : '');
      const dateText = sanitizeWinAnsi(
        [exp.location, `${exp.startDate} – ${exp.endDate}`].filter(Boolean).join('  |  '),
      );

      const dateSize = bodySize - 0.4;
      const dateWidth = regularFont.widthOfTextAtSize(dateText, dateSize);
      const roleSize = bodySize + 0.7;
      const roleWidth = boldFont.widthOfTextAtSize(roleText, roleSize);
      const companySuffix = companyText ? `  —  ${companyText}` : '';
      const companySuffixWidth = companySuffix ? italicFont.widthOfTextAtSize(companySuffix, bodySize + 0.2) : 0;

      page.drawText(roleText, {
        x: marginX,
        y: cursorY,
        size: roleSize,
        font: boldFont,
        color: inkPrimary,
      });

      page.drawText(dateText, {
        x: pageWidth - marginX - dateWidth,
        y: cursorY,
        size: dateSize,
        font: regularFont,
        color: inkMuted,
      });

      if (companySuffix && roleWidth + companySuffixWidth + dateWidth + 14 <= contentWidth) {
        page.drawText(companySuffix, {
          x: marginX + roleWidth,
          y: cursorY,
          size: bodySize + 0.2,
          font: italicFont,
          color: accentColor,
        });
      } else if (companyText) {
        cursorY -= bodyLeading - 1;
        ensureSpace(bodyLeading);
        page.drawText(companyText, {
          x: marginX,
          y: cursorY,
          size: bodySize + 0.1,
          font: italicFont,
          color: accentColor,
        });
      }

      cursorY -= bodyLeading + 1.5;

      // Bullets with crisp hanging indent
      const bulletSymbol = '•';
      const bulletIndent = 11.5;
      for (const rawBullet of exp.bullets) {
        if (!rawBullet.trim()) continue;
        const wrapped = wrapText(rawBullet, regularFont, bodySize, contentWidth - bulletIndent);
        for (let bIdx = 0; bIdx < wrapped.length; bIdx++) {
          ensureSpace(bodyLeading);
          if (bIdx === 0) {
            page.drawText(bulletSymbol, {
              x: marginX + 2.5,
              y: cursorY,
              size: bodySize,
              font: boldFont,
              color: accentColor,
            });
          }
          page.drawText(wrapped[bIdx], {
            x: marginX + bulletIndent,
            y: cursorY,
            size: bodySize,
            font: regularFont,
            color: inkSecondary,
          });
          cursorY -= bodyLeading;
        }
        cursorY -= 1.6;
      }

      if (idx < data.experience.length - 1) {
        cursorY -= isMinimal ? 5 : 7.5;
      }
    }
  }

  // ==================== EDUCATION ====================
  if (data.education.length > 0) {
    drawSectionHeader('Education');
    for (const edu of data.education) {
      ensureSpace(32);
      const degText = sanitizeWinAnsi(edu.degree);
      const instText = sanitizeWinAnsi(edu.institution);
      const rightText = sanitizeWinAnsi([edu.location, edu.graduationDate].filter(Boolean).join('  |  '));

      const rightWidth = regularFont.widthOfTextAtSize(rightText, bodySize - 0.4);
      const degWidth = boldFont.widthOfTextAtSize(degText, bodySize + 0.3);
      const instSuffix = instText ? `  —  ${instText}` : '';
      const instSuffixWidth = instSuffix ? regularFont.widthOfTextAtSize(instSuffix, bodySize) : 0;

      page.drawText(degText, {
        x: marginX,
        y: cursorY,
        size: bodySize + 0.3,
        font: boldFont,
        color: inkPrimary,
      });

      page.drawText(rightText, {
        x: pageWidth - marginX - rightWidth,
        y: cursorY,
        size: bodySize - 0.4,
        font: regularFont,
        color: inkMuted,
      });

      if (instSuffix && degWidth + instSuffixWidth + rightWidth + 14 <= contentWidth) {
        page.drawText(instSuffix, {
          x: marginX + degWidth,
          y: cursorY,
          size: bodySize,
          font: regularFont,
          color: inkSecondary,
        });
      } else if (instText) {
        cursorY -= bodyLeading - 1;
        ensureSpace(bodyLeading);
        page.drawText(instText, {
          x: marginX,
          y: cursorY,
          size: bodySize,
          font: regularFont,
          color: inkSecondary,
        });
      }
      cursorY -= bodyLeading;

      if (edu.details?.trim()) {
        const detailLines = wrapText(edu.details, italicFont, bodySize - 0.4, contentWidth);
        for (const dl of detailLines) {
          ensureSpace(bodyLeading);
          page.drawText(dl, {
            x: marginX,
            y: cursorY,
            size: bodySize - 0.4,
            font: italicFont,
            color: inkMuted,
          });
          cursorY -= bodyLeading;
        }
      }
      cursorY -= 3.5;
    }
  }

  // ==================== CERTIFICATIONS ====================
  if (data.certifications.length > 0) {
    drawSectionHeader('Certifications & Credentials');
    for (const cert of data.certifications) {
      ensureSpace(bodyLeading + 4);
      const leftText = sanitizeWinAnsi(`${cert.name}  —  ${cert.issuer}`);
      const rightText = sanitizeWinAnsi(cert.year);
      const rw = regularFont.widthOfTextAtSize(rightText, bodySize - 0.4);

      const wrappedLeft = wrapText(leftText, regularFont, bodySize, contentWidth - rw - 14);
      for (let i = 0; i < wrappedLeft.length; i++) {
        ensureSpace(bodyLeading);
        page.drawText(wrappedLeft[i], {
          x: marginX,
          y: cursorY,
          size: bodySize,
          font: regularFont,
          color: inkSecondary,
        });
        if (i === 0) {
          page.drawText(rightText, {
            x: pageWidth - marginX - rw,
            y: cursorY,
            size: bodySize - 0.4,
            font: regularFont,
            color: inkMuted,
          });
        }
        cursorY -= bodyLeading;
      }
    }
  }

  drawPageFooters(pages, data.fullName, regularFont, inkMuted, ruleLight, pageWidth, marginX);
  return doc.save();
}

export interface ExportCoverLetterPdfOptions {
  data: ResumeData;
  companyName: string;
  targetRole: string;
  letterBody: string;
  paperSize: ResumePaperSize;
  accent: ResumeAccentId;
  template?: ResumeTemplateId;
  recipientName?: string;
  dateLabel?: string;
  subjectLine?: string;
  keyHighlights?: string[];
}

/**
 * Generates an Executive Vector PDF Cover Letter paired 1-to-1 with the Resume template & accent.
 * Includes shared letterhead, formal date/recipient block, bold RE: subject strip,
 * optional quantified highlights callout, and executive signature block.
 */
export async function generateCoverLetterPdf({
  data,
  companyName,
  targetRole,
  letterBody,
  paperSize,
  accent,
  template = 'executive-modern',
  recipientName = 'Hiring Committee & Talent Acquisition',
  dateLabel,
  subjectLine,
  keyHighlights = [],
}: ExportCoverLetterPdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const [pageWidth, pageHeight] = PAGE_DIMENSIONS[paperSize];
  const palette = await createPaletteAndFonts(doc, template, accent);
  const {
    regularFont,
    boldFont,
    italicFont,
    accentColor,
    accentTintBg,
    accentTintBorder,
    inkPrimary,
    inkSecondary,
    inkMuted,
    ruleLight,
    isClassic,
  } = palette;

  doc.setTitle(`${sanitizeWinAnsi(data.fullName)} - Cover Letter (${sanitizeWinAnsi(companyName)})`);
  doc.setAuthor(sanitizeWinAnsi(data.fullName));
  doc.setSubject(`Application for ${sanitizeWinAnsi(targetRole)} at ${sanitizeWinAnsi(companyName)}`);
  doc.setCreator('CareerForge AI — Autonomous Job Tailor');
  doc.setProducer('pdf-lib Vector Executive Suite');

  const marginX = 50;
  const marginTop = 44;
  const marginBottom = 46;
  const contentWidth = pageWidth - marginX * 2;

  const pages: PDFPage[] = [];
  let page = doc.addPage([pageWidth, pageHeight]);
  pages.push(page);
  let y = pageHeight - marginTop;

  const startNewPage = () => {
    page = doc.addPage([pageWidth, pageHeight]);
    pages.push(page);
    y = pageHeight - marginTop;
    const contLabel = sanitizeWinAnsi(`${data.fullName}  |  Cover Letter — ${companyName}`);
    page.drawText(contLabel, { x: marginX, y: y + 10, size: 8, font: italicFont, color: inkMuted });
    page.drawLine({
      start: { x: marginX, y: y + 4 },
      end: { x: pageWidth - marginX, y: y + 4 },
      thickness: 0.4,
      color: ruleLight,
    });
    y -= 12;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < marginBottom) {
      startNewPage();
    }
  };

  // ==================== MATCHING LETTERHEAD ====================
  y = drawLetterhead(doc, page, data, palette, pageWidth, pageHeight, marginX, y);
  y -= 18;

  // ==================== DATE & RECIPIENT BLOCK ====================
  const formattedDate = sanitizeWinAnsi(
    dateLabel ||
      new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
  );

  page.drawText(formattedDate, {
    x: marginX,
    y,
    size: 9.8,
    font: regularFont,
    color: inkMuted,
  });
  y -= 18;

  page.drawText(sanitizeWinAnsi(recipientName), {
    x: marginX,
    y,
    size: 10.2,
    font: boldFont,
    color: inkPrimary,
  });
  y -= 13.5;

  page.drawText(sanitizeWinAnsi(companyName), {
    x: marginX,
    y,
    size: 10,
    font: regularFont,
    color: inkSecondary,
  });
  y -= 20;

  // ==================== SUBJECT / REFERENCE STRIP ====================
  const refText = sanitizeWinAnsi(subjectLine || `Application for ${targetRole} — ${companyName}`);
  const rePrefix = 'RE: ';
  const refBoxHeight = 24;
  page.drawRectangle({
    x: marginX,
    y: y - 7,
    width: contentWidth,
    height: refBoxHeight,
    color: accentTintBg,
    borderColor: isClassic ? ruleLight : accentTintBorder,
    borderWidth: 0.5,
  });
  page.drawRectangle({
    x: marginX,
    y: y - 7,
    width: 2.8,
    height: refBoxHeight,
    color: accentColor,
  });

  const reW = boldFont.widthOfTextAtSize(rePrefix, 10);
  page.drawText(rePrefix, {
    x: marginX + 10,
    y: y + 1.5,
    size: 10,
    font: boldFont,
    color: accentColor,
  });
  page.drawText(refText, {
    x: marginX + 10 + reW,
    y: y + 1.5,
    size: 10,
    font: boldFont,
    color: inkPrimary,
  });
  y -= 28;

  // ==================== LETTER BODY ====================
  const bodySize = 10.3;
  const bodyLeading = 15.2;
  const paragraphs = sanitizeWinAnsi(letterBody).split(/\n\s*\n/);

  // Extract trailing sign-off if already included in body, or render clean paragraphs + dedicated signature block
  const cleanedHighlights = keyHighlights.map((h) => sanitizeWinAnsi(h.trim())).filter(Boolean);

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx].trim();
    if (!para) continue;

    // Insert Key Impact Highlights box cleanly right after the opening/middle paragraphs if provided
    if (cleanedHighlights.length > 0 && pIdx === paragraphs.length - 1 && /^(sincerely|best|regards|warmly)/i.test(para)) {
      break;
    }

    const lines = wrapText(para, regularFont, bodySize, contentWidth);
    const isSalutation = pIdx === 0 && /^(dear|hello|to )/i.test(para);
    for (const line of lines) {
      ensureSpace(bodyLeading);
      page.drawText(line, {
        x: marginX,
        y,
        size: bodySize,
        font: isSalutation ? boldFont : regularFont,
        color: isSalutation ? inkPrimary : inkSecondary,
      });
      y -= bodyLeading;
    }
    y -= 8;

    // Render Impact Highlights card after 2nd paragraph
    if (cleanedHighlights.length > 0 && pIdx === 1) {
      const boxInnerWidth = contentWidth - 28;
      let highlightsTextHeight = 20;
      const wrappedHighlights = cleanedHighlights.map((h) => wrapText(h, regularFont, 9.5, boxInnerWidth));
      for (const wh of wrappedHighlights) {
        highlightsTextHeight += wh.length * 13.5 + 3;
      }
      highlightsTextHeight += 8;

      ensureSpace(highlightsTextHeight + 10);
      const boxBottom = y - highlightsTextHeight + 10;

      page.drawRectangle({
        x: marginX,
        y: boxBottom,
        width: contentWidth,
        height: highlightsTextHeight,
        color: accentTintBg,
        borderColor: accentTintBorder,
        borderWidth: 0.6,
      });
      page.drawRectangle({
        x: marginX,
        y: boxBottom,
        width: 2.5,
        height: highlightsTextHeight,
        color: accentColor,
      });

      let hy = y - 6;
      page.drawText('KEY ALIGNMENT & QUANTIFIED IMPACT', {
        x: marginX + 12,
        y: hy,
        size: 8.3,
        font: boldFont,
        color: accentColor,
      });
      hy -= 14;

      for (const wh of wrappedHighlights) {
        for (let li = 0; li < wh.length; li++) {
          if (li === 0) {
            page.drawText('•', { x: marginX + 12, y: hy, size: 9.5, font: boldFont, color: accentColor });
          }
          page.drawText(wh[li], {
            x: marginX + 21,
            y: hy,
            size: 9.5,
            font: regularFont,
            color: inkSecondary,
          });
          hy -= 13.5;
        }
        hy -= 2.5;
      }
      y = boxBottom - 14;
    }
  }

  // ==================== EXECUTIVE SIGNATURE BLOCK ====================
  ensureSpace(64);
  y -= 4;
  page.drawText('Sincerely,', {
    x: marginX,
    y,
    size: 10.3,
    font: regularFont,
    color: inkSecondary,
  });
  y -= 24;

  page.drawLine({
    start: { x: marginX, y: y + 14 },
    end: { x: marginX + 140, y: y + 14 },
    thickness: 0.5,
    color: ruleLight,
  });

  page.drawText(sanitizeWinAnsi(data.fullName || 'Candidate Name'), {
    x: marginX,
    y,
    size: 11.5,
    font: boldFont,
    color: inkPrimary,
  });
  y -= 13;

  if (data.headline.trim()) {
    page.drawText(sanitizeWinAnsi(data.headline.trim()), {
      x: marginX,
      y,
      size: 8.8,
      font: italicFont,
      color: accentColor,
    });
    y -= 12;
  }

  const sigContact = [data.email, data.phone].map((s) => s.trim()).filter(Boolean).join('  ·  ');
  if (sigContact) {
    page.drawText(sanitizeWinAnsi(sigContact), {
      x: marginX,
      y,
      size: 8.5,
      font: regularFont,
      color: inkMuted,
    });
  }

  drawPageFooters(pages, data.fullName, regularFont, inkMuted, ruleLight, pageWidth, marginX);
  return doc.save();
}

export function triggerPdfDownload(bytes: Uint8Array, filename: string) {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
