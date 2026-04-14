import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import fs from 'node:fs';

const filePath = process.argv[2];
const type = process.argv[3];

if (!filePath || !type) {
  console.error("Usage: node parser-worker.js <file-path> <type>");
  process.exit(1);
}

try {
  const buffer = fs.readFileSync(filePath);
  if (type === 'pdf') {
    pdfParse(buffer).then(data => {
      process.stdout.write(data.text);
      process.exit(0);
    }).catch(err => {
      console.error(err);
      process.exit(1);
    });
  } else if (type === 'docx') {
    mammoth.extractRawText({ buffer }).then(result => {
      process.stdout.write(result.value);
      process.exit(0);
    }).catch(err => {
      console.error(err);
      process.exit(1);
    });
  } else {
    process.stdout.write(buffer.toString('utf-8'));
    process.exit(0);
  }
} catch (err) {
  console.error(err);
  process.exit(1);
}
