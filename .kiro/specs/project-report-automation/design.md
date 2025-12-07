# Design Document: Project Report Automation

## Overview

The Project Report Automation system is a Kiro-based workflow that automatically generates professional project reports in multiple formats (DOCX, PDF, PPTX) from input documentation files. The system uses a file-watching hook to trigger automated processing whenever new content is added to the input directory.

The architecture follows a pipeline pattern with five sequential stages: file reading, content combination, AI enhancement, format generation, and output persistence. Each stage is designed to be modular, testable, and maintainable.

## Architecture

### High-Level Architecture

```
┌─────────────────┐
│  Kiro Hook      │
│  (File Watcher) │
└────────┬────────┘
         │ triggers
         ▼
┌─────────────────────────────────────────┐
│     Workflow Orchestrator               │
│  (Main automation script)               │
└─────────────────────────────────────────┘
         │
         ├─► Step 1: File Reader
         │           ↓
         ├─► Step 2: Content Combiner
         │           ↓
         ├─► Step 3: AI Processor
         │           ↓
         ├─► Step 4: Format Generator
         │           ↓
         └─► Step 5: Output Manager
                     ↓
              ┌──────────────┐
              │ Output Files │
              │ (.docx, .pdf,│
              │  .pptx)      │
              └──────────────┘
```

### Technology Stack

- **Scripting Language**: Node.js/TypeScript for the main workflow orchestrator
- **File Watching**: Kiro Hooks with file system event monitoring
- **Document Generation**: 
  - DOCX: `docx` npm package
  - PDF: `pdf-lib` or `pdfkit` npm package
  - PPTX: `pptxgenjs` npm package
- **AI Processing**: Integration with Kiro's AI capabilities or external LLM API
- **Logging**: Custom logger with timestamp and severity levels

## Components and Interfaces

### 1. Workflow Orchestrator

**Responsibility**: Coordinates the execution of all workflow steps in sequence.

**Interface**:
```typescript
interface WorkflowOrchestrator {
  execute(): Promise<WorkflowResult>;
  getStatus(): WorkflowStatus;
}

interface WorkflowResult {
  success: boolean;
  stepsCompleted: string[];
  outputFiles: string[];
  errors: Error[];
  executionTimeMs: number;
}

interface WorkflowStatus {
  currentStep: string;
  isRunning: boolean;
  startTime: Date | null;
}
```

### 2. File Reader

**Responsibility**: Scans and reads all .txt and .md files from the project-input directory.

**Interface**:
```typescript
interface FileReader {
  readInputFiles(directory: string): Promise<InputFile[]>;
}

interface InputFile {
  filename: string;
  content: string;
  size: number;
  extension: string;
}
```

### 3. Content Combiner

**Responsibility**: Combines multiple input files into a structured report with predefined sections.

**Interface**:
```typescript
interface ContentCombiner {
  combine(files: InputFile[]): ReportStructure;
}

interface ReportStructure {
  title: string;
  abstract: string;
  introduction: string;
  methodology: string;
  results: string;
  conclusion: string;
}
```

### 4. AI Processor

**Responsibility**: Enhances and expands the combined content using AI.

**Interface**:
```typescript
interface AIProcessor {
  enhance(structure: ReportStructure): Promise<ReportStructure>;
  expandSection(sectionContent: string, sectionType: string): Promise<string>;
}
```

### 5. Format Generator

**Responsibility**: Generates output files in DOCX, PDF, and PPTX formats.

**Interface**:
```typescript
interface FormatGenerator {
  generateDOCX(structure: ReportStructure, outputPath: string): Promise<void>;
  generatePDF(structure: ReportStructure, outputPath: string): Promise<void>;
  generatePPTX(structure: ReportStructure, outputPath: string): Promise<void>;
}
```

### 6. Output Manager

**Responsibility**: Manages output directory creation and file persistence.

