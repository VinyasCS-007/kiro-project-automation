import { InputFile } from './file-reader';

export interface ReportStructure {
  title: string;
  abstract: string;
  introduction: string;
  methodology: string;
  results: string;
  conclusion: string;
}

export class ContentCombiner {
  combine(files: InputFile[]): ReportStructure {
    if (files.length === 0) {
      return this.createEmptyStructure();
    }

    // Combine all file contents
    const combinedContent = files.map(f => f.content).join('\n\n');
    
    // Extract or generate title
    const title = this.extractTitle(files) || 'Project Report';
    
    // Distribute content across sections
    const sections = this.distributeContent(combinedContent);

    return {
      title,
      abstract: sections.abstract || '[Abstract section requires content]',
      introduction: sections.introduction || '[Introduction section requires content]',
      methodology: sections.methodology || '[Methodology section requires content]',
      results: sections.results || '[Results section requires content]',
      conclusion: sections.conclusion || '[Conclusion section requires content]',
    };
  }

  private createEmptyStructure(): ReportStructure {
    return {
      title: 'Untitled Report',
      abstract: '[Abstract section requires content]',
      introduction: '[Introduction section requires content]',
      methodology: '[Methodology section requires content]',
      results: '[Results section requires content]',
      conclusion: '[Conclusion section requires content]',
    };
  }

  private extractTitle(files: InputFile[]): string | null {
    // Try to find a title in the first file
    for (const file of files) {
      const lines = file.content.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        // Look for markdown heading or title-like content
        if (trimmed.startsWith('# ')) {
          return trimmed.substring(2).trim();
        }
        if (trimmed.length > 0 && trimmed.length < 100) {
          return trimmed;
        }
      }
    }
    return null;
  }

  private distributeContent(content: string): Partial<ReportStructure> {
    const sections: Partial<ReportStructure> = {};
    
    // Simple heuristic: split content into sections
    const paragraphs = content.split('\n\n').filter(p => p.trim().length > 0);
    
    if (paragraphs.length === 0) {
      return sections;
    }

    // Distribute paragraphs across sections
    const sectionCount = 5; // abstract, intro, methodology, results, conclusion
    const parasPerSection = Math.ceil(paragraphs.length / sectionCount);
    
    let index = 0;
    sections.abstract = paragraphs.slice(index, index + parasPerSection).join('\n\n');
    index += parasPerSection;
    
    sections.introduction = paragraphs.slice(index, index + parasPerSection).join('\n\n');
    index += parasPerSection;
    
    sections.methodology = paragraphs.slice(index, index + parasPerSection).join('\n\n');
    index += parasPerSection;
    
    sections.results = paragraphs.slice(index, index + parasPerSection).join('\n\n');
    index += parasPerSection;
    
    sections.conclusion = paragraphs.slice(index).join('\n\n');

    return sections;
  }
}
