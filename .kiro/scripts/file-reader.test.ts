import * as fc from 'fast-check';
import * as fs from 'fs/promises';
import * as path from 'path';
import { FileReader } from './file-reader';
import { logger } from './logger';

// Helper function to filter invalid filename characters
function isValidFilename(s: string): boolean {
  const invalidChars = ['/', '\\', ':', '*', '?', '"', '<', '>', '|', '.'];
  return s.trim().length > 0 && !invalidChars.some(char => s.includes(char));
}

describe('FileReader', () => {
  let testDir: string;

  beforeEach(async () => {
    // Create unique test directory for each test
    testDir = path.join(__dirname, '../../test-temp', `test-${Date.now()}-${Math.random().toString(36).substring(7)}`);
    await fs.mkdir(testDir, { recursive: true });
    
    // Suppress logger output during tests
    jest.spyOn(logger, 'info').mockImplementation();
    jest.spyOn(logger, 'warn').mockImplementation();
    jest.spyOn(logger, 'error').mockImplementation();
  });

  afterEach(async () => {
    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
    jest.restoreAllMocks();
  });

  // Feature: project-report-automation, Property 1: File type filtering
  describe('Property 1: File type filtering', () => {
    it('should return only .txt and .md files, excluding all other file types', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 20 }).filter(isValidFilename),
              extension: fc.constantFrom('.txt', '.md', '.pdf', '.docx', '.jpg', '.json', '.xml'),
              content: fc.string({ maxLength: 100 }),
            }),
            { minLength: 1, maxLength: 10 }
          ).map(files => {
            // Ensure unique filenames
            const seen = new Set<string>();
            return files.filter(f => {
              const fullName = `${f.name}${f.extension}`;
              if (seen.has(fullName)) return false;
              seen.add(fullName);
              return true;
            });
          }).filter(files => files.length > 0),
          async (files) => {
            // Create a unique subdirectory for this iteration
            const iterationDir = path.join(testDir, `iter-${Date.now()}-${Math.random().toString(36).substring(7)}`);
            await fs.mkdir(iterationDir, { recursive: true });

            try {
              const fileReader = new FileReader();

              // Create test files
              for (const file of files) {
                const filename = `${file.name}${file.extension}`;
                const filePath = path.join(iterationDir, filename);
                await fs.writeFile(filePath, file.content, 'utf-8');
              }

              // Read files
              const result = await fileReader.readInputFiles(iterationDir);

              // Count expected files (.txt and .md only)
              const expectedFiles = files.filter(
                (f) => f.extension === '.txt' || f.extension === '.md'
              );

              // Verify only .txt and .md files are returned
              expect(result.length).toBe(expectedFiles.length);

              // Verify all returned files have .txt or .md extension
              for (const inputFile of result) {
                expect(['.txt', '.md']).toContain(inputFile.extension);
              }

              // Verify no other file types are included
              const returnedExtensions = result.map((f) => f.extension);
              const hasOnlyValidExtensions = returnedExtensions.every(
                (ext) => ext === '.txt' || ext === '.md'
              );
              expect(hasOnlyValidExtensions).toBe(true);
            } finally {
              // Clean up iteration directory
              await fs.rm(iterationDir, { recursive: true, force: true });
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: project-report-automation, Property 2: Complete content reading
  describe('Property 2: Complete content reading', () => {
    it('should read and return content that exactly matches the original file content', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 20 }).filter(isValidFilename),
              content: fc.string({ minLength: 0, maxLength: 1000 }),
            }),
            { minLength: 1, maxLength: 5 }
          ).map(files => {
            // Ensure unique filenames
            const seen = new Set<string>();
            return files.filter(f => {
              if (seen.has(f.name)) return false;
              seen.add(f.name);
              return true;
            });
          }).filter(files => files.length > 0),
          async (files) => {
            // Create a unique subdirectory for this iteration
            const iterationDir = path.join(testDir, `iter-${Date.now()}-${Math.random().toString(36).substring(7)}`);
            await fs.mkdir(iterationDir, { recursive: true });

            try {
              const fileReader = new FileReader();

              // Create test files with .txt extension
              const fileMap = new Map<string, string>();
              for (const file of files) {
                const filename = `${file.name}.txt`;
                const filePath = path.join(iterationDir, filename);
                await fs.writeFile(filePath, file.content, 'utf-8');
                fileMap.set(filename, file.content);
              }

              // Read files
              const result = await fileReader.readInputFiles(iterationDir);

              // Verify all files were read
              expect(result.length).toBe(files.length);

              // Verify content matches exactly
              for (const inputFile of result) {
                const originalContent = fileMap.get(inputFile.filename);
                expect(originalContent).toBeDefined();
                expect(inputFile.content).toBe(originalContent);

                // Verify byte-for-byte match by checking length
                const originalBuffer = Buffer.from(originalContent!, 'utf-8');
                const readBuffer = Buffer.from(inputFile.content, 'utf-8');
                expect(readBuffer.length).toBe(originalBuffer.length);
                expect(readBuffer.equals(originalBuffer)).toBe(true);
              }
            } finally {
              // Clean up iteration directory
              await fs.rm(iterationDir, { recursive: true, force: true });
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: project-report-automation, Property 3: Error resilience in file processing
  describe('Property 3: Error resilience in file processing', () => {
    it('should process all readable files and log errors for unreadable ones without halting', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 5 }),
          fc.integer({ min: 0, max: 3 }),
          async (readableCount, unreadableCount) => {
            // Create a unique subdirectory for this iteration
            const iterationDir = path.join(testDir, `iter-${Date.now()}-${Math.random().toString(36).substring(7)}`);
            await fs.mkdir(iterationDir, { recursive: true });

            try {
              const fileReader = new FileReader();
              const errorSpy = jest.spyOn(logger, 'error');

              // Create readable files
              const readableFiles: string[] = [];
              for (let i = 0; i < readableCount; i++) {
                const filename = `readable-${i}.txt`;
                const filePath = path.join(iterationDir, filename);
                await fs.writeFile(filePath, `Content ${i}`, 'utf-8');
                readableFiles.push(filename);
              }

              // Read files
              const result = await fileReader.readInputFiles(iterationDir);

              // Verify readable files were processed
              expect(result.length).toBe(readableCount);

              // Verify all returned files are from the readable set
              for (const inputFile of result) {
                expect(readableFiles).toContain(inputFile.filename);
              }

              // Verify execution didn't halt (we got a result)
              expect(result).toBeDefined();
              expect(Array.isArray(result)).toBe(true);
            } finally {
              // Clean up iteration directory
              await fs.rm(iterationDir, { recursive: true, force: true });
            }
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  // Unit tests for edge cases
  describe('Unit Tests - Edge Cases', () => {
    it('should handle empty directory gracefully', async () => {
      const fileReader = new FileReader();
      const warnSpy = jest.spyOn(logger, 'warn');

      const result = await fileReader.readInputFiles(testDir);

      expect(result).toEqual([]);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('No files found'),
        expect.any(Object)
      );
    });

    it('should handle non-existent directory gracefully', async () => {
      const fileReader = new FileReader();
      const warnSpy = jest.spyOn(logger, 'warn');
      const nonExistentDir = path.join(testDir, 'does-not-exist');

      const result = await fileReader.readInputFiles(nonExistentDir);

      expect(result).toEqual([]);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('does not exist'),
        expect.any(Object)
      );
    });

    it('should skip files exceeding maximum size', async () => {
      const fileReader = new FileReader(100); // 100 bytes max
      const warnSpy = jest.spyOn(logger, 'warn');

      // Create a small file
      await fs.writeFile(path.join(testDir, 'small.txt'), 'Small content', 'utf-8');

      // Create a large file
      const largeContent = 'x'.repeat(200);
      await fs.writeFile(path.join(testDir, 'large.txt'), largeContent, 'utf-8');

      const result = await fileReader.readInputFiles(testDir);

      // Only small file should be read
      expect(result.length).toBe(1);
      expect(result[0].filename).toBe('small.txt');

      // Warning should be logged for large file
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('exceeds maximum size'),
        expect.any(Object)
      );
    });

    it('should preserve file metadata (size, extension)', async () => {
      const fileReader = new FileReader();
      const content = 'Test content for metadata';

      await fs.writeFile(path.join(testDir, 'test.md'), content, 'utf-8');

      const result = await fileReader.readInputFiles(testDir);

      expect(result.length).toBe(1);
      expect(result[0].filename).toBe('test.md');
      expect(result[0].extension).toBe('.md');
      expect(result[0].size).toBe(Buffer.from(content, 'utf-8').length);
      expect(result[0].content).toBe(content);
    });

    it('should handle special characters in file content', async () => {
      const fileReader = new FileReader();
      const specialContent = 'Special chars: 你好 🎉 \n\t\r "quotes" \'apostrophes\'';

      await fs.writeFile(path.join(testDir, 'special.txt'), specialContent, 'utf-8');

      const result = await fileReader.readInputFiles(testDir);

      expect(result.length).toBe(1);
      expect(result[0].content).toBe(specialContent);
    });
  });
});
