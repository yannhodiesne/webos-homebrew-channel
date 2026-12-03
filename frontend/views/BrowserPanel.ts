import kind = require('enyo/kind');
import Model = require('enyo/Model');
import DetailsPanel = require('./DetailsPanel');
import Overlay = require('moonstone/Overlay');
import Item = require('moonstone/Item');
import IconButton = require('moonstone/IconButton');
import Scroller = require('moonstone/Scroller');
import MoonImage = require('moonstone/Image');
import EnyoImage = require('enyo/Image');
import Marquee = require('moonstone/Marquee');
import Panel = require('moonstone/Panel');
import Source = require('enyo/Source');
import Popup = require('moonstone/Popup');
import Spinner = require('moonstone/Spinner');
import DataGridList = require('moonstone/DataGridList');
import 'moonstone/GridListImageItem'; // FIXME: styles from that :/
import AjaxSource = require('enyo/AjaxSource');
import Ajax = require('enyo/Ajax');
import Collection = require('enyo/Collection');
import LunaService = require('enyo-webos/LunaService');
import ConfigUtils = require('../configutils');
import SettingsPanel = require('./SettingsPanel');

// TODO: Support pagniation https://repo.webosbrew.org/api/apps/{page}.json
// Page starts with 1

var RepoPackageModel = kind({
  kind: Model,
  name: "RepoPackageModel",
  primaryKey: "uid",
});

var NestedSource = kind({
  kind: Source,
  name: 'NestedSource',
  collection: null,
  fetch: function (model: any, opts: any) {
    console.info('NestedSource.fetch()', model, opts, this.collection);
    this.collection.fetch({
      success: function (col: any, _: any, result: any) {
        console.info('nested success:', result, col);
        if (result.length === 1 && result[0].attributes.repository === null) {
          col.errorCode = '600';
          opts.error([], '600');
        } else {
          opts.success(result);
        }
      },
      error: function (col: any, state: any, next: any, errorCode: any) {
        console.info('nested error:', arguments, this);
        col.errorCode = errorCode;
        opts.error([], errorCode);
      },
    });
  },
});

var AppListItem = kind({
  name: 'AppListItem',
  kind: Item,
  classes: 'moon-gridlist-imageitem horizontal-gridList-item horizontal-gridList-image-item', //  moon-imageitem',
  mixins: [Overlay.Support, Overlay.Selection],

  components: [
    {
      kind: MoonImage,
      name: 'img',
      // placeholder: EnyoImage.placeholder,
      style: 'width: 4.25rem; height: 4.25rem; float: left; padding-right: 1rem; padding-top: 0.25rem',
      sizing: 'contain',
    },
    {name: 'caption', classes: 'caption', kind: Marquee.Text},
    {name: 'subCaption', classes: 'sub-caption', kind: Marquee.Text},
  ],
  published: {
    caption: '',
    subCaption: '',
  },

  bindings: [
    {from: 'model.title', to: '$.caption.content'},
    {from: 'model.id', to: '$.subCaption.content'},
    {from: 'model.iconUri', to: '$.img.src'},
  ]
});

