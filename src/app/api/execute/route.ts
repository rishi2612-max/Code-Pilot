import { NextResponse } from "next/server";
import { exec } from "child_process";
import fs from "fs";
import path from "path";
import { promisify } from "util";

const execPromise = promisify(exec);

const TEMP_DIR = path.join(process.cwd(), "tmp_runner");

// Ensure temp directory exists
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const EXTENSIONS: Record<string, string> = {
  python: "py",
  javascript: "js",
  typescript: "ts",
};

export async function POST(req: Request) {
  try {
    const { code, language } = await req.json();

    const ext = EXTENSIONS[language] || "txt";
    const filename = `runner_${Date.now()}.${ext}`;
    const filePath = path.join(TEMP_DIR, filename);

    // 1. Write code to local temp file
    // Note: We use try/finally to ensure cleanup
    await fs.promises.writeFile(filePath, code);

    let stdout = "";
    let stderr = "";
    let exitCode = 0;

    try {
      // 2. Determine command
      let command = "";
      if (language === "python") {
        command = `python "${filePath}"`;
      } else if (language === "javascript") {
        command = `node "${filePath}"`;
      } else if (language === "typescript") {
        // Use ts-node if available, or just fallback to node (though TS won't run directly)
        command = `npx ts-node "${filePath}"`;
      } else {
        throw new Error(`Execution for ${language} is not supported locally.`);
      }

      // 3. Execute
      const { stdout: out, stderr: err } = await execPromise(command, {
        timeout: 10000, // 10s limit
        maxBuffer: 1024 * 1024, // 1MB buffer
      });
      
      stdout = out;
      stderr = err;
    } catch (runError: any) {
      stderr = runError.stderr || runError.message;
      exitCode = runError.code || 1;
    } finally {
      // 4. Cleanup
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    }

    // 5. Return in Piston-compatible format for UI compatibility
    return NextResponse.json({
      run: {
        stdout,
        stderr,
        output: stdout || stderr,
        code: exitCode,
        signal: null,
      },
    });
  } catch (error: any) {
    console.error("Local execution error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
