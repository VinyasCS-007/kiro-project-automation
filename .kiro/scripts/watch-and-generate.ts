#!/usr/bin/env node

import chokidar from 'chokidar';
import { WorkflowOrchestrator } from './generate-report';
import { logger } from './logger';

class FileWatcher {
  private orchestrator: WorkflowOrchestrator;
  private isRunning: boolean = false;
  private queuedExecution: boolean = false;
  private debounceTimer: NodeJS.Timeout | null = null;
  private debounceMs: number;

  constructor(debounceMs: number = 2000) {
    this.orchestrator = new WorkflowOrchestrator();
    this.debounceMs = debounceMs;
  }

  start(): void {
    logger.info('Starting file watcher for automatic report generation');
    logger.info('Watching: project-input/**/*.{txt,md}');
    logger.info('Press Ctrl+C to stop');
    logger.info('='.repeat(60));

    const watcher = chokidar.watch('project-input/**/*.{txt,md}', {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: true,
    });

    watcher
      .on('add', (path) => this.handleFileChange('added', path))
      .on('change', (path) => this.handleFileChange('modified', path))
      .on('error', (error) => logger.error('Watcher error', error));

    logger.info('File watcher started successfully');
    logger.info('Waiting for file changes...\n');
  }

  private handleFileChange(event: string, filePath: string): void {
    logger.info(`File ${event}: ${filePath}`);

    // Clear existing debounce timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    // Set new debounce timer
    this.debounceTimer = setTimeout(() => {
      this.triggerWorkflow();
    }, this.debounceMs);

    logger.info(`Report regeneration scheduled in ${this.debounceMs}ms...`);
  }

  private async triggerWorkflow(): Promise<void> {
    // Check if workflow is already running
    if (this.isRunning) {
      logger.warn('Workflow is already running, queueing execution');
      this.queuedExecution = true;
      return;
    }

    try {
      this.isRunning = true;
      logger.info('\n' + '='.repeat(60));
      logger.info('Triggering report generation workflow');
      logger.info('='.repeat(60));

      const result = await this.orchestrator.execute();

      if (result.success) {
        logger.info('\n✓ Report regeneration completed successfully!');
        logger.info(`Generated ${result.outputFiles.length} file(s) in ${result.executionTimeMs}ms`);
      } else {
        logger.error('\n✗ Report regeneration failed');
        result.errors.forEach((err) => logger.error('Error', err));
      }

      logger.info('\nWaiting for file changes...\n');
    } catch (error) {
      logger.error('Fatal error during workflow execution', error as Error);
    } finally {
      this.isRunning = false;

      // Execute queued workflow if any
      if (this.queuedExecution) {
        this.queuedExecution = false;
        logger.info('Executing queued workflow...');
        setTimeout(() => this.triggerWorkflow(), 100);
      }
    }
  }
}

// CLI execution
if (require.main === module) {
  const watcher = new FileWatcher();
  watcher.start();

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    logger.info('\n\nShutting down file watcher...');
    logger.info('Goodbye!');
    process.exit(0);
  });
}

export { FileWatcher };
