// usage: node apply-idle.js <idle-output.txt>  -> writes the "style: key old to new, ..." lines of idle.js into the MOVE_STYLE rows of breakpoint.html (CRLF kept)
const fs = require('fs');
const FILE = 'C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up/breakpoint.html';
let text = fs.readFileSync(FILE, 'utf8');
const changes = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter((l) => /^[a-z]+: [a-zA-Z]+ -?[\d.]+ to -?[\d.]+/.test(l));
const fmt = (v) => String(v);
for (const line of changes) {
  const [id, rest] = [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 2)];
  const start = text.indexOf('\n  ' + id + ': { label:');
  if (start < 0) throw new Error('style ' + id);
  const next = text.indexOf('\n  ', start + 5);
  let end = start + 1; const re = /\n  [a-z]+: \{ label:/g; re.lastIndex = start + 5; const m = re.exec(text); end = m ? m.index : text.indexOf('\n};', start);
  let block = text.slice(start, end);
  for (const part of rest.split(', ')) {
    const mm = /^([a-zA-Z]+) (-?[\d.]+) to (-?[\d.]+)$/.exec(part);
    if (!mm) throw new Error('part ' + part);
    const [, key, a0, b0] = mm; const oldV = process.argv[3] === 'rev' ? b0 : a0, newV = process.argv[3] === 'rev' ? a0 : b0;
    const rx = new RegExp('(\\b' + key + ': )(-?[\\d.]+)(?=[,\\s])', 'g');
    let n = 0;
    block = block.replace(rx, (all, pre, num) => { n++; if (Math.abs(parseFloat(num) - parseFloat(oldV)) > 1e-9) throw new Error(id + ' ' + key + ' is ' + num + ' not ' + oldV); return pre + fmt(parseFloat(newV)); });
    if (n !== 1) throw new Error(id + ' ' + key + ' found ' + n);
  }
  text = text.slice(0, start) + block + text.slice(end);
}
fs.writeFileSync(FILE, text);
console.log('applied', changes.length, 'styles');