export = kind({
  name: 'BrowserPanel',
  kind: Panel,
  title: 'Homebrew Channel',
  titleBelow: 'webosbrew.org',
  headerType: 'medium',
  headerComponents: [
    {kind: IconButton, icon: 'rollbackward', ontap: 'refresh'},
    {kind: IconButton, icon: 'gear', ontap: 'openSettings'},
  ],
  components: [
    {kind: Spinner, name: 'spinner', content: 'Loading...', center: true, middle: true},
    {kind: Popup, name: 'errorPopup', content: 'An error occurred while downloading some repositories.', modal: false, autoDismiss: true, allowBackKey: true},
    {
      name: 'appList', selection: false, fit: true, spacing: 20, minWidth: 500, minHeight: 120, kind: DataGridList, scrollerOptions: {kind: Scroller, vertical: 'scroll', horizontal: 'hidden', spotlightPagingControls: true}, components: [
        {kind: AppListItem}
      ], ontap: 'itemSelected',
    },
    {kind: LunaService, name: 'updateStartupScript', service: 'luna://org.webosbrew.hbchannel.service', method: 'updateStartupScript'},
    {kind: LunaService, name: 'autostart', service: 'luna://org.webosbrew.hbchannel.service', method: 'autostart'},
  ],
  bindings: [
    {from: 'repository', to: '$.appList.collection'},
    {
      from: 'repository.status', to: '$.spinner.showing', transform: function (this: any, value: any): any {
        return this.repository.isBusy() && !this.repository.isError();
      }
    },
    {
      from: 'repository.status', to: '$.errorPopup.showing', transform: function (this: any, value: any): any {
        return this.repository.isError();
      }
    },
    {
      from: 'repository.status', to: '$.errorPopup.content', transform: function (this: any, value: any): any {
        var statusList = this.repository.source ? this.repository.source.filter(function (s: any) { return s.collection.errorCode !== undefined; }).map(function (s: any) { console.info(s.collection); return s.collection.url + ' (' + s.collection.errorCode + ')'; }).filter(Boolean).join(', ') : '';
        return 'An error occurred while downloading some repositories: ' + statusList;
      }
    },
  ],
  create: function () {
    this.inherited(arguments);
    this.refresh();

    this.$.updateStartupScript.send({});
    this.$.autostart.send({});
  },

  refresh: function () {
    console.info('refresh');

    this.loadRepositories(ConfigUtils.getRepositories());
  },

  loadRepositories: function (repos: any) {
    console.info('Loading from:', repos);
    if (repos.length === 0) {
      this.set('repository', new Collection([]));
    } else {
      var comparator = function (a: any, b: any) {
        var at = (a.get('title') || '').toLowerCase();
        var bt = (b.get('title') || '').toLowerCase();
        if (at !== bt) return at < bt ? -1 : 1;
        var ai = a.get('id') || '';
        var bi = b.get('id') || '';
        return ai < bi ? -1 : ai > bi ? 1 : 0;
      };
      this.set('repository', new Collection({
        model: RepoPackageModel,
        comparator: comparator,
        options: {sort: true},
        source: repos.map(function (url: any) {
          return new NestedSource({
            collection: new Collection({
              model: RepoPackageModel,
              url: url,
              source: new AjaxSource(),
              options: {parse: true},
              parse: function (data: any) {
                try {
                  if (data && data.packages) {
                    data.packages.forEach(function (element: any) {
                      element.uid = element.id + '|' + url;
                      element.repository = url;
                      element.official = url === ConfigUtils.repositoryBaseURL;
                    });
                    return data.packages;
                  }
                } catch (err) { console.warn('parsing failed', err, arguments, this); }

                // This is very dirty. We don't have a way of indicating an
                // invalid repository to NestedResource. Since uid is generated
                // by our code, let's just assume `null` uid is an indicator of
                // a failed parse...
                return [{repository: null}];
              },
            }),
          });
        }),
      }));
      this.repository.fetch();
    }
  },

  events: {
    onRequestPushPanel: ''
  },
  itemSelected: function (sender: any, ev: any) {
    if (ev.model) {
      this.doRequestPushPanel({panel: {kind: DetailsPanel, model: ev.model, repositoryURL: ev.model.get('repository')}});
    }
  },
  transitionFinished: function (evt: any) {
    if (evt.isOffscreen) return;
    setTimeout(() => {
      var list = this.$.appList;
      var focused = list.getFocusedChild();
      if (focused) list.$.scroller.scrollToControl(focused, false, false, true);
    }, 100);
  },
  openSettings: function (sender: any, ev: any) {
    this.doRequestPushPanel({
      panel: {
        kind: SettingsPanel,
      }
    });
  },
});