**Interface**:
```typescript
interface OutputManager {
  ensureOutputDirectory(path: string): Promise<void>;
  saveFile(content: Buffer, path: string): Promise<void>;
  getOutputPaths(): OutputPaths;
}

interface OutputPaths {
  docx: string;
  pdf: string;
  pptx: string;
}
```

### 7. Logger

**Responsibility**: Provides structured logging throughout the workflow.

**Interface**:
```typescript
interface Logger {
  info(message: string, metadata?: object): void;
  warn(message: string, metadata?: object): void;
  error(message: string, error?: Error, metadata?: object): void;
  stepStart(stepName: string): void;
  stepComplete(stepName: string, durationMs: number): void;
}
```

### 8. Hook Configuration

**Responsibility**: Defines the Kiro Hook that triggers the workflow.

**Configuration Structure**:
```json
{
  "name": "project-report-regenerator",
  "trigger": "onFileChange",
  "watchPath": "project-input/**/*.{txt,md}",
  "action": "executeScript",
  "script": ".kiro/scripts/generate-report.ts",
  "debounceMs": 2000
}
```

## Data Models

### InputFile
```typescript
interface InputFile {
  filename: string;      // Name of the source file
  content: string;       // Full text content
  size: number;          // File size in bytes
  extension: string;     // File extension (.txt or .md)
}
```

### ReportStructure
```typescript
interface ReportStructure {
  title: string;         // Report title (max 200 chars)
  abstract: string;      // Executive summary (200-500 words)
  introduction: string;  // Background and context (500-1000 words)
  methodology: string;   // Approach and methods (500-1000 words)
  results: string;       // Findings and outcomes (500-1500 words)
  conclusion: string;    // Summary and recommendations (300-500 words)
}
```

### WorkflowConfig
```typescript
interface WorkflowConfig {
  inputDirectory: string;     // Path to project-input folder
  outputDirectory: string;    // Path to output folder
  aiModel: string;           // AI model identifier
  maxFileSize: number;       // Maximum file size in bytes
  logLevel: 'info' | 'warn' | 'error';
}
```

## 
Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: File type filtering
*For any* directory containing mixed file types, the File Reader should return only files with .txt and .md extensions, excluding all other file types.
**Validates: Requirements 1.1**

### Property 2: Complete content reading
*For any* valid input file, the Content Processor should read and return content that exactly matches the original file content byte-for-byte.
**Validates: Requirements 1.2, 1.3**

### Property 3: Error resilience in file processing
*For any* collection of files where some are unreadable, the Content Processor should successfully process all readable files and log errors for unreadable ones without halting execution.
**Validates: Requirements 1.5**

### Property 4: Required section presence
*For any* set of input files, the generated ReportStructure should contain all six required sections: title, abstract, introduction, methodology, results, and conclusion.
**Validates: Requirements 2.1**

### Property 5: Section heading presence
*For any* generated report structure, each of the six sections should have a clearly identifiable heading in the formatted output.
**Validates: Requirements 2.3**

### Property 6: AI enhancement expansion
*For any* combined content, the AI-enhanced output should have a greater word count than the input, indicating expansion has occurred.
**Validates: Requirements 3.1**

### Property 7: AI processing logging
*For any* AI processing execution, the logs should contain an entry with completion status and the final word count of the enhanced content.
**Validates: Requirements 3.5**

### Property 8: Multi-format output generation
*For any* finalized report structure, the Format Engine should generate exactly three output files (DOCX, PDF, PPTX) at their specified paths in the output directory.
**Validates: Requirements 4.1, 4.2, 4.3**

### Property 9: PPTX section slides
*For any* generated PPTX file, the presentation should contain at least six slides corresponding to the six major report sections.
**Validates: Requirements 4.4**

### Property 10: Output file overwriting idempotence
*For any* report structure, generating output files twice in succession should result in the second generation successfully overwriting the first, with the final files containing the latest content.
**Validates: Requirements 4.6**

### Property 11: File system change detection
*For any* file addition or modification in the project-input directory, the Input Monitor should detect the change and trigger the Workflow Orchestrator within the debounce period.
**Validates: Requirements 5.1, 5.2**

