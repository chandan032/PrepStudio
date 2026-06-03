const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

// Match Judge0 language IDs
const LANG_CONFIG = {
  63: { ext: 'js', cmd: (file) => `node ${file}` },
  74: { ext: 'ts', cmd: (file) => `node ${file}` }, // We will strip TS types or just run as JS for now since it's compiled out
  71: { ext: 'py', cmd: (file) => `python3 ${file}` },
  62: { ext: 'java', cmd: (file) => `javac ${file} && java -cp ${path.dirname(file)} ${path.parse(file).name}` },
  54: { ext: 'cpp', cmd: (file) => `g++ -O2 ${file} -o ${file}.out && ${file}.out` }
};

app.post('/execute', (req, res) => {
  const { sourceCode, languageId } = req.body;
  const config = LANG_CONFIG[languageId];
  
  if (!config) {
    return res.status(400).json({ error: "Language not supported by local executor" });
  }

  const id = crypto.randomBytes(8).toString('hex');
  const filename = languageId === 62 ? `Main_${id}.java` : `code_${id}.${config.ext}`;
  const filepath = path.join('/tmp', filename);

  let code = sourceCode;
  if (languageId === 62) {
      code = code.replace(/public\s+class\s+[A-Za-z0-9_]+/, `public class Main_${id}`);
  }

  // Very naive TS to JS execution (just remove TS syntax if simple, or assume it's valid JS)
  // Real TS execution would require ts-node, but we keep it lightweight.

  fs.writeFileSync(filepath, code);

  const command = config.cmd(filepath);
  
  exec(command, { timeout: 5000 }, (error, stdout, stderr) => {
    try { fs.unlinkSync(filepath); } catch(e) {}
    if (languageId === 62) try { fs.unlinkSync(filepath.replace('.java', '.class')); } catch(e) {}
    if (languageId === 54) try { fs.unlinkSync(filepath + '.out'); } catch(e) {}

    let compile_output = "";
    if (error && error.code !== 1 && error.code !== 2) {
      if (error.killed) compile_output = "Execution Timed Out (5s limit)";
      else compile_output = error.message;
    }

    res.json({
      stdout: stdout || "",
      stderr: stderr || "",
      compile_output: compile_output,
      status: {
        id: error ? 4 : 3,
        description: error ? "Error" : "Accepted"
      }
    });
  });
});

app.listen(2000, () => console.log('Local code executor running on port 2000'));
