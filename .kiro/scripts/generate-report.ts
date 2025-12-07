#!/usr/bin/env node

import { FileReader } from './file-reader';
import { ContentCombiner } from './content-combiner';
import { AIProcessor } from './ai-processor';
import { FormatGenerator } from './format-generator';
import { OutputManager } from './output-manager';
import { logger } from './logger';

export interface WorkflowResult {
  success: boolean;
  stepsCompleted: string[];
  outputFiles: string[];
  errors: Error[];
  executionTimeMs: number;
}

export interface WorkflowStatus {
  currentStep: string;
  isRunning: boolean;
  startTime: Date | null;
}

export class WorkflowOrchestrator {
  private status: WorkflowStatus = {
    currentStep: '',
    isRunning: false,
    startTime: null,
  };

  private inputDirectory: string;
  private outputDirectory: string;
  private maxFileSize: number;

  constructor(
    inputDirectory: string = 'project-input',
    outputDirectory: string = 'output',
    maxFileSize: number = 10485760
  ) {
    this.inputDirectory = inputDirectory;
    this.outputDirectory = outputDirectory;
    this.maxFileSize = maxFileSize;
  }

  async execute(): Promise<WorkflowResult> {
    const startTime = Date.now();
    this.status.isRunning = true;
    this.status.startTime = new Date();

    const result: WorkflowResult = {
      success: false,
      stepsCompleted: [],
      outputFiles: [],
      errors: [],
      executionTimeMs: 0,
    };

    try {
      logger.info('='.repeat(60));
      logger.info('Starting Project Report Generation Workflow');
      logger.info('='.repeat(60));

      // Step 1: Read files
      this.status.currentStep = 'Step 1: Read files';
      logger.stepStart(this.status.currentStep);
      const stepStartTime = Date.now();

      const fileReader = new FileReader(this.maxFileSize);
      const inputFiles = await fileReader.readInputFiles(this.inputDirectory);

      if (inputFiles.length === 0) {
        throw new Error('No input files found. Please add .txt or .md files to the project-input directory.');
      }

      logger.stepComplete(this.status.currentStep, Date.now() - stepStartTime);
      result.stepsCompleted.push(this.status.currentStep);

      // Step 2: Combine content
      this.status.currentStep = 'Step 2: Combine content';
      logger.stepStart(this.status.currentStep);
      const step2StartTime = Date.now();

      const contentCombiner = new ContentCombiner();
      const reportStructure = contentCombiner.combine(inputFiles);

      logger.stepComplete(this.status.currentStep, Date.now() - step2StartTime);
      result.stepsCompleted.push(this.status.currentStep);

      // Step 3: AI expand and format
      this.status.currentStep = 'Step 3: AI expand and format';
      logger.stepStart(this.status.currentStep);
      const step3StartTime = Date.now();

      const aiProcessor = new AIProcessor();
      const enhancedStructure = await aiProcessor.enhance(reportStructure);

      logger.stepComplete(this.status.currentStep, Date.now() - step3StartTime);
      result.stepsCompleted.push(this.status.currentStep);

      // Step 4: Generate DOCX, PDF, PPT
      this.status.currentStep = 'Step 4: Generate DOCX, PDF, PPT';
      logger.stepStart(this.status.currentStep);
      const step4StartTime = Date.now();

      const outputManager = new OutputManager(this.outputDirectory);
      await outputManager.ensureOutputDirectory(this.outputDirectory);

      const outputPaths = outputManager.getOutputPaths();
      const formatGenerator = new FormatGenerator();

      // Generate all formats
      const formatErrors: Error[] = [];
      
      try {
        await formatGenerator.generateDOCX(enhancedStructure, outputPaths.docx);
        result.outputFiles.push(outputPaths.docx);
      } catch (error) {
        logger.error('DOCX generation failed', error as Error);
        formatErrors.push(error as Error);
      }

      try {
        await formatGenerator.generatePDF(enhancedStructure, outputPaths.pdf);
        result.outputFiles.push(outputPaths.pdf);
      } catch (error) {
        logger.error('PDF generation failed', error as Error);
        formatErrors.push(error as Error);
      }

      try {
        await formatGenerator.generatePPTX(enhancedStructure, outputPaths.pptx);
        result.outputFiles.push(outputPaths.pptx);
      } catch (error) {
        logger.error('PPTX generation failed', error as Error);
        formatErrors.push(error as Error);
      }

      if (result.outputFiles.length === 0) {
        throw new Error('All format generations failed');
      }

      result.errors.push(...formatErrors);

      logger.stepComplete(this.status.currentStep, Date.now() - step4StartTime);
      result.stepsCompleted.push(this.status.currentStep);

      // Step 5: Save to output folder (already done in Step 4)
      this.status.currentStep = 'Step 5: Save to output folder';
      logger.stepStart(this.status.currentStep);
      logger.info('Files already saved to output directory');
      logger.stepComplete(this.status.currentStep, 0);
      result.stepsCompleted.push(this.status.currentStep);

      // Workflow complete
      result.success = true;
      result.executionTimeMs = Date.now() - startTime;

      logger.info('='.repeat(60));
      logger.info('Workflow completed successfully', {
        executionTimeMs: result.executionTimeMs,
        filesProcessed: inputFiles.length,
        outputFiles: result.outputFiles.length,
        stepsCompleted: result.stepsCompleted.length,
      });
      logger.info('='.repeat(60));

    } catch (error) {
      result.success = false;
      result.errors.push(error as Error);
      result.executionTimeMs = Date.now() - startTime;

      logger.error('Workflow failed', error as Error, {
        currentStep: this.status.currentStep,
        stepsCompleted: result.stepsCompleted.length,
        executionTimeMs: result.executionTimeMs,
      });

      logger.info('='.repeat(60));
      logger.info('Workflow failed', {
        executionTimeMs: result.executionTimeMs,
        stepsCompleted: result.stepsCompleted.length,
        errors: result.errors.length,
      });
      logger.info('='.repeat(60));
    } finally {
      this.status.isRunning = false;
      this.status.currentStep = '';
    }

    return result;
  }

  getStatus(): WorkflowStatus {
    return { ...this.status };
  }
}

// CLI execution
if (require.main === module) {
  const orchestrator = new WorkflowOrchestrator();
  orchestrator.execute()
    .then(result => {
      if (result.success) {
        console.log('\n✓ Report generation completed successfully!');
        console.log(`\nOutput files:`);
        result.outputFiles.forEach(file => console.log(`  - ${file}`));
        process.exit(0);
      } else {
        console.error('\n✗ Report generation failed');
        console.error(`\nErrors:`);
        result.errors.forEach(err => console.error(`  - ${err.message}`));
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('\n✗ Fatal error:', error.message);
      process.exit(1);
    });
}
