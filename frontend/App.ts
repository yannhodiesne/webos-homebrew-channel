/**
  Define your enyo/Application kind in this file.
*/

import kind = require('enyo/kind');
import Application = require('enyo/Application');
import MainView = require('./views/MainView');

export = kind({
  kind: Application,
  view: MainView
});
