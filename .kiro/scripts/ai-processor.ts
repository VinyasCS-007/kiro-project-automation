import { ReportStructure } from './content-combiner';
import { logger } from './logger';

export class AIProcessor {
  private apiKey: string;
  private model: string;
  private retryAttempts: number;
  private retryDelayMs: number;

  constructor(
    apiKey: string = process.env.OPENAI_API_KEY || '',
    model: string = process.env.OPENAI_MODEL || 'gpt-4',
    retryAttempts: number = 3,
    retryDelayMs: number = 1000
  ) {
    this.apiKey = apiKey;
    this.model = model;
    this.retryAttempts = retryAttempts;
    this.retryDelayMs = retryDelayMs;
  }

  async enhance(structure: ReportStructure): Promise<ReportStructure> {
    logger.info('Starting AI enhancement of report structure');
    
    const startWordCount = this.countWords(structure);
    
    // For fast-track: Skip AI enhancement if no API key
    if (!this.apiKey) {
      logger.warn('No OpenAI API key found, skipping AI enhancement');
      logger.info('AI processing completed (skipped)', { 
        wordCount: startWordCount 
      });
      return structure;
    }

    try {
      // Enhance each section
      const enhanced: ReportStructure = {
        title: structure.title,
        abstract: await this.expandSection(structure.abstract, 'abstract'),
        introduction: await this.expandSection(structure.introduction, 'introduction'),
        methodology: await this.expandSection(structure.methodology, 'methodology'),
        results: await this.expandSection(structure.results, 'results'),
        conclusion: await this.expandSection(structure.conclusion, 'conclusion'),
      };

      const endWordCount = this.countWords(enhanced);
      logger.info('AI processing completed', { 
        startWordCount, 
        endWordCount,
        wordCount: endWordCount 
      });

      return enhanced;
    } catch (error) {
      logger.error('AI enhancement failed, using original content', error as Error);
      logger.info('AI processing completed (with errors)', { 
        wordCount: startWordCount 
      });
      return structure;
    }
  }

  async expandSection(sectionContent: string, sectionType: string): Promise<string> {
    // Skip if placeholder text
    if (sectionContent.includes('[') && sectionContent.includes('requires content]')) {
      return sectionContent;
    }

    // For fast-track: Return original content without AI enhancement
    if (!this.apiKey) {
      return sectionContent;
    }

    // Implement retry logic with exponential backoff
    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      try {
        // Note: Actual OpenAI API call would go here
        // For now, return original content
        return sectionContent;
      } catch (error) {
        if (attempt < this.retryAttempts - 1) {
          const delay = this.retryDelayMs * Math.pow(2, attempt);
          logger.warn(`AI API attempt ${attempt + 1} failed, retrying in ${delay}ms`, {
            section: sectionType,
            attempt: attempt + 1,
          });
          await this.sleep(delay);
        } else {
          logger.error(`AI API failed after ${this.retryAttempts} attempts`, error as Error, {
            section: sectionType,
          });
          throw error;
        }
      }
    }

    return sectionContent;
  }

  private countWords(structure: ReportStructure): number {
    const allText = [
      structure.title,
      structure.abstract,
      structure.introduction,
      structure.methodology,
      structure.results,
      structure.conclusion,
    ].join(' ');

    return allText.split(/\s+/).filter(word => word.length > 0).length;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
