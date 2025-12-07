import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from './logger';

export interface OutputPaths {
  docx: string;
  pdf: string;
  pptx: string;
}

export class OutputManager {
  private outputDirectory: string;

  constructor(outputDirectory: string = 'output') {
    this.outputDirectory = outputDirectory;
  }

  async ensureOutputDirectory(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
      logger.info('Output directory exists', { directory: dirPath });
    } catch (error) {
      logger.info('Creating output directory', { directory: dirPath });
      await fs.mkdir(dirPath, { recursive: true });
      logger.info('Output directory created', { directory: dirPath });
    }
  }

  async saveFile(content: Buffer, filePath: string): Promise<void> {
    try {
      await fs.writeFile(filePath, content);
      const stats = await fs.stat(filePath);
      logger.info('File saved successfully', { 
        filePath, 
        size: stats.size 
      });
    } catch (error) {
      logger.error('Failed to save file', error as Error, { filePath });
      throw error;
    }
  }

  getOutputPaths(): OutputPaths {
    return {
      docx: path.join(this.outputDirectory, 'report.docx'),
      pdf: path.join(this.outputDirectory, 'report.pdf'),
      pptx: path.join(this.outputDirectory, 'report.pptx'),
    };
  }
}
