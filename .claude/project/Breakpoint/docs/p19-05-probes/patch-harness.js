const fs = require('fs');
const file = __dirname + '/harness2.js';
let s = fs.readFileSync(file, 'utf8');
const from = "if (process.env.BP_EVAL) { try { console.log(await ev(process.env.BP_EVAL));";
if (!s.includes(from)) throw new Error('anchor missing');
s = s.replace(from, "if (process.env.BP_PRE) ev(process.env.BP_PRE);\n  if (process.env.BP_EVAL_FILE) process.env.BP_EVAL = fs.readFileSync(process.env.BP_EVAL_FILE, 'utf8');\n  " + from);
fs.writeFileSync(file, s);
console.log('patched');
