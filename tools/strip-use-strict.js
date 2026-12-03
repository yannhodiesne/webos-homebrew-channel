#!/usr/bin/env node

// Removes the "use strict" directive tsc emits at the top of compiled files
const fs = require('fs');
const path = require('path');

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (entry.name.endsWith('.js')) {
      const before = fs.readFileSync(p, 'utf8');
      const after = before.replace(/^"use strict";\s*\r?\n/, '');
      if (before !== after) fs.writeFileSync(p, after);
    }
  }
}

walk(path.join(__dirname, '..', 'frontend'));