### Property 12: Complete workflow execution on trigger
*For any* Input Monitor trigger, all five workflow steps (Read, Combine, AI Process, Generate, Save) should be executed in sequence.
**Validates: Requirements 5.3**

### Property 13: Debounced trigger batching
*For any* set of multiple file changes occurring within the debounce window, the Input Monitor should trigger exactly one workflow execution after the debounce period expires.
**Validates: Requirements 5.4**

### Property 14: Workflow execution serialization
*For any* workflow trigger that occurs while a workflow is already executing, the new execution should be queued and start only after the current execution completes.
**Validates: Requirements 5.5**

### Property 15: Step lifecycle logging
*For any* workflow execution, the logs should contain both start and completion entries for each step, with timestamps and duration information.
**Validates: Requirements 6.1, 6.2**

### Property 16: Error detail logging
*For any* error that occurs during workflow execution, the logs should contain an entry with the error message, error type, and relevant context (such as filename).
**Validates: Requirements 6.3**

### Property 17: File processing logging
*For any* file processed by the Content Processor, the logs should contain an entry with the filename and file size.
**Validates: Requirements 6.4**

### Property 18: Output generation logging
*For any* output file generated by the Format Engine, the logs should contain an entry with the output file path and file size.
**Validates: Requirements 6.5**

### Property 19: Workflow summary logging
*For any* completed workflow execution, the final log entry should contain a summary including total execution time and the number of files processed.
**Validates: Requirements 6.6**

### Property 20: Sequential step execution order
*For any* successful workflow execution, the steps should execute in strict order: Step 1 → Step 2 → Step 3 → Step 4 → Step 5, with each step completing before the next begins.
**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**

### Property 21: Failure halts execution
*For any* workflow execution where a step fails, no subsequent steps should execute, and the failure should be logged with details.
**Validates: Requirements 7.6**

## Error Handling

### Error Categories

1. **File System Errors**
   - Missing input directory: Create directory and log warning
   - Unreadable files: Log error with filename and continue processing other files
   - Missing output directory: Create directory automatically
   - Disk space issues: Log critical error and halt workflow

2. **Content Processing Errors**
   - Empty input files: Treat as valid but log warning
   - Invalid encoding: Attempt UTF-8 fallback, log warning if conversion needed
   - Oversized files: Skip files exceeding maxFileSize limit, log warning

3. **AI Processing Errors**
   - API timeout: Retry up to 3 times with exponential backoff
   - API rate limit: Wait and retry with appropriate delay
   - API failure: Log error and use original content without enhancement

4. **Format Generation Errors**
   - DOCX generation failure: Log error but continue with PDF and PPTX
   - PDF generation failure: Log error but continue with other formats
   - PPTX generation failure: Log error but continue with other formats
   - All formats fail: Log critical error and halt workflow

5. **Hook Errors**
   - Concurrent execution attempt: Queue the new execution
   - Hook configuration error: Log error and disable hook until fixed
   - Workflow script not found: Log critical error and alert user

### Error Recovery Strategies

- **Graceful Degradation**: If AI enhancement fails, proceed with unenhanced content
- **Partial Success**: Generate available formats even if one format fails
- **Retry Logic**: Implement exponential backoff for transient failures
- **User Notification**: Log all errors with sufficient detail for troubleshooting

## Testing Strategy

### Unit Testing

The system will use **Jest** as the testing framework for Node.js/TypeScript. Unit tests will cover:

1. **File Reader Tests**
   - Test filtering of file types
   - Test handling of empty directories
   - Test handling of permission errors

2. **Content Combiner Tests**
   - Test section structure creation
   - Test content distribution logic
   - Test placeholder generation for empty sections

3. **Format Generator Tests**
   - Test DOCX generation with sample content
   - Test PDF generation with sample content
   - Test PPTX generation with sample content
   - Test output path handling

4. **Logger Tests**
   - Test log entry formatting
   - Test different log levels
   - Test metadata inclusion

### Property-Based Testing

