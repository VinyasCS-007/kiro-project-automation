# Project Report Automation

Automated project report generation system with Kiro Hooks integration. Automatically generates professional reports in DOCX, PDF, and PowerPoint formats from input documentation files.

## Features

- 📁 **Automatic File Monitoring**: Watches for new .txt and .md files
- 📊 **Multi-Format Output**: Generates DOCX, PDF, and PPTX reports
- 🤖 **AI Enhancement**: Optional AI-powered content expansion (requires OpenAI API key)
- 📝 **Structured Reports**: Automatically organizes content into standard sections
- 🔍 **Comprehensive Logging**: Detailed execution logs for monitoring and debugging
- ⚡ **Error Resilience**: Graceful degradation with partial success support

## Quick Start

### Prerequisites

- Node.js v18 or higher
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Build TypeScript files
npm run build
```

### Configuration

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. (Optional) Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_api_key_here
```

Note: The system works without an API key but will skip AI enhancement.

### Usage

#### Manual Execution

1. Add your .txt or .md files to the `project-input` directory
2. Run the report generator:
```bash
npm run generate-report
```

3. Find your generated reports in the `output` directory:
   - `output/report.docx`
   - `output/report.pdf`
   - `output/report.pptx`

#### With Kiro Hooks (Automatic - Kiro IDE)

The system can automatically regenerate reports when files are added or modified:

1. Enable the hook in Kiro IDE (Agent Hooks section)
2. Add or modify files in `project-input`
3. Reports are automatically regenerated

See [HOOKS-GUIDE.md](HOOKS-GUIDE.md) for detailed instructions.

#### With File Watcher (Automatic - Any Environment)

Run a background process that watches for file changes:

```bash
npm run watch
```

This will:
- Monitor `project-input/` for .txt and .md file changes
- Automatically regenerate reports when changes are detected
- Show detailed logs of all operations
- Queue executions if workflow is already running

Press `Ctrl+C` to stop the watcher.

See [HOOKS-GUIDE.md](HOOKS-GUIDE.md) for detailed instructions.

## Project Structure

```
.
├── .kiro/
│   ├── config/          # Configuration files
│   ├── hooks/           # Kiro Hook definitions
│   ├── scripts/         # TypeScript source files
│   └── specs/           # Feature specifications
├── project-input/       # Input .txt and .md files
├── output/              # Generated reports
├── package.json
└── README.md
```

## Report Structure

Generated reports include the following sections:

1. **Title**: Extracted from input files or auto-generated
2. **Abstract**: Executive summary
3. **Introduction**: Background and context
4. **Methodology**: Approach and methods
5. **Results**: Findings and outcomes
6. **Conclusion**: Summary and recommendations

## Configuration

Edit `.kiro/config/workflow-config.json` to customize:

- `inputDirectory`: Where to read input files (default: "project-input")
- `outputDirectory`: Where to save reports (default: "output")
- `maxFileSize`: Maximum file size in bytes (default: 10MB)
- `logLevel`: Logging verbosity (default: "info")
- `debounceMs`: Delay before processing multiple changes (default: 2000ms)

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- logger.test.ts

# Run tests in watch mode
npm run test:watch
```

### Building

```bash
npm run build
```

## Troubleshooting

### No input files found

- Ensure .txt or .md files are in the `project-input` directory
- Check file permissions

### Format generation fails

- Verify all dependencies are installed: `npm install`
- Check the logs for specific error messages
- Ensure output directory is writable

### AI enhancement not working

- Verify `OPENAI_API_KEY` is set in `.env`
- Check API key validity
- System will work without AI enhancement (uses original content)

## License

MIT

## Support

For issues and questions, please check the logs in the console output for detailed error messages.
