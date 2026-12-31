// usage: node splice.js <REFERENCE-breakpoint.md> <entry.md>  replaces the P19-19 entry (from its "### P19-19" heading to the "## Appendix D" heading after it) with entry.md, keeping CRLF and the BOM
const fs = require('fs');
const [file, entryFile] = process.argv.slice(2);
const text = fs.readFileSync(file, 'utf8');
const start = text.indexOf('### P19-19 charge every strike');
const marker = text.indexOf('\n## Appendix D - Audit findings', start);
if (start < 0 || marker < 0 || text.indexOf('### P19-19 charge every strike', start + 5) >= 0) throw new Error('markers');
const end = marker + 1;
let entry = fs.readFileSync(entryFile, 'utf8').replace(/\r\n/g, '\n').trimEnd();
entry = entry.replace(/\n/g, '\r\n') + '\r\n\r\n';
fs.writeFileSync(file, text.slice(0, start) + entry + text.slice(end));
console.log('spliced', entry.length);