The system will use **fast-check** as the property-based testing library for JavaScript/TypeScript. Each property-based test will:

- Run a minimum of 100 iterations to ensure thorough coverage
- Use custom generators for domain-specific data (file structures, report content)
- Be tagged with comments explicitly referencing the correctness property from this design document

**Property Test Implementation Requirements:**
- Each correctness property listed above MUST be implemented by a SINGLE property-based test
- Each test MUST be tagged using this format: `// Feature: project-report-automation, Property N: [property text]`
- Tests MUST use appropriate generators to create random but valid test data
- Tests MUST verify the universal property holds across all generated inputs

### Integration Testing

Integration tests will verify:

1. **End-to-End Workflow**: Complete workflow execution from file reading to output generation
2. **Hook Integration**: File watcher triggering the workflow correctly
3. **Multi-Format Consistency**: All three output formats contain the same content
4. **Error Propagation**: Errors in one component are properly handled by the orchestrator

### Test Data

- Sample .txt and .md files with varying content lengths
- Edge cases: empty files, very large files, special characters
- Mock AI responses for consistent testing
- Temporary directories for isolated test execution

## Implementation Notes

### Directory Structure

```
.kiro/
├── hooks/
│   └── project-report-regenerator.json
├── scripts/
│   ├── generate-report.ts
│   ├── file-reader.ts
│   ├── content-combiner.ts
│   ├── ai-processor.ts
│   ├── format-generator.ts
│   ├── output-manager.ts
│   └── logger.ts
├── config/
│   └── workflow-config.json
└── specs/
    └── project-report-automation/
        ├── requirements.md
        ├── design.md
        └── tasks.md

project-input/
└── (user input files)

output/
├── report.docx
├── report.pdf
└── report.pptx
```

### Configuration

The workflow will use a JSON configuration file:

```json
{
  "inputDirectory": "project-input",
  "outputDirectory": "output",
  "aiModel": "gpt-4",
  "maxFileSize": 10485760,
  "logLevel": "info",
  "debounceMs": 2000,
  "retryAttempts": 3,
  "retryDelayMs": 1000
}
```

### Performance Considerations

- **Debouncing**: 2-second debounce prevents excessive workflow triggers
- **Async Processing**: All I/O operations use async/await for non-blocking execution
- **Streaming**: Large files should be processed in streams to manage memory
- **Caching**: Cache AI responses for identical content to reduce API calls

### Security Considerations

- **Path Validation**: Validate all file paths to prevent directory traversal attacks
- **File Size Limits**: Enforce maximum file size to prevent resource exhaustion
- **API Key Management**: Store AI API keys in environment variables, never in code
- **Input Sanitization**: Sanitize file content before AI processing to prevent injection attacks

## Dependencies

### NPM Packages

```json
{
  "dependencies": {
    "docx": "^8.5.0",
    "pdf-lib": "^1.17.1",
    "pptxgenjs": "^3.12.0",
    "chokidar": "^3.5.3",
    "openai": "^4.20.0"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "typescript": "^5.3.0",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.0",
    "fast-check": "^3.15.0",
    "ts-jest": "^29.1.0"
  }
}
```

### External Services

- **AI Service**: OpenAI API or Kiro's built-in AI capabilities for content enhancement
- **File System**: Node.js fs module for file operations
- **File Watching**: Chokidar for robust cross-platform file watching

## Deployment

### Setup Steps

1. Install Node.js (v18 or higher)
2. Run `npm install` to install dependencies
3. Configure AI API key in environment variables
4. Create `project-input` and `output` directories if they don't exist
5. Configure the Kiro hook using the provided configuration
6. Test the workflow manually before enabling the hook

### Usage

1. Add .txt or .md files to the `project-input` directory
2. The hook automatically triggers report generation
3. Check the `output` directory for generated reports
4. Review logs for any errors or warnings

### Maintenance

- Monitor log files for recurring errors
- Update AI prompts as needed for better content quality
- Adjust debounce timing based on usage patterns
- Regularly update dependencies for security patches
