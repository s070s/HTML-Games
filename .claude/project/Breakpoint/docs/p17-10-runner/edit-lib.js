const fs = require('fs');
exports.edit = (file, pairs) => {
  let text = fs.readFileSync(file, 'utf8');
  for (const [a0, b0, n = 1] of pairs) {
    const a = a0.replace(/\r?\n/g, '\r\n'), b = b0.replace(/\r?\n/g, '\r\n');
    const count = text.split(a).length - 1;
    if (count !== n) throw new Error('count ' + count + ' != ' + n + ' for ' + a.slice(0, 80));
    text = text.split(a).join(b);
  }
  fs.writeFileSync(file, text);
};
