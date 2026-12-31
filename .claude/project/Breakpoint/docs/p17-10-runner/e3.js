const { edit } = require('./edit-lib.js');
edit('C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up/breakpoint.html', [
  ["pivot: 0.3, wind: 1.3 }, use: { round: 'roundThai' } },", "pivot: 0.3, wind: 1.3 }, use: { round: 'roundThai' }, roundThai: { drop: -0.25, fwd: 0.125, yaw: 0.2, leg: [0, 0.15, 0] } },"],
  ["base: [0.2, 0, 0], fwd: 0.15, drop: 0.05, wind: 0.5 }, round: { leg: [0, 0.25, 0.1] } },", "base: [0.2, 0, 0], fwd: 0.15, drop: 0.05, wind: 0.5 }, round: { leg: [0, 0.25, 0.1] }, parry: { drop: 0.1, lean: 0.1, twist: 0.1, roll: -0.1, rdrop: 0.1, pitch: 0.1, brol: -0.1 } },"],
]);
