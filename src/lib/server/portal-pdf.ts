import "server-only";

import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

import type { PortalClientSummary, PortalReport } from "@/lib/portal-types";

const pageWidth = 595.28;
const pageHeight = 841.89;
const horizontalMargin = 52;
const topMargin = 60;
const bottomMargin = 54;
const contentWidth = pageWidth - horizontalMargin * 2;

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const normalized = text.replace(/\r\n/g, "\n");
  const paragraphs = normalized.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }

    let currentLine = "";

    for (const word of paragraph.split(/\s+/)) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;

      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        lines.push(currentLine);
      }

      currentLine = word;
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

export async function buildPortalReportPdf(client: PortalClientSummary, report: PortalReport) {
  const document = await PDFDocument.create();
  const regularFont = await document.embedFont(StandardFonts.Helvetica);
  const boldFont = await document.embedFont(StandardFonts.HelveticaBold);
  let page = document.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - topMargin;

  const ensureSpace = (height: number) => {
    if (cursorY - height >= bottomMargin) {
      return;
    }

    page = document.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - topMargin;
  };

  const drawLine = (text: string, options: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const font = options.font ?? regularFont;
    const size = options.size ?? 11;
    const color = options.color ?? rgb(0.2, 0.25, 0.32);
    const lineHeight = size * 1.45;

    ensureSpace(lineHeight);
    page.drawText(text, {
      x: horizontalMargin,
      y: cursorY,
      size,
      font,
      color,
    });
    cursorY -= lineHeight;
  };

  const drawParagraph = (text: string, options: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const font = options.font ?? regularFont;
    const size = options.size ?? 11;
    const color = options.color ?? rgb(0.2, 0.25, 0.32);
    const lineHeight = size * 1.5;
    const lines = wrapText(text, font, size, contentWidth);

    for (const line of lines) {
      ensureSpace(lineHeight);

      if (line) {
        page.drawText(line, {
          x: horizontalMargin,
          y: cursorY,
          size,
          font,
          color,
        });
      }

      cursorY -= lineHeight;
    }
  };

  drawLine("FEZA Disability Services", { font: boldFont, size: 13, color: rgb(0.06, 0.11, 0.19) });
  drawLine(report.title, { font: boldFont, size: 20, color: rgb(0.06, 0.11, 0.19) });
  drawLine(`Reporting period: ${report.periodLabel}`, { size: 11, color: rgb(0.33, 0.38, 0.45) });
  drawLine(`Generated: ${new Date(report.createdAt).toLocaleDateString("en-AU", { dateStyle: "long" })}`, {
    size: 11,
    color: rgb(0.33, 0.38, 0.45),
  });

  cursorY -= 8;
  drawLine(`Participant: ${client.fullName}`, { font: boldFont, size: 11 });
  drawLine(`Participant Code: ${client.participantCode}`, { size: 11 });
  drawLine(`Support Coordinator: ${client.supportCoordinator}`, { size: 11 });

  cursorY -= 12;
  drawLine("Summary", { font: boldFont, size: 14, color: rgb(0.06, 0.11, 0.19) });
  drawParagraph(report.summary, { size: 11 });

  for (const section of report.sections) {
    cursorY -= 6;
    drawLine(section.heading, { font: boldFont, size: 13, color: rgb(0.06, 0.11, 0.19) });
    drawParagraph(section.body, { size: 11 });
  }

  return document.save();
}