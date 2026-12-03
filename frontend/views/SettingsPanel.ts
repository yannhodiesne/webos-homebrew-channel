declare const global: any;
import kind = require('enyo/kind');
import DataRepeater = require('enyo/DataRepeater');
import Collection = require('enyo/Collection');
import Dialog = require('moonstone/Dialog');
import Panel = require('moonstone/Panel');
import Scroller = require('moonstone/Scroller');
import Divider = require('moonstone/Divider');
import ToggleItem = require('moonstone/ToggleItem');
import Tooltip = require('moonstone/Tooltip');
import Icon = require('moonstone/Icon');
import Button = require('moonstone/Button');
import Input = require('moonstone/Input');
import InputDecorator = require('moonstone/InputDecorator');
import ItemOverlay = require('moonstone/ItemOverlay');
var ItemOverlaySupport = ItemOverlay.ItemOverlaySupport;
import Marquee = require('moonstone/Marquee');
var MarqueeText = Marquee.Text;
import Item = require('moonstone/Item');
import Popup = require('moonstone/Popup');
import TooltipDecorator = require('moonstone/TooltipDecorator');
import LabeledTextItem = require('moonstone/LabeledTextItem');
import LunaService = require('enyo-webos/LunaService');
import ConfigUtils = require('../configutils');

var not = function (x: any) { return !x };

var magic = {t: 0, n: 0};

