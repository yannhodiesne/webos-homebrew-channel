/**
  Instantiate your enyo/Application kind in this file.  Note, application
  rendering should be deferred until the DOM is ready by wrapping it in a
  call to ready().
*/

import ready = require('enyo/ready');
import App = require('./App');

ready(function () {
  new App();
});
