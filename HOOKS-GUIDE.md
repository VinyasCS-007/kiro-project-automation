# Kiro Hooks & Automation Guide

## 🎯 Overview

This project includes two methods for automatic report generation:
1. **Kiro Hooks** (Native Kiro IDE integration)
2. **File Watcher Script** (Standalone Node.js script)

Both methods automatically regenerate reports when you add or modify files in the `project-input/` directory.

---

## 🔧 Method 1: Kiro Hooks (Recommended for Kiro IDE)

### What is a Kiro Hook?

A Kiro Hook is a native IDE feature that automatically triggers actions when specific events occur (like file changes).

### Configuration

The hook is already configured in `.kiro/hooks/project-report-regenerator.json`:

```json
{
  "name": "project-report-regenerator",
  "trigger": {
    "type": "fileChange",
    "patterns": [
      "project-input/**/*.txt",
      "project-input/**/*.md"
    ],
    "events": ["create", "modify"],
    "debounceMs": 2000
  },
  "action": {
    "type": "executeScript",
    "script": "node dist/.kiro/scripts/generate-report.js"
  },
  "enabled": true
}
```

### How to Use

1. **Enable the Hook** (if not already enabled):
   - Open Kiro IDE
   - Go to the Agent Hooks section in the Explorer view
   - Find "project-report-regenerator"
   - Toggle it to enabled

2. **Test It**:
   ```bash
   # Add a new file
   echo "New content" > project-input/test.txt
   
   # The hook will automatically trigger and regenerate reports!
   ```

3. **Monitor Execution**:
   - Check the Kiro IDE output panel for logs
   - Reports will be regenerated in the `output/` directory

### Features

- ✅ **Automatic Detection**: Watches for file create/modify events
- ✅ **Debouncing**: Waits 2 seconds after last change before triggering
- ✅ **IDE Integration**: Shows progress in Kiro IDE
- ✅ **No Manual Process**: Runs in the background

---

## 🔄 Method 2: File Watcher Script (Standalone)

### What is the File Watcher?

A standalone Node.js script using `chokidar` that watches for file changes and triggers report generation.

### How to Use

1. **Start the Watcher**:
   ```bash
   npm run watch
   ```

2. **You'll see**:
   ```
   Starting file watcher for automatic report generation
   Watching: project-input/**/*.{txt,md}
   Press Ctrl+C to stop
   ============================================================
   File watcher started successfully
   Waiting for file changes...
   ```

3. **Test It**:
   - In another terminal, add or modify a file:
     ```bash
     echo "Test content" > project-input/test.txt
     ```
   
   - The watcher will detect it and regenerate reports:
     ```
     File added: project-input/test.txt
     Report regeneration scheduled in 2000ms...
     ============================================================
     Triggering report generation workflow
     ============================================================
     ```

4. **Stop the Watcher**:
   - Press `Ctrl+C` in the terminal

### Features

- ✅ **Concurrency Control**: Prevents multiple simultaneous executions
- ✅ **Execution Queue**: Queues triggers if workflow is already running
- ✅ **Debouncing**: Waits 2 seconds after last change
- ✅ **Detailed Logging**: Shows all file changes and workflow progress
- ✅ **Graceful Shutdown**: Clean exit with Ctrl+C

---

## 📊 Comparison

| Feature | Kiro Hooks | File Watcher Script |
|---------|------------|---------------------|
| **Setup** | Enable in IDE | Run `npm run watch` |
| **IDE Integration** | ✅ Yes | ❌ No |
| **Standalone** | ❌ No | ✅ Yes |
| **Background Process** | ✅ Yes | ⚠️ Terminal required |
| **Concurrency Control** | ✅ Built-in | ✅ Implemented |
| **Debouncing** | ✅ 2 seconds | ✅ 2 seconds |
| **Best For** | Kiro IDE users | Any environment |

---

## 🎬 Demo Workflow

### Using File Watcher

```bash
# Terminal 1: Start the watcher
npm run watch

# Terminal 2: Make changes
echo "# Project Update" > project-input/update.md
echo "New findings..." >> project-input/update.md

# Terminal 1: Watch the magic happen!
# Reports are automatically regenerated
```

### Using Kiro Hooks

```bash
# Just enable the hook in Kiro IDE, then:
echo "# Project Update" > project-input/update.md

# Check the output directory - reports are updated!
dir output
```

---

## ⚙️ Configuration

### Adjust Debounce Time

**For Kiro Hooks**: Edit `.kiro/hooks/project-report-regenerator.json`:
```json
{
  "trigger": {
    "debounceMs": 3000  // Change to 3 seconds
  }
}
```

**For File Watcher**: Edit `.kiro/scripts/watch-and-generate.ts`:
```typescript
const watcher = new FileWatcher(3000); // Change to 3 seconds
```

### Watch Different File Types

**For Kiro Hooks**: Edit `.kiro/hooks/project-report-regenerator.json`:
```json
{
  "trigger": {
    "patterns": [
      "project-input/**/*.txt",
      "project-input/**/*.md",
      "project-input/**/*.doc"  // Add more patterns
    ]
  }
}
```

**For File Watcher**: Edit `.kiro/scripts/watch-and-generate.ts`:
```typescript
chokidar.watch('project-input/**/*.{txt,md,doc}', { // Add more extensions
```

---

## 🐛 Troubleshooting

### Hook Not Triggering

1. **Check if enabled**: Look in Kiro IDE Agent Hooks section
2. **Rebuild**: Run `npm run build` to ensure latest code
3. **Check patterns**: Verify file matches the patterns in hook config
4. **Check logs**: Look at Kiro IDE output panel

### File Watcher Not Detecting Changes

1. **Check if running**: Ensure `npm run watch` is active
2. **Check file location**: Files must be in `project-input/` directory
3. **Check file extension**: Only `.txt` and `.md` files are watched
4. **Restart watcher**: Stop (Ctrl+C) and restart

### Multiple Executions

- Both methods have debouncing (2 second delay)
- If you see multiple executions, wait for the debounce period
- The system queues executions to prevent conflicts

---

## 🚀 Advanced Usage

### Run Watcher in Background (Linux/Mac)

```bash
# Start in background
npm run watch > watcher.log 2>&1 &

# Check if running
ps aux | grep watch-and-generate

# Stop
pkill -f watch-and-generate
```

### Run Watcher in Background (Windows)

```powershell
# Start in new window
Start-Process powershell -ArgumentList "npm run watch"

# Or use Windows Task Scheduler for persistent background execution
```

### Custom Hook Actions

You can create additional hooks for other workflows. Example:

```json
{
  "name": "backup-on-change",
  "trigger": {
    "type": "fileChange",
    "patterns": ["output/**/*"]
  },
  "action": {
    "type": "executeScript",
    "script": "node backup-script.js"
  }
}
```

---

## 📝 Summary

- **Kiro Hooks**: Best for Kiro IDE users, seamless integration
- **File Watcher**: Best for any environment, more control
- **Both**: Provide automatic report regeneration with debouncing and concurrency control

Choose the method that works best for your workflow! 🎉