export = kind({
  name: 'SettingsPanel',
  kind: Panel,
  title: 'Settings',
  headerType: 'medium',
  components: [
    {
      kind: Scroller, fit: true, components: [
        {
          classes: 'moon-hspacing top', components: [
            {
              components: [
                {kind: Divider, content: 'Root configuration'},
                {kind: ToggleItem, name: 'telnet', disabled: true, content: 'Telnet', onchange: 'updateConfiguration'},
                {kind: ToggleItem, name: 'sshd', disabled: true, content: 'SSH Server', onchange: 'updateConfiguration'},
                {kind: ToggleItem, name: 'blockUpdates', disabled: true, content: 'Block system updates', onchange: 'updateConfiguration'},
                {
                  kind: TooltipDecorator, components: [
                    {kind: ToggleItem, name: 'failsafe', disabled: true, content: 'Failsafe mode', onchange: 'updateConfiguration'},
                    {
                      kind: Tooltip, position: 'right bottom', components: [
                        {content: 'This disables all early system modifications and leaves recovery telnet running. Gets automatically tripped in case of a reboot/crash during early system startup.', uppercase: false, style: 'width: 30rem; white-space: normal'}
                      ]
                    },
                  ], style: 'width: 100%',
                },
                {kind: Divider, content: 'System information'},
                {
                  kind: LabeledTextItem,
                  name: 'version',
                  label: 'webosbrew version',
                  text: 'unknown',
                  ontap: 'versionTap',
                },
                {
                  kind: LabeledTextItem,
                  label: 'Root status',
                  text: 'unknown',
                  name: 'rootStatus',
                  disabled: true,
                },
                {
                  kind: LabeledTextItem,
                  label: 'System reboot',
                  name: 'rebootStatus',
                  text: 'No pending configuration changes',
                  ontap: 'reboot',
                },
              ],
              classes: 'moon-6h',
            },
            {
              components: [
                {kind: Divider, content: 'Repositories'},
                {kind: ToggleItem, content: 'https://repo.webosbrew.org - Default repository', checked: true, name: 'enableDefault', ontap: 'saveRepositories'},
                {kind: ToggleItem, content: 'https://repo.webosbrew.org - Extra non-free software', checked: false, name: 'enableNonfree', ontap: 'saveRepositories'},
                {
                  kind: DataRepeater, name: 'extraRepositories',
                  components: [
                    {
                      components: [
                        {
                          kind: Item, mixins: [ItemOverlaySupport], components: [
                            {kind: MarqueeText, content: 'https://repo.webosbrew.org/api/', name: 'repoURL'}
                          ], endingComponents: [
                            {kind: Icon, icon: 'trash', small: true}
                          ],
                        },
                      ],
                      bindings: [
                        {from: 'model.url', to: '$.repoURL.content'},
                      ],
                      ontap: 'repoClicked',
                    },
                  ],
                },
                {kind: Item, content: 'Add repository', centered: true, style: 'margin-top: 3rem', ontap: 'showRepoAddDialog'},
              ],
              classes: 'moon-16h',
            }
          ]
        }
      ]
    },
    {kind: Popup, name: 'errorPopup', content: 'An error occurred while downloading repository.', allowHtml: true, modal: true, allowBackKey: true},
    {kind: LunaService, name: 'getConfiguration', service: 'luna://org.webosbrew.hbchannel.service', method: 'getConfiguration', onResponse: 'onGetConfiguration', onError: 'onGetConfiguration'},
    {kind: LunaService, name: 'setConfiguration', service: 'luna://org.webosbrew.hbchannel.service', method: 'setConfiguration', onResponse: 'onSetConfiguration', onError: 'onSetConfiguration'},
    {kind: LunaService, name: 'reboot', service: 'luna://org.webosbrew.hbchannel.service', method: 'reboot'},
    {
      name: 'repoAddDialog',
      kind: Dialog,
      title: 'Add repository',
      subTitle: 'Enter repository URL:',
      message: [
        {kind: InputDecorator, components: [
          {kind: Input, placeholder: 'https://...', type: 'url', name: 'repositoryDialogURL', style: 'width: 100%'},
        ], style: 'width: 100%; margin-bottom: 1em'},
      ],
      components: [
        {kind: Button, content: 'Add repository', ontap: 'addRepositorySubmit'},
      ]
    }
  ],

  // This is set when processing addRepository launchMode
  templateAddRepository: null,
  extraRepositories: null, //  new Collection([{url: 'test1'}, {url: 'test2'}]),

  rootTextStatus: 'pending...',
  rootIsActive: false,
  telnetEnabled: false,
  sshdEnabled: false,
  blockUpdates: false,
  failsafe: false,
  rebootRequired: false,

  bindings: [
    {from: "rootTextStatus", to: '$.rootStatus.text'},
    {from: "rootIsActive", to: '$.telnet.disabled', transform: not},
    {from: "rootIsActive", to: '$.sshd.disabled', transform: not},
    {from: "rootIsActive", to: '$.blockUpdates.disabled', transform: not},
    {from: "rootIsActive", to: '$.failsafe.disabled', transform: not},
    {from: "rootIsActive", to: '$.reboot.disabled', transform: not},
    {from: "rebootRequired", to: '$.rebootStatus.text', transform: function (v: any) {
      return v ? 'Configuration changes pending - reboot required' : 'No pending configuration changes';
    }},
    {from: "telnetEnabled", to: '$.telnet.checked', oneWay: false},
    {from: "sshdEnabled", to: '$.sshd.checked', oneWay: false},
    {from: "blockUpdates", to: '$.blockUpdates.checked', oneWay: false},
    {from: "failsafe", to: "$.failsafe.checked", oneWay: false},
    {from: "extraRepositories", to: "$.extraRepositories.collection"},
  ],

  create: function () {
    this.inherited(arguments);
    this.$.getConfiguration.send({});

    var repositoriesConfig = ConfigUtils.getConfig();

    this.set('extraRepositories', new Collection(repositoriesConfig.repositories));
    this.$.enableDefault.set('checked', !repositoriesConfig.disableDefault);
    this.$.enableNonfree.set('checked', repositoriesConfig.enableNonfree);

    global.webOS.fetchAppInfo((function (this: any, info: any) {
      this.$.version.set('text', info.version);
    }).bind(this));
  },
  transitionFinished: function (evt: any) {
    if (!evt.isOffscreen) {
      console.info('Transition finish in settings!');
      if (this.templateAddRepository !== null) {
        this.$.repoAddDialog.show();
        this.$.repoAddDialog.$.message.$.repositoryDialogURL.set('value', this.templateAddRepository);
      }
    }
  },
  repoClicked: function (sender: any, evt: any) {
    console.info(evt, evt.model);
    this.extraRepositories.remove(evt.model);
    this.saveRepositories();
  },
  showRepoAddDialog: function (sender: any, evt: any) {
    this.$.repoAddDialog.show();
  },
  addRepositorySubmit: function (sender: any, evt: any) {
    var input = this.$.repoAddDialog.$.message.$.repositoryDialogURL;
    var url = (input.getValue() || '').trim();
    if (url && !/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = 'https://' + url;
    if (!/^https?:\/\/[^\s/]+/i.test(url)) {
      this.$.errorPopup.set('content', 'Please enter a valid http(s) URL.');
      this.$.errorPopup.show();
      return;
    }
    if (this.extraRepositories.models.some(function (m: any) { return m.get('url') === url; })) {
      this.$.repoAddDialog.hide();
      return;
    }
    this.extraRepositories.add([{url: url}]);
    input.set('value', '');
    this.$.repoAddDialog.hide();
    this.saveRepositories();
  },
  saveRepositories: function (sender: any, evt: any) {
    var repos = [];
    for (var i = 0; i < this.extraRepositories.models.length; i++) {
      repos.push(this.extraRepositories.models[i]);
    }

    ConfigUtils.setConfig({
      repositories: repos,
      disableDefault: !this.$.enableDefault.get('checked'),
      enableNonfree: this.$.enableNonfree.get('checked'),
    });
  },
  onGetConfiguration: function (sender: any, response: any) {
    console.info(sender, response);
    if (response.errorText) {
      this.set('rootTextStatus', response.errorText);
    } else {
      this.set('rootIsActive', response.root);
      this.set('rootTextStatus', response.root ? 'ok' : 'unelevated');
      this.set('telnetEnabled', !response.telnetDisabled);
      this.set('sshdEnabled', response.sshdEnabled);
      this.set('blockUpdates', response.blockUpdates);
      this.set('failsafe', response.failsafe);
    }
  },
  onSetConfiguration: function (sender: any, response: any) {
    if (!response.errorText) this.set('rebootRequired', true);
    if (response.errorText) {
      this.$.errorPopup.set('content', 'An error occurred during configuration change: ' + response.errorText);
      this.$.errorPopup.show();
    }
  },
  updateConfiguration: function () {
    this.set('rebootRequired', true);
    this.$.setConfiguration.send({
      telnetDisabled: !this.telnetEnabled,
      sshdEnabled: this.sshdEnabled,
      blockUpdates: this.blockUpdates,
      failsafe: this.failsafe,
    })
  },
  versionTap: function (sender: any, evt: any) {
    var t = new Date().getTime();
    if (t - magic.t > 5000) magic.n = 0;
    magic.n += 1;
    magic.t = t;
    if (magic.n == 7) {
      magic.n = 0;
      this.$.errorPopup.set('content', 'hello world!');
      this.$.errorPopup.show();
    }
  },
  reboot: function () {
    this.$.reboot.send({reason: 'SwDownload'});
    this.$.errorPopup.set('content', 'Rebooting...');
    this.$.errorPopup.set('allowBackKey', false);
    this.$.errorPopup.set('spotlightModal', true);
    this.$.errorPopup.show();
  },
});
