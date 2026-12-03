declare const window: any;
import kind = require('enyo/kind');
import Panels = require('moonstone/Panels');
import IconButton = require('moonstone/IconButton');
import BrowserPanel = require('./BrowserPanel');
import SettingsPanel = require('./SettingsPanel');

export = kind({
  name: 'myapp.MainView',
  classes: 'moon enyo-fit main-view',
  components: [
    {
      kind: Panels,
      pattern: 'activity',
      hasCloseButton: false,
      wrap: true,
      popOnBack: true,
      components: [
        {
          kind: BrowserPanel,
        },
      ],
      onTransitionFinish: 'transitionFinish',
    }
  ],
  create: function () {
    this.inherited(arguments);
    document.title = 'Homebrew Channel';

    try {
      if (window.PalmSystem) {
        document.addEventListener('webOSRelaunch', (function (this: any, data: any) {
          this.processLaunchParams(data.detail);
        }).bind(this));
        this.processLaunchParams(JSON.parse(window.PalmSystem.launchParams));
      } else {
        var launchParams = JSON.parse(decodeURIComponent(location.hash.substring(1)));
        if (typeof launchParams === 'object') {
          this.processLaunchParams(launchParams);
        }
      }
    } catch (err) {
      console.warn('Process launch params failed:', err);
    }
  },
  processLaunchParams: function (params: any) {
    console.info('parsing params:', params);
    if (typeof params === 'object' && params.launchMode === 'addRepository') {
      console.info('panels:', this.$.panels);

      var self = this;
      setTimeout(function () {
        self.requestPushPanel(null, {
          panel: {
            kind: SettingsPanel,
            templateAddRepository: params.url,
          }
        });
      }, 500);
    }
  },
  handlers: {
    onRequestPushPanel: 'requestPushPanel',
  },
  transitionFinish: function (evt: any, sender: any) {
    document.title = this.$.panels.getActive().title;
  },
  requestPushPanel: function (sender: any, ev: any) {
    this.$.panels.pushPanel(ev.panel);
  },
});
