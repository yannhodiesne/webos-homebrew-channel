declare const global: any;
declare const webOS: any;
import kind = require('enyo/kind');
import Panel = require('moonstone/Panel');
import AjaxSource = require('enyo/AjaxSource');
import Spinner = require('moonstone/Spinner');
import Popup = require('moonstone/Popup');
import Icon = require('moonstone/Icon');
import Divider = require('moonstone/Divider');
import Item = require('moonstone/Item');
import MoonImage = require('moonstone/Image');
import Model = require('enyo/Model');
import States = require('enyo/States');
import Button = require('moonstone/Button');
import Dialog = require('moonstone/Dialog');
import ProgressButton = require('moonstone/ProgressButton');
import Marquee = require('moonstone/Marquee');
var MarqueeText = Marquee.Text;
import BodyText = require('moonstone/BodyText');
import LunaService = require('enyo-webos/LunaService');
import Scroller = require('moonstone/Scroller');
import LabeledTextItem = require('moonstone/LabeledTextItem');
import FittableRows = require('layout/FittableRows');
import FittableColumns = require('layout/FittableColumns');
import DOMPurify = require('dompurify/dist/purify.cjs.js');
import baseurl = require('../baseurl');
var resolveURL = baseurl.resolveURL;

DOMPurify.addHook('afterSanitizeAttributes', function (node: any) {
  if ('href' in node) {
    console.info(node);

    node.setAttribute('data-href', node.href);
    node.setAttribute('href', 'javascript:openLinkInBrowser(' + JSON.stringify(node.href)+ ')');
  }
});


global.openLinkInBrowser = function (url: any) {
  try {
    webOS.service.request('luna://com.webos.applicationManager', {
      method: 'launch',
      parameters: {id: 'com.webos.app.browser', params: {target: url}},
      onSuccess: function (res: any) { console.info(res); },
      onFailure: function (res: any) { console.warn(res); },
    });
  } catch (err) {
    console.warn(err);
  }
}

