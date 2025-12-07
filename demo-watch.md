# Watch Demo

## Test the File Watcher

### Step 1: Start the Watcher

Open a terminal and run:
```bash
npm run watch
```

You should see:
```
Starting file watcher for automatic report generation
Watching: project-input/**/*.{txt,md}
Press Ctrl+C to stop
============================================================
File watcher started successfully
Waiting for file changes...
```

### Step 2: Trigger a Change

Open another terminal and run:
```bash
echo "# Demo Update" > project-input/demo.md
echo "This is a test of the automatic regeneration system." >> project-input/demo.md
```

### Step 3: Watch the Magic

In the first terminal (where the watcher is running), you'll see:
```
File added: project-input/demo.md
Report regeneration scheduled in 2000ms...

============================================================
Triggering report generation workflow
============================================================
[INFO] Starting Project Report Generation Workflow
[INFO] Step started: Step 1: Read files
[INFO] File processed: demo.md
[INFO] File processed: project-overview.md
[INFO] File processed: technical-details.txt
...
✓ Report regeneration completed successfully!
Generated 3 file(s) in XXXms

Waiting for file changes...
```

### Step 4: Verify Output

Check the output directory:
```bash
dir output
```

You should see updated timestamps on:
- report.docx
- report.pdf
- report.pptx

### Step 5: Test Debouncing

Make multiple rapid changes:
```bash
echo "Update 1" >> project-input/demo.md
echo "Update 2" >> project-input/demo.md
echo "Update 3" >> project-input/demo.md
```

Notice that the watcher waits 2 seconds after the last change before triggering, preventing multiple unnecessary regenerations.

### Step 6: Test Concurrency Control

While a workflow is running, make another change. The system will queue the execution and run it after the current one completes.

### Step 7: Stop the Watcher

Press `Ctrl+C` in the terminal running the watcher.

You'll see:
```
Shutting down file watcher...
Goodbye!
```

## Success! 🎉

Your automatic report generation system is now fully operational!
