import * as fs from 'fs/promises';
import * as path from 'path';
import { logger } from './logger';

export interface InputFile {
  filename: string;
  content: string;
  size: number;
  extension: string;
}

export class FileReader {
  private maxFileSize: number;

  constructor(maxFileSize: number = 10485760) {
    // Default 10MB
    this.maxFileSize = maxFileSize;
  }

  async readInputFiles(directory: string): Promise<InputFile[]> {
    const inputFiles: InputFile[] = [];

    try {
      // Check if directory exists
      try {
        await fs.access(directory);
      } catch (error) {
        logger.warn(`Input directory does not exist: ${directory}`, {
          directory,
        });
        return inputFiles;
      }

      // Read directory contents
      const files = await fs.readdir(directory);

      if (files.length === 0) {
        logger.warn(`No files found in directory: ${directory}`, {
          directory,
        });
        return inputFiles;
      }

      // Filter for .txt and .md files
      const targetFiles = files.filter(
        (file) => file.endsWith('.txt') || file.endsWith('.md')
      );

      if (targetFiles.length === 0) {
        logger.warn(
          `No .txt or .md files found in directory: ${directory}`,
          { directory, totalFiles: files.length }
        );
        return inputFiles;
      }

      // Read each file
      for (const filename of targetFiles) {
        const filePath = path.join(directory, filename);

        try {
          // Get file stats
          const stats = await fs.stat(filePath);

          // Check file size
          if (stats.size > this.maxFileSize) {
            logger.warn(
              `File exceeds maximum size limit: ${filename}`,
              {
                filename,
                size: stats.size,
                maxSize: this.maxFileSize,
              }
            );
            continue;
          }

          // Read file content
          const content = await fs.readFile(filePath, 'utf-8');

          // Get file extension
          const extension = path.extname(filename);

          // Create InputFile object
          const inputFile: InputFile = {
            filename,
            content,
            size: stats.size,
            extension,
          };

          inputFiles.push(inputFile);

          // Log successful file processing
          logger.info(`File processed: ${filename}`, {
            filename,
            size: stats.size,
          });
        } catch (error) {
          // Log error but continue processing other files
          logger.error(
            `Failed to read file: ${filename}`,
            error as Error,
            { filename, filePath }
          );
        }
      }

      logger.info(
        `Successfully read ${inputFiles.length} file(s) from ${directory}`,
        {
          directory,
          filesRead: inputFiles.length,
          totalTargetFiles: targetFiles.length,
        }
      );

      return inputFiles;
    } catch (error) {
      logger.error(
        `Error reading directory: ${directory}`,
        error as Error,
        { directory }
      );
      return inputFiles;
    }
  }
}
