import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak } from 'docx';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import pptxgen from 'pptxgenjs';
import * as fs from 'fs/promises';
import { ReportStructure } from './content-combiner';
import { logger } from './logger';

export class FormatGenerator {
  async generateDOCX(structure: ReportStructure, outputPath: string): Promise<void> {
    try {
      logger.info('Generating DOCX file', { outputPath });

      // Sanitize all text content
      const cleanStructure = {
        title: this.sanitizeText(structure.title),
        abstract: this.sanitizeText(structure.abstract),
        introduction: this.sanitizeText(structure.introduction),
        methodology: this.sanitizeText(structure.methodology),
        results: this.sanitizeText(structure.results),
        conclusion: this.sanitizeText(structure.conclusion),
      };

      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            // Title Page
            new Paragraph({
              text: cleanStructure.title,
              heading: HeadingLevel.TITLE,
              alignment: AlignmentType.CENTER,
              spacing: {
                before: 400,
                after: 400,
              },
            }),
            new Paragraph({
              text: 'Project Report',
              alignment: AlignmentType.CENTER,
              spacing: {
                after: 200,
              },
            }),
            new Paragraph({
              text: new Date().toLocaleDateString(),
              alignment: AlignmentType.CENTER,
            }),
            
            // Page Break before Abstract
            new Paragraph({
              children: [new PageBreak()],
            }),

            // Abstract Section
            new Paragraph({
              text: 'Abstract',
              heading: HeadingLevel.HEADING_1,
              spacing: {
                before: 240,
                after: 120,
              },
            }),
            ...this.textToParagraphs(cleanStructure.abstract),
            
            // Page Break before Introduction
            new Paragraph({
              children: [new PageBreak()],
            }),

            // Introduction Section
            new Paragraph({
              text: 'Introduction',
              heading: HeadingLevel.HEADING_1,
              spacing: {
                before: 240,
                after: 120,
              },
            }),
            ...this.textToParagraphs(cleanStructure.introduction),
            
            // Page Break before Methodology
            new Paragraph({
              children: [new PageBreak()],
            }),

            // Methodology Section
            new Paragraph({
              text: 'Methodology',
              heading: HeadingLevel.HEADING_1,
              spacing: {
                before: 240,
                after: 120,
              },
            }),
            ...this.textToParagraphs(cleanStructure.methodology),
            
            // Page Break before Results
            new Paragraph({
              children: [new PageBreak()],
            }),

            // Results Section
            new Paragraph({
              text: 'Results',
              heading: HeadingLevel.HEADING_1,
              spacing: {
                before: 240,
                after: 120,
              },
            }),
            ...this.textToParagraphs(cleanStructure.results),
            
            // Page Break before Conclusion
            new Paragraph({
              children: [new PageBreak()],
            }),

            // Conclusion Section
            new Paragraph({
              text: 'Conclusion',
              heading: HeadingLevel.HEADING_1,
              spacing: {
                before: 240,
                after: 120,
              },
            }),
            ...this.textToParagraphs(cleanStructure.conclusion),
          ],
        }],
      });

      const buffer = await Packer.toBuffer(doc);
      await fs.writeFile(outputPath, buffer);

      const stats = await fs.stat(outputPath);
      logger.info('DOCX file generated successfully', { 
        outputPath, 
        size: stats.size 
      });
    } catch (error) {
      logger.error('Failed to generate DOCX file', error as Error, { outputPath });
      throw error;
    }
  }

  async generatePDF(structure: ReportStructure, outputPath: string): Promise<void> {
    try {
      logger.info('Generating PDF file', { outputPath });

      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      // Sanitize all text content
      const cleanStructure = {
        title: this.sanitizeText(structure.title),
        abstract: this.sanitizeText(structure.abstract),
        introduction: this.sanitizeText(structure.introduction),
        methodology: this.sanitizeText(structure.methodology),
        results: this.sanitizeText(structure.results),
        conclusion: this.sanitizeText(structure.conclusion),
      };

      let page = pdfDoc.addPage();
      const { width, height } = page.getSize();
      let yPosition = height - 50;

      const addText = (text: string, size: number, isBold: boolean = false, centered: boolean = false) => {
        const currentFont = isBold ? boldFont : font;
        const lines = this.wrapText(text, width - 100, size, currentFont);
        
        for (const line of lines) {
          if (yPosition < 80) {
            page = pdfDoc.addPage();
            yPosition = height - 50;
          }
          
          const textWidth = currentFont.widthOfTextAtSize(line, size);
          const xPosition = centered ? (width - textWidth) / 2 : 50;
          
          page.drawText(line, {
            x: xPosition,
            y: yPosition,
            size,
            font: currentFont,
            color: rgb(0, 0, 0),
          });
          
          yPosition -= size + 6;
        }
      };

      const addSection = (title: string, content: string, newPage: boolean = false) => {
        if (newPage) {
          page = pdfDoc.addPage();
          yPosition = height - 50;
        } else {
          yPosition -= 20; // Extra spacing between sections
        }
        
        // Section heading
        addText(title, 18, true);
        yPosition -= 10;
        
        // Section content
        addText(content, 11);
      };

      // Title Page
      yPosition = height / 2 + 100;
      addText(cleanStructure.title, 28, true, true);
      yPosition -= 30;
      addText('Project Report', 16, false, true);
      yPosition -= 20;
      addText(new Date().toLocaleDateString(), 12, false, true);

      // Abstract - New Page
      addSection('Abstract', cleanStructure.abstract, true);

      // Introduction - New Page
      addSection('Introduction', cleanStructure.introduction, true);

      // Methodology - New Page
      addSection('Methodology', cleanStructure.methodology, true);

      // Results - New Page
      addSection('Results', cleanStructure.results, true);

      // Conclusion - New Page
      addSection('Conclusion', cleanStructure.conclusion, true);

      const pdfBytes = await pdfDoc.save();
      await fs.writeFile(outputPath, pdfBytes);

      const stats = await fs.stat(outputPath);
      logger.info('PDF file generated successfully', { 
        outputPath, 
        size: stats.size 
      });
    } catch (error) {
      logger.error('Failed to generate PDF file', error as Error, { outputPath });
      throw error;
    }
  }

  async generatePPTX(structure: ReportStructure, outputPath: string): Promise<void> {
    try {
      logger.info('Generating PPTX file', { outputPath });

      const pres = new pptxgen();

      // Sanitize all text content
      const cleanStructure = {
        title: this.sanitizeText(structure.title),
        abstract: this.sanitizeText(structure.abstract),
        introduction: this.sanitizeText(structure.introduction),
        methodology: this.sanitizeText(structure.methodology),
        results: this.sanitizeText(structure.results),
        conclusion: this.sanitizeText(structure.conclusion),
      };

      // Title slide
      const titleSlide = pres.addSlide();
      titleSlide.addText(cleanStructure.title, {
        x: 0.5,
        y: 2.5,
        w: 9,
        h: 1.5,
        fontSize: 44,
        bold: true,
        align: 'center',
        valign: 'middle',
      });

      // Abstract slide
      const abstractSlide = pres.addSlide();
      abstractSlide.addText('Abstract', {
        x: 0.5,
        y: 0.5,
        w: 9,
        h: 0.75,
        fontSize: 32,
        bold: true,
      });
      abstractSlide.addText(this.truncateText(cleanStructure.abstract, 500), {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 4,
        fontSize: 14,
      });

      // Introduction slide
      const introSlide = pres.addSlide();
      introSlide.addText('Introduction', {
        x: 0.5,
        y: 0.5,
        w: 9,
        h: 0.75,
        fontSize: 32,
        bold: true,
      });
      introSlide.addText(this.truncateText(cleanStructure.introduction, 500), {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 4,
        fontSize: 14,
      });

      // Methodology slide
      const methodSlide = pres.addSlide();
      methodSlide.addText('Methodology', {
        x: 0.5,
        y: 0.5,
        w: 9,
        h: 0.75,
        fontSize: 32,
        bold: true,
      });
      methodSlide.addText(this.truncateText(cleanStructure.methodology, 500), {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 4,
        fontSize: 14,
      });

      // Results slide
      const resultsSlide = pres.addSlide();
      resultsSlide.addText('Results', {
        x: 0.5,
        y: 0.5,
        w: 9,
        h: 0.75,
        fontSize: 32,
        bold: true,
      });
      resultsSlide.addText(this.truncateText(cleanStructure.results, 500), {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 4,
        fontSize: 14,
      });

      // Conclusion slide
      const conclusionSlide = pres.addSlide();
      conclusionSlide.addText('Conclusion', {
        x: 0.5,
        y: 0.5,
        w: 9,
        h: 0.75,
        fontSize: 32,
        bold: true,
      });
      conclusionSlide.addText(this.truncateText(cleanStructure.conclusion, 500), {
        x: 0.5,
        y: 1.5,
        w: 9,
        h: 4,
        fontSize: 14,
      });

      await pres.writeFile({ fileName: outputPath });

      const stats = await fs.stat(outputPath);
      logger.info('PPTX file generated successfully', { 
        outputPath, 
        size: stats.size 
      });
    } catch (error) {
      logger.error('Failed to generate PPTX file', error as Error, { outputPath });
      throw error;
    }
  }

  private textToParagraphs(text: string): Paragraph[] {
    // Sanitize text for DOCX
    const cleanText = this.sanitizeText(text);
    
    // Split by double newlines for paragraphs
    const paragraphs = cleanText.split('\n\n').filter(p => p.trim().length > 0);
    
    return paragraphs.map(para => 
      new Paragraph({
        children: [new TextRun(para.trim())],
        spacing: {
          before: 120,
          after: 120,
          line: 360, // 1.5 line spacing
        },
      })
    );
  }

  private sanitizeText(text: string): string {
    // Remove null bytes, control characters, and normalize
    return text
      .replace(/\0/g, '') // Remove null bytes
      .replace(/\r\n/g, '\n') // Normalize line endings
      .replace(/\r/g, '\n')
      .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, '') // Remove control characters except \n
      .trim();
  }

  private wrapText(text: string, maxWidth: number, fontSize: number, font: any): string[] {
    // Sanitize text for PDF: remove null bytes, carriage returns, and non-printable characters
    const cleanText = text
      .replace(/\0/g, '') // Remove null bytes
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F-\x9F]/g, '') // Remove control characters
      .replace(/[^\x20-\x7E\n]/g, ''); // Keep only printable ASCII and newlines
    
    const words = cleanText.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      // Handle newlines within words
      if (word.includes('\n')) {
        const parts = word.split('\n');
        for (let i = 0; i < parts.length; i++) {
          if (i > 0) {
            if (currentLine) lines.push(currentLine);
            currentLine = '';
          }
          if (parts[i]) {
            const testLine = currentLine ? `${currentLine} ${parts[i]}` : parts[i];
            try {
              const testWidth = font.widthOfTextAtSize(testLine, fontSize);
              if (testWidth > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = parts[i];
              } else {
                currentLine = testLine;
              }
            } catch (error) {
              // If width calculation fails, just add the line
              if (currentLine) lines.push(currentLine);
              currentLine = parts[i];
            }
          }
        }
      } else {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        try {
          const testWidth = font.widthOfTextAtSize(testLine, fontSize);
          if (testWidth > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        } catch (error) {
          // If width calculation fails, just add the line
          if (currentLine) lines.push(currentLine);
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  private truncateText(text: string, maxLength: number): string {
    // Sanitize before truncating
    const cleanText = this.sanitizeText(text);
    
    if (cleanText.length <= maxLength) {
      return cleanText;
    }
    return cleanText.substring(0, maxLength - 3) + '...';
  }
}
