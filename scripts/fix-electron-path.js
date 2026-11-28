const fs = require('fs');
const path = require('path');

const electronDir = path.join(__dirname, '..', 'node_modules', 'electron');
const pathFile = path.join(electronDir, 'path.txt');
const indexFile = path.join(electronDir, 'index.js');

if (fs.existsSync(pathFile)) {
  const trimmed = fs.readFileSync(pathFile, 'utf8').replace(/\r|\n/g, '').trim();
  if (trimmed) fs.writeFileSync(pathFile, trimmed);
}

if (fs.existsSync(indexFile)) {
  const src = fs.readFileSync(indexFile, 'utf8');
  const next = src.replace(
    "executablePath = fs.readFileSync(pathFile, 'utf-8');",
    "executablePath = fs.readFileSync(pathFile, 'utf-8').replace(/\\r|\\n/g, '').trim();"
  );
  if (next !== src) fs.writeFileSync(indexFile, next);
}
