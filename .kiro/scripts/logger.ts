export type LogLevel = 'info' | 'warn' | 'error';

export interface LogMetadata {
  [key: string]: any;
}

export class Logger {
  private logLevel: LogLevel;

  constructor(logLevel: LogLevel = 'info') {
    this.logLevel = logLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return messageLevelIndex >= currentLevelIndex;
  }

  private formatTimestamp(): string {
    return new Date().toISOString();
  }

  private formatMessage(level: LogLevel, message: string, metadata?: LogMetadata): string {
    const timestamp = this.formatTimestamp();
    const metadataStr = metadata ? ` ${JSON.stringify(metadata)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metadataStr}`;
  }

  info(message: string, metadata?: LogMetadata): void {
    if (this.shouldLog('info')) {
      console.log(this.formatMessage('info', message, metadata));
    }
  }

  warn(message: string, metadata?: LogMetadata): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, metadata));
    }
  }

  error(message: string, error?: Error, metadata?: LogMetadata): void {
    if (this.shouldLog('error')) {
      const errorMetadata = error
        ? { ...metadata, error: error.message, stack: error.stack }
        : metadata;
      console.error(this.formatMessage('error', message, errorMetadata));
    }
  }

  stepStart(stepName: string): void {
    this.info(`Step started: ${stepName}`, { step: stepName, phase: 'start' });
  }

  stepComplete(stepName: string, durationMs: number): void {
    this.info(`Step completed: ${stepName}`, {
      step: stepName,
      phase: 'complete',
      durationMs,
    });
  }
}

// Export a default logger instance
export const logger = new Logger(
  (process.env.LOG_LEVEL as LogLevel) || 'info'
);
