#!/usr/bin/env node
'use strict';

// Backward-compatible package root: imports expose the headless library;
// direct execution continues to launch the interactive CLI.
if (require.main === module) {
  require('./cli');
} else {
  module.exports = require('./lib');
}