export = kind({
  name: 'DetailsPanel',
  kind: Panel,
  title: '',
  titleBelow: '',
  headerType: 'medium',
  headerComponents: [
    {
      kind: MoonImage,
      name: 'headerImage',
      style: 'width: 5rem; height: 5rem; float: left; padding-right: 1rem; padding-top: 0.25rem;',
      sizing: 'contain',
    },
  ],
  handlers: {
    onSpotlightKeyUp: 'onKeyUp',
  },
  components: [
    {kind: Spinner, name: 'spinner', content: 'Loading...', center: true, middle: true},
    {kind: Popup, name: 'errorPopup', content: 'An error occurred while loading app info.', modal: false, autoDismiss: true, allowBackKey: true, allowHtml: true},
    {
      kind: FittableColumns,
      classes: 'enyo-fill',
      components: [
        {classes: 'moon-6h', components: [
          {kind: Divider, content: 'App information'},
          {
            kind: LabeledTextItem,
            label: 'Version',
            name: 'version',
            text: 'unknown',
            disabled: true,
          },
          {
            kind: LabeledTextItem,
            label: 'Root required',
            name: 'rootRequired',
            text: 'unknown',
            disabled: true,
          },
          {
            components: [
              {
                name: 'installButton', kind: ProgressButton, content: 'Install', progress: 0,
                classes: 'full-button',
                minWidth: false,
                ontap: 'installApp',
                disabled: true,
              },
            ],
          },
          {
            components: [
              {
                name: 'launchButton', kind: Button, content: 'Launch',
                classes: 'full-button',
                minWidth: false,
                ontap: 'launchApp',
                disabled: true,
              },
            ],
          },
          {
            components: [
              {
                name: 'uninstallButton', kind: Button, content: 'Uninstall',
                classes: 'full-button',
                minWidth: false,
                ontap: 'uninstallApp',
                disabled: true,
                small: true,
              },
            ],
          },
        ]},

        {kind: FittableRows, fit: true, components: [
          {kind: Divider, content: 'Description'},
          {fit: true,
            kind: Scroller,
            horizontal: 'hidden',
            spotlightPagingControls: true,
            components: [
              {
                name: 'appDescription',
                kind: BodyText,
                classes: 'app-description',
                content: 'No description provided for this package',
                allowHtml: true,
                spotlight: true,
              },
              {
                kind: LabeledTextItem,
                label: 'Project page',
                name: 'projectPage',
                text: 'unknown',
                disabled: true,
                ontap: 'openProjectPage',
              },
            ],
          },
        ]}
      ]
    },

    {
      name: 'uninstallDialog',
      kind: Dialog,
      title: 'Uninstall',
      message: 'This will remove the application and all its data. This cannot be undone.',
      components: [
        {kind: Button, content: 'Cancel', ontap: 'cancelUninstall'},
        {kind: Button, content: 'Uninstall', ontap: 'confirmUninstall'},
      ],
    },
    {
      kind: LunaService,
      name: 'appInfoCall',
      service: 'luna://org.webosbrew.hbchannel.service',
      method: 'getAppInfo',
      onResponse: 'onAppInfoResponse',
      onError: 'onAppInfoError',
    },
    {
      kind: LunaService,
      name: 'installCall',
      service: 'luna://org.webosbrew.hbchannel.service',
      method: 'install',
      onResponse: 'onInstallResponse',
      onError: 'onInstallError',
      subscribe: true,
    },
    {
      kind: LunaService,
      name: 'uninstallCall',
      service: 'luna://org.webosbrew.hbchannel.service',
      method: 'uninstall',
      onResponse: 'onUninstallResponse',
      onError: 'onUninstallError',
    },
    {
      kind: LunaService,
      name: 'launchCall',
      service: 'luna://com.webos.applicationManager',
      method: 'launch',
      onResponse: 'onLaunchResponse',
      onError: 'onLaunchError',
    },
  ],
  bindings: [
    // This is model passed when launching the view
    {from: 'model.iconUri', to: '$.headerImage.src'},
    {from: 'model.title', to: 'title'},
    {from: 'model.id', to: 'titleBelow', transform: 'subtitleID'},

    // This is data loaded from the web service
    {from: 'packageInfo.title', to: 'title'},
    {from: 'packageInfo.id', to: 'titleBelow', transform: 'subtitleID'},
    {from: 'descriptionModel.content', to: '$.appDescription.content', transform: function (this: any, description: any): any {
      var sanitized = DOMPurify.sanitize(description, {FORBID_TAGS: ['style', 'form', 'input', 'button']});
      return '<div class="rich-description">' + sanitized + '</div>';
    }},

    {from: 'packageInfo.version', to: '$.version.text', transform: 'version'},
    {from: 'appInfo', to: '$.version.text', transform: 'version'},

    {from: 'packageInfo.sourceUrl', to: '$.projectPage.text'},
    {
      from: 'packageInfo.sourceUrl', to: '$.projectPage.disabled', transform: function (v: any) {
        return !v || !String(v).trim().length
      }
    },
    {
      from: 'packageInfo.rootRequired', to: '$.rootRequired.text', transform: function (this: any, value: any): any {
        return value === true ? 'yes' : value === false ? 'no' : value === 'optional' ? 'optional' : 'unknown';
      }
    },

    {
      from: 'packageInfo.status', to: '$.spinner.showing', transform: function (this: any, value: any): any {
        return this.packageInfo.isBusy();
      }
    },
    {
      from: 'packageInfo.status', to: '$.errorPopup.showing', transform: function (this: any, value: any): any {
        return this.packageInfo.isError();
      }
    },

    {
      from: 'appInfo', to: '$.installButton.content', transform: function (this: any, value: any): any {
        if (!value) {
          return 'Install';
        } else {
          return 'Update';
        }
      },
    },

    {from: 'appInfo', to: '$.installButton.disabled', transform: 'installDisabled'},
    {from: 'packageInfo.status', to: '$.installButton.disabled', transform: 'installDisabled'},

    {
      from: 'appInfo', to: '$.launchButton.disabled', transform: function (this: any, value: any): any {
        return !value || this.model.get('id') == 'org.webosbrew.hbchannel';
      },
    },
    {
      from: 'appInfo', to: '$.uninstallButton.disabled', transform: function (this: any, value: any): any {
        return !value || this.model.get('id') == 'org.webosbrew.hbchannel';
      },
    },
  ],

  appInfo: undefined,

  transitionFinished: function (evt: any) {
    // We are launching a web request in post transition to fix a race condition
    // when showing the error popup, whoops.
    if (!evt.isOffscreen) {
      this.refresh();
    }
  },

  subtitleID: function (id: any) {
    return id + (!this.model.get('official') ? ' (from ' + this.repositoryURL + ')' : '');
  },

  version: function (v: any) {
    var pkgver = (this.packageInfo && this.packageInfo.isReady()) ? this.packageInfo.get('version') : 'unknown';
    var localver = (this.appInfo && this.appInfo.version) ? this.appInfo.version : undefined;
    return pkgver + ((localver && localver != pkgver) ? ' (installed: ' + localver + ')' : '');
  },

  installDisabled: function () {
    var disabled = this.appInfo === undefined || !this.packageInfo.isReady() || this.packageInfo.isError() || (this.appInfo !== null && this.appInfo.version === this.packageInfo.get('version'))
    console.info('installDisabled:', this.appInfo ? this.appInfo.version : undefined, this.packageInfo ? this.packageInfo.get('version') : undefined, disabled);
    return disabled;
  },

  refresh: function () {
    console.info('refresh');
    if (this.model.get('manifest')) {
      this.set('packageInfo', new Model(this.model.get('manifest')));
      this.packageInfo.set('status', States.READY);
    } else {
      this.set('packageInfo', new Model(undefined, {
        source: new AjaxSource(),
        url: resolveURL(this.model.get('manifestUrl'), this.repositoryURL),
      }));
      this.packageInfo.fetch({
        // Why is model.status non-observable by default!?
        success: function (t: any) {t.set('status', t.status);},
        error: function (t: any) {t.set('status', t.status);},
      });
    }

    if (this.model.get('fullDescriptionUrl')) {
      this.set('descriptionModel', new Model(undefined, {
        source: new AjaxSource(),
        options: {parse: true},
        url: resolveURL(this.model.get('fullDescriptionUrl'), this.repositoryURL),
        parse: function (data: any) {
          return {content: data || '<p>No description provided for this package</p>'};
        },
      }));
      this.descriptionModel.fetch({
        handleAs: 'text',
        success: function (t: any) {t.set('status', t.status);},
        error: function (t: any) {t.set('status', t.status);},
      });
    } else {
      this.set('descriptionModel', new Model({content: this.model.get('shortDescription') || '<p>No description provided for this package</p>'}));
      this.descriptionModel.set('status', States.READY);
    }

    this.$.appInfoCall.send({id: this.model.get("id")});
    console.info('appinfo sent:', this.appInfoRequest);
  },
  openProjectPage: function () {
    if (this.packageInfo.get('sourceUrl')) {
      this.$.launchCall.send({id: 'com.webos.app.browser', params: {target: this.packageInfo.get('sourceUrl')}});
    }
  },
  installApp: function () {
    console.info('installApp...');
    this.installRequest = this.$.installCall.send({
      ipkUrl: resolveURL(this.packageInfo.get('ipkUrl'), this.model.get('manifestUrl') || this.repositoryURL),
      ipkHash: (this.packageInfo.get('ipkHash') || {}).sha256,
      id: this.model.get("id"),
      subscribe: true,
    });
    this.$.installButton.set('disabled', true);
  },
  launchApp: function () {
    this.$.launchCall.send({id: this.model.get("id")});
  },
  uninstallApp: function () {
    this.$.uninstallDialog.set('title', 'Uninstall ' + this.model.get('title'));
    this.$.uninstallDialog.show();
  },
  cancelUninstall: function () {
    this.$.uninstallDialog.hide();
  },
  confirmUninstall: function () {
    this.$.uninstallDialog.hide();
    this.$.uninstallButton.set('disabled', true);
    this.$.uninstallCall.send({id: this.model.get("id")});
  },

  onInstallResponse: function (sender: any, msg: any) {
    console.info('installResponse:', msg, msg.finished, msg.statusText);
    if (msg.progress !== undefined && msg.progress < 99) {
      this.$.installButton.animateProgressTo(msg.progress);
    } else if (msg.finished) {
      console.info('Finishing!');
      this.$.installButton.set('progress', 100);
      this.$.installButton.set('disabled', false);
      this.$.installCall.cancel(this.installRequest);
      this.appInfoRequest = this.$.appInfoCall.send({id: this.model.get("id")});
    }
  },

  showError: function (msg: any, operation: any) {
    console.info('install error:', msg);
    var errorText = msg.errorText || 'unknown error';
    var errorMessage = 'An error occurred during ' + operation + ': ' + errorText;
    if (errorText.indexOf('luna-send-pub') != -1 && errorText.indexOf('ECONNREFUSED') != -1) {
      errorMessage += '<br /><br />If you just updated Homebrew Channel app you may need to perform a reboot.';
    }
    this.$.errorPopup.setContent(DOMPurify.sanitize(errorMessage));
    this.$.errorPopup.show();
  },

  onInstallError: function (sender: any, msg: any) {
    this.showError(msg, 'installation');
    this.$.installButton.set('progress', 0);
    this.$.installButton.set('disabled', false);
    this.$.installCall.cancel(this.installRequest);
  },

  onUninstallResponse: function (sender: any, msg: any) {
    this.$.appInfoCall.send({id: this.model.get("id")});
  },

  onUninstallError: function (sender: any, msg: any) {
    this.showError(msg, 'removal');
    this.$.appInfoCall.send({id: this.model.get("id")});
  },

  onAppInfoResponse: function (sender: any, msg: any) {
    console.info('appInfo:', msg, sender);
    if (msg.appInfo) {
      this.set('appInfo', msg.appInfo);
    } else {
      this.set('appInfo', null);
    }
  },
  onAppInfoError: function (sender: any, msg: any) {
    console.warn('appInfo read failed:', msg, sender);
    this.set('appInfo', null);
  },

  onLaunchResponse: function (sender: any, msg: any) {
    console.info('launch response:', msg);
  },

  onLaunchError: function (sender: any, msg: any) {
    console.warn('launch error:', msg);
  },

  onKeyUp: function (sender: any, evt: any) {
    // Remote button "5"
    if (evt.keyCode == 53) {
      this.$.installButton.set('disabled', false);
      this.$.installButton.set('content', 'Reinstall');
    }
  }
});
