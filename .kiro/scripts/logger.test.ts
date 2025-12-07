import * as fc from 'fast-check';
import { Logger } from './logger';

describe('Logger', () => {
  let consoleLogSpy: jest.SpyInstance;
  let consoleWarnSpy: jest.SpyInstance;
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  // Feature: project-report-automation, Property 15: Step lifecycle logging
  describe('Property 15: Step lifecycle logging', () => {
    it('should log both start and completion entries for any step with timestamps and duration', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          fc.integer({ min: 0, max: 100000 }),
          (stepName, durationMs) => {
            const logger = new Logger('info');
            consoleLogSpy.mockClear();

            // Execute step lifecycle
            logger.stepStart(stepName);
            logger.stepComplete(stepName, durationMs);

            // Verify both start and completion were logged
            expect(consoleLogSpy).toHaveBeenCalledTimes(2);

            const startLog = consoleLogSpy.mock.calls[0][0];
            const completeLog = consoleLogSpy.mock.calls[1][0];

            // Verify start log contains step name, timestamp, and phase
            expect(startLog).toContain(stepName);
            expect(startLog).toContain('Step started');
            expect(startLog).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/); // ISO timestamp
            expect(startLog).toContain('"phase":"start"');

            // Verify completion log contains step name, timestamp, duration, and phase
            expect(completeLog).toContain(stepName);
            expect(completeLog).toContain('Step completed');
            expect(completeLog).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/); // ISO timestamp
            expect(completeLog).toContain('"phase":"complete"');
            expect(completeLog).toContain(`"durationMs":${durationMs}`);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: project-report-automation, Property 16: Error detail logging
  describe('Property 16: Error detail logging', () => {
    it('should log error message, error type, and relevant context for any error', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0),
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          (errorMessage, contextFilename, errorType) => {
            const logger = new Logger('info');
            consoleErrorSpy.mockClear();

            // Create an error with a specific type
            const error = new Error(errorMessage);
            error.name = errorType;

            // Log the error with context
            logger.error('Operation failed', error, { filename: contextFilename });

            // Verify error was logged
            expect(consoleErrorSpy).toHaveBeenCalledTimes(1);

            const errorLog = consoleErrorSpy.mock.calls[0][0];

            // Verify log contains the main error message
            expect(errorLog).toContain('Operation failed');
            
            // Verify log contains error details (may be JSON escaped)
            const logContainsError = errorLog.includes(errorMessage) || 
                                     errorLog.includes(JSON.stringify(errorMessage).slice(1, -1));
            expect(logContainsError).toBe(true);

            // Verify log contains context (filename) - may be JSON escaped
            const logContainsFilename = errorLog.includes(contextFilename) ||
                                        errorLog.includes(JSON.stringify(contextFilename).slice(1, -1));
            expect(logContainsFilename).toBe(true);
            expect(errorLog).toContain('"filename"');

            // Verify log contains timestamp
            expect(errorLog).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);

            // Verify log contains ERROR level
            expect(errorLog).toContain('[ERROR]');

            // Verify log contains stack trace
            expect(errorLog).toContain('"stack"');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Unit tests for additional Logger functionality
  describe('Unit Tests', () => {
    it('should respect log level filtering', () => {
      const logger = new Logger('error');

      logger.info('Info message');
      logger.warn('Warn message');
      logger.error('Error message');

      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    });

    it('should format messages with metadata', () => {
      const logger = new Logger('info');

      logger.info('Test message', { key: 'value', count: 42 });

      expect(consoleLogSpy).toHaveBeenCalledTimes(1);
      const logMessage = consoleLogSpy.mock.calls[0][0];

      expect(logMessage).toContain('Test message');
      expect(logMessage).toContain('"key":"value"');
      expect(logMessage).toContain('"count":42');
    });

    it('should handle errors without metadata', () => {
      const logger = new Logger('info');
      const error = new Error('Test error');

      logger.error('Error occurred', error);

      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      const errorLog = consoleErrorSpy.mock.calls[0][0];

      expect(errorLog).toContain('Error occurred');
      expect(errorLog).toContain('Test error');
    });

    it('should handle messages without errors', () => {
      const logger = new Logger('info');

      logger.error('Error message without exception', undefined, { context: 'test' });

      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      const errorLog = consoleErrorSpy.mock.calls[0][0];

      expect(errorLog).toContain('Error message without exception');
      expect(errorLog).toContain('"context":"test"');
    });
  });
});
