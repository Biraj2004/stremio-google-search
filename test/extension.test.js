const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Mock a lightweight DOM environment for testing script.js
class MockClassList {
  constructor() {
    this.classes = new Set();
  }
  add(cls) { this.classes.add(cls); }
  remove(cls) { this.classes.delete(cls); }
  contains(cls) { return this.classes.has(cls); }
}

class MockElement {
  constructor(tagName = 'div') {
    this.tagName = tagName.toUpperCase();
    this.nodeName = this.tagName;
    this.attributes = new Map();
    this.children = [];
    this.parentElement = null;
    this.parentNode = null;
    this.style = {};
    this.classList = new MockClassList();
    this.eventListeners = {};
    this._textContent = '';
  }

  get id() { return this.attributes.get('id') || ''; }
  set id(val) { this.setAttribute('id', val); }

  get className() { return this.attributes.get('class') || ''; }
  set className(val) { this.setAttribute('class', val); }

  get href() { return this.attributes.get('href') || ''; }
  set href(val) { this.setAttribute('href', val); }

  get target() { return this.attributes.get('target') || ''; }
  set target(val) { this.setAttribute('target', val); }

  get rel() { return this.attributes.get('rel') || ''; }
  set rel(val) { this.setAttribute('rel', val); }

  get src() { return this.attributes.get('src') || ''; }
  set src(val) { this.setAttribute('src', val); }

  get textContent() {
    if (this._textContent) return this._textContent;
    return this.children.map(c => c.textContent).join('');
  }
  set textContent(val) {
    this._textContent = val;
    this.children = [];
  }

  get innerText() { return this.textContent; }
  set innerText(val) { this.textContent = val; }

  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextElementSibling() {
    if (!this.parentElement) return null;
    const idx = this.parentElement.children.indexOf(this);
    return idx >= 0 && idx + 1 < this.parentElement.children.length
      ? this.parentElement.children[idx + 1]
      : null;
  }
  get nextElementSibling() {
    if (!this.parentElement) return null;
    const idx = this.parentElement.children.indexOf(this);
    return idx >= 0 && idx + 1 < this.parentElement.children.length
      ? this.parentElement.children[idx + 1]
      : null;
  }

  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  removeAttribute(name) { this.attributes.delete(name); }

  appendChild(child) {
    child.parentElement = this;
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  insertBefore(newNode, referenceNode) {
    newNode.parentElement = this;
    newNode.parentNode = this;
    const index = this.children.indexOf(referenceNode);
    if (index === -1) {
      this.children.push(newNode);
    } else {
      this.children.splice(index, 0, newNode);
    }
    return newNode;
  }

  replaceChild(newChild, oldChild) {
    const index = this.children.indexOf(oldChild);
    if (index !== -1) {
      newChild.parentElement = this;
      newChild.parentNode = this;
      this.children[index] = newChild;
      oldChild.parentElement = null;
      oldChild.parentNode = null;
    }
    return oldChild;
  }

  replaceWith(newNode) {
    if (this.parentElement) {
      this.parentElement.replaceChild(newNode, this);
    }
  }

  remove() {
    if (this.parentElement) {
      const index = this.parentElement.children.indexOf(this);
      if (index !== -1) {
        this.parentElement.children.splice(index, 1);
      }
      this.parentElement = null;
      this.parentNode = null;
    }
  }

  addEventListener(event, handler) {
    if (!this.eventListeners[event]) this.eventListeners[event] = [];
    this.eventListeners[event].push(handler);
  }

  dispatchEvent(event) {
    const list = this.eventListeners[event.type] || [];
    for (const h of list) h(event);
  }

  cloneNode(deep = true) {
    const clone = new MockElement(this.tagName);
    for (const [k, v] of this.attributes.entries()) {
      clone.setAttribute(k, v);
    }
    clone.textContent = this._textContent;
    if (deep) {
      for (const child of this.children) {
        clone.appendChild(child.cloneNode(true));
      }
    }
    return clone;
  }

  querySelector(selector) {
    const all = this.querySelectorAll(selector);
    return all.length > 0 ? all[0] : null;
  }

  querySelectorAll(selector) {
    const results = [];
    const traverse = (node) => {
      for (const child of node.children) {
        if (matchesSelector(child, selector)) {
          results.push(child);
        }
        traverse(child);
      }
    };
    traverse(this);
    return results;
  }
}

function matchesSelector(el, selector) {
  if (selector === '*') {
    return true;
  }
  if (selector.includes(',')) {
    return selector.split(',').some(s => matchesSelector(el, s.trim()));
  }
  if (selector.startsWith('#')) {
    return el.id === selector.slice(1);
  }
  if (selector.startsWith('.')) {
    return el.className.split(/\s+/).includes(selector.slice(1));
  }
  // Attribute selector regex matching tag[attr operator value]
  const attrMatch = selector.match(/^([a-zA-Z0-9]+)?\[([a-zA-Z0-9_-]+)([*^$]?=)?['"]?([^'"\]]+)?['"]?\]/);
  if (attrMatch) {
    const [, tag, attrName, op, val] = attrMatch;
    if (tag && el.tagName !== tag.toUpperCase()) return false;
    const attrVal = el.getAttribute(attrName);
    if (attrVal === null) {
      if (attrName === 'href' && el.tagName === 'A') return false;
      return false;
    }
    if (!op) return true; // presence check e.g. [ping]
    if (op === '=') return attrVal === val;
    if (op === '*=') return attrVal.includes(val);
    if (op === '^=') return attrVal.startsWith(val);
    if (op === '$=') return attrVal.endsWith(val);
  }
  if (selector.toLowerCase() === el.tagName.toLowerCase()) {
    return true;
  }
  return false;
}

class MockDocument extends MockElement {
  constructor() {
    super('DOCUMENT');
    this.body = new MockElement('BODY');
    this.documentElement = new MockElement('HTML');
    this.documentElement.appendChild(this.body);
    this.children = [this.documentElement];
  }

  getElementById(id) {
    return this.querySelector(`#${id}`);
  }

  createElement(tag) {
    return new MockElement(tag);
  }

  evaluate(xpath, contextNode) {
    if (xpath.includes("span[text()='Quick links']")) {
      const spans = contextNode.querySelectorAll('span');
      for (const span of spans) {
        if (span.textContent === 'Quick links') {
          return { singleNodeValue: span };
        }
      }
    }
    return { singleNodeValue: null };
  }
}

// Set up globals before requiring script.js
global.XPathResult = { FIRST_ORDERED_NODE_TYPE: 9 };
global.document = new MockDocument();
global.window = {
  location: { hostname: 'www.google.com' },
  scrollY: 0,
  _listeners: {},
  addEventListener: (ev, fn) => {
    if (!global.window._listeners[ev]) global.window._listeners[ev] = [];
    global.window._listeners[ev].push(fn);
  },
  dispatchEvent: (ev) => {
    const list = global.window._listeners[ev.type] || [];
    for (const fn of list) fn(ev);
  },
  requestAnimationFrame: (cb) => setTimeout(cb, 0),
};
global.navigator = { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' };
global.chrome = { runtime: { getURL: (p) => `chrome-extension://mock-id/${p}` } };

const scriptModule = require('../shared/scripts/script.js');

describe('Manifest Validation', () => {
  test('chrome/manifest.json is valid Manifest V3 and files exist', () => {
    const content = fs.readFileSync(path.join(__dirname, '../chrome/manifest.json'), 'utf8');
    const manifest = JSON.parse(content);

    assert.equal(manifest.manifest_version, 3);
    assert.equal(manifest.name, 'Stremio Google Search');
    assert.ok(manifest.version);

    // Verify icons exist
    for (const size of Object.keys(manifest.icons)) {
      const iconPath = path.join(__dirname, '../chrome', manifest.icons[size]);
      assert.ok(fs.existsSync(iconPath), `Missing icon: ${iconPath}`);
    }

    // Verify content scripts exist
    for (const cs of manifest.content_scripts) {
      for (const js of cs.js) {
        assert.ok(fs.existsSync(path.join(__dirname, '../chrome', js)), `Missing js: ${js}`);
      }
      for (const css of cs.css) {
        assert.ok(fs.existsSync(path.join(__dirname, '../chrome', css)), `Missing css: ${css}`);
      }
    }

    // Verify HTTPS-only search engine match patterns (Google, DuckDuckGo, Brave Search)
    const matches = manifest.content_scripts[0].matches;
    assert.ok(matches.every(m => m.startsWith('https://')), 'All content script matches must be HTTPS-only');
    assert.ok(matches.includes('https://*.google.com/search*'));
    assert.ok(matches.includes('https://*.duckduckgo.com/*'));
    assert.ok(matches.includes('https://search.brave.com/*'));

    // Verify least-privilege: no popup, permissions, background, or web_accessible_resources
    assert.equal(manifest.action, undefined);
    assert.equal(manifest.permissions, undefined);
    assert.equal(manifest.host_permissions, undefined);
    assert.equal(manifest.optional_permissions, undefined);
    assert.equal(manifest.background, undefined);
    assert.equal(manifest.minimum_chrome_version, undefined);
    assert.equal(manifest.web_accessible_resources, undefined);
  });

  test('firefox/manifest.json is valid and files exist with Gecko permissions', () => {
    const content = fs.readFileSync(path.join(__dirname, '../firefox/manifest.json'), 'utf8');
    const manifest = JSON.parse(content);

    assert.equal(manifest.manifest_version, 2);
    assert.equal(manifest.name, 'Stremio Google Search');
    assert.ok(manifest.browser_specific_settings?.gecko?.id);
    assert.ok(manifest.browser_specific_settings?.gecko_android !== undefined);
    assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, {
      required: ['none'],
    });
    assert.equal(manifest.browser_action, undefined);
    assert.equal(manifest.permissions, undefined);
    assert.equal(manifest.optional_permissions, undefined);
    assert.equal(manifest.background, undefined);
    assert.equal(manifest.web_accessible_resources, undefined);

    const matches = manifest.content_scripts[0].matches;
    assert.ok(matches.every(m => m.startsWith('https://')), 'All content script matches must be HTTPS-only');
    assert.ok(matches.includes('https://*.google.com/search*'));
    assert.ok(matches.includes('https://*.duckduckgo.com/*'));
    assert.ok(matches.includes('https://search.brave.com/*'));

    for (const size of Object.keys(manifest.icons)) {
      const iconPath = path.join(__dirname, '../firefox', manifest.icons[size]);
      assert.ok(fs.existsSync(iconPath), `Missing icon: ${iconPath}`);
    }

    for (const cs of manifest.content_scripts) {
      for (const js of cs.js) {
        assert.ok(fs.existsSync(path.join(__dirname, '../firefox', js)), `Missing js: ${js}`);
      }
      for (const css of cs.css) {
        assert.ok(fs.existsSync(path.join(__dirname, '../firefox', css)), `Missing css: ${css}`);
      }
    }
  });
});

describe('File Sync Verification', () => {
  test('chrome and firefox scripts are identical to shared scripts', () => {
    const sharedScript = fs.readFileSync(path.join(__dirname, '../shared/scripts/script.js'), 'utf8');
    const chromeScript = fs.readFileSync(path.join(__dirname, '../chrome/scripts/script.js'), 'utf8');
    const firefoxScript = fs.readFileSync(path.join(__dirname, '../firefox/scripts/script.js'), 'utf8');

    assert.equal(sharedScript, chromeScript);
    assert.equal(sharedScript, firefoxScript);
  });

  test('chrome and firefox styles are identical to shared styles', () => {
    const sharedStyles = fs.readFileSync(path.join(__dirname, '../shared/styles/styles.css'), 'utf8');
    const chromeStyles = fs.readFileSync(path.join(__dirname, '../chrome/styles/styles.css'), 'utf8');
    const firefoxStyles = fs.readFileSync(path.join(__dirname, '../firefox/styles/styles.css'), 'utf8');

    assert.equal(sharedStyles, chromeStyles);
    assert.equal(sharedStyles, firefoxStyles);
  });
});

describe('script.js DOM Functions', () => {
  beforeEach(() => {
    global.document = new MockDocument();
  });

  test('getImdbCodeFromDom extracts IMDb code correctly from various URLs', () => {
    const doc1 = new MockDocument();
    const link1 = doc1.createElement('a');
    link1.href = 'https://www.imdb.com/title/tt0816692/';
    doc1.body.appendChild(link1);
    assert.equal(scriptModule.getImdbCodeFromDom(doc1), 'tt0816692');

    const doc2 = new MockDocument();
    const link2 = doc2.createElement('a');
    link2.href = 'https://imdb.com/title/tt1375666/reference';
    doc2.body.appendChild(link2);
    assert.equal(scriptModule.getImdbCodeFromDom(doc2), 'tt1375666');

    const doc3 = new MockDocument();
    const link3 = doc3.createElement('a');
    link3.href = 'https://m.imdb.com/title/tt0903747/';
    doc3.body.appendChild(link3);
    assert.equal(scriptModule.getImdbCodeFromDom(doc3), 'tt0903747');

    const docEmpty = new MockDocument();
    assert.equal(scriptModule.getImdbCodeFromDom(docEmpty), null);

    // Brave Search organic <cite> fallback
    const docBrave = new MockDocument();
    const cite = docBrave.createElement('cite');
    cite.textContent = 'https://imdb.com › title › tt0903747';
    docBrave.body.appendChild(cite);
    assert.equal(scriptModule.getImdbCodeFromDom(docBrave), 'tt0903747');
  });

  test('getStremioWebUrl builds Stremio Web detail URLs cleanly', () => {
    assert.equal(
      scriptModule.getStremioWebUrl('movie', 'tt0816692'),
      'https://web.stremio.com/#/detail/movie/tt0816692',
    );
    assert.equal(
      scriptModule.getStremioWebUrl('series', 'tt0903747'),
      'https://web.stremio.com/#/detail/series/tt0903747',
    );
  });

  test('addFabStremio creates floating button opening Stremio Web in a new tab and avoids duplicates', () => {
    scriptModule.addFabStremio('movie', 'tt0816692');
    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab, 'Floating button should exist');
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
    assert.equal(fab.target, '_blank');
    assert.equal(fab.rel, 'noopener noreferrer');
    assert.equal(fab.getAttribute('aria-label'), 'Watch on Stremio');

    // Call again with updated title - shouldn't duplicate and should update href
    scriptModule.addFabStremio('series', 'tt0903747');
    const buttons = global.document.querySelectorAll('#floating-btn');
    assert.equal(buttons.length, 1);
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/series/tt0903747');
  });

  test('addLongPressListener hides floating button on long press without crashing', async () => {
    const fab = global.document.createElement('a');
    fab.id = 'floating-btn';
    global.document.body.appendChild(fab);
    scriptModule.addLongPressListener(fab);

    // Trigger mousedown to start pressTimer
    fab.dispatchEvent({ type: 'mousedown', button: 0 });

    // Wait for timer (>1000ms)
    await new Promise((resolve) => setTimeout(resolve, 1100));

    assert.equal(fab.style.display, 'none');
  });

  test('addFabStremio applies 0.75s appear delay only to #floating-btn', async () => {
    assert.equal(scriptModule.FAB_APPEAR_DELAY_MS, 750);
    scriptModule.addFabStremio('movie', 'tt0816692');
    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab.classList.contains('fab-entering'), 'FAB should start with fab-entering class');

    await new Promise((resolve) => setTimeout(resolve, 800));
    assert.equal(fab.classList.contains('fab-entering'), false, 'fab-entering should be removed after 0.75s');
  });

  test('scroll handler hides FAB past 250px on scroll down and reappears immediately on scroll up', async () => {
    assert.equal(scriptModule.HIDE_AFTER_PX, 250);
    scriptModule.addFabStremio('movie', 'tt0816692');
    const fab = global.document.getElementById('floating-btn');

    // Scroll down within threshold (<= 250px) -> stays visible
    global.window.scrollY = 200;
    global.window.dispatchEvent({ type: 'scroll' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(fab.classList.contains('fab-hidden'), false);

    // Scroll down past threshold (> 250px) -> blink-hides
    global.window.scrollY = 400;
    global.window.dispatchEvent({ type: 'scroll' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(fab.classList.contains('fab-hidden'), true);

    // Scroll up at any point (400 -> 380, still > 250px) -> instant reappear
    global.window.scrollY = 380;
    global.window.dispatchEvent({ type: 'scroll' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(fab.classList.contains('fab-hidden'), false);
  });

  test('addStremioButtonToGoogle replaces default watch provider with Stremio', () => {
    // Add IMDb link
    const imdbLink = global.document.createElement('a');
    imdbLink.href = 'https://www.imdb.com/title/tt0816692/';
    global.document.body.appendChild(imdbLink);

    // Add movie watch options container
    const watchOption = global.document.createElement('div');
    watchOption.setAttribute('data-attrid', 'kc:/film/film:media_actions_wholepage');
    const level1 = global.document.createElement('div');
    const level2 = global.document.createElement('div');
    const existingProvider = global.document.createElement('div');
    existingProvider.textContent = 'Netflix Watch now Subscribed';

    const alreadyWatched = global.document.createElement('div');
    alreadyWatched.textContent = 'Already watched';

    const wantToWatch = global.document.createElement('div');
    wantToWatch.textContent = 'Want to watch';

    level2.appendChild(existingProvider);
    level2.appendChild(alreadyWatched);
    level2.appendChild(wantToWatch);
    level1.appendChild(level2);
    watchOption.appendChild(level1);
    global.document.body.appendChild(watchOption);

    scriptModule.addStremioButtonToGoogle();

    const cta = watchOption.querySelector('.stremio-cta__href');
    assert.ok(cta, 'Stremio CTA should be added');
    assert.equal(cta.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
    assert.equal(cta.target, '_blank');
    assert.equal(cta.rel, 'noopener noreferrer');
    assert.equal(level2.children.length, 3, 'Should have Stremio, Already watched, Want to watch');
    assert.ok(level2.children[0].querySelector('.stremio-cta__href'), 'First button must be Stremio');
    assert.equal(level2.children[1].textContent, 'Already watched');
    assert.equal(level2.children[2].textContent, 'Want to watch');

    // Repeated call should not duplicate
    scriptModule.addStremioButtonToGoogle();
    const ctas = watchOption.querySelectorAll('.stremio-cta__href');
    assert.equal(ctas.length, 1);
  });

  test('addStremioButtonToGoogle falls back to FAB when no watch options row exists', () => {
    const imdbLink = global.document.createElement('a');
    imdbLink.href = 'https://www.imdb.com/title/tt0903747/';
    global.document.body.appendChild(imdbLink);

    scriptModule.addStremioButtonToGoogle();

    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab, 'Should fall back to floating button');
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/movie/tt0903747');
    assert.equal(fab.target, '_blank');
    assert.equal(fab.rel, 'noopener noreferrer');
  });

  test('addMobileStremioGoogle updates mobile links to open Stremio Web in a new tab and strips ping', () => {
    const watchNowMain = global.document.createElement('div');
    watchNowMain.setAttribute('role', 'list');
    watchNowMain.setAttribute('data-ved', 'test');
    watchNowMain.setAttribute('lang', 'en');

    const mainTag = global.document.createElement('a');
    mainTag.setAttribute('ping', '/url?sa=t');
    mainTag.href = 'https://netflix.com/';
    mainTag.appendChild(global.document.createElement('img'));
    watchNowMain.appendChild(mainTag);

    const secTagContainer = global.document.createElement('div');
    const firstTagDiv = global.document.createElement('div');
    const firstTag = global.document.createElement('a');
    firstTag.setAttribute('ping', '/url?sa=t');
    firstTag.href = 'https://netflix.com/';
    firstTag.appendChild(global.document.createElement('img'));
    const textInner = global.document.createElement('div');
    textInner.appendChild(global.document.createElement('div'));
    textInner.appendChild(global.document.createElement('div'));
    firstTag.appendChild(textInner);
    firstTagDiv.appendChild(firstTag);
    secTagContainer.appendChild(firstTagDiv);
    watchNowMain.appendChild(secTagContainer);
    global.document.body.appendChild(watchNowMain);

    scriptModule.addMobileStremioGoogle('tt0816692', 'movie');

    assert.equal(mainTag.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
    assert.equal(mainTag.target, '_blank');
    assert.equal(mainTag.rel, 'noopener noreferrer');
    assert.equal(mainTag.getAttribute('ping'), null);

    assert.equal(firstTag.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
    assert.equal(firstTag.target, '_blank');
    assert.equal(firstTag.rel, 'noopener noreferrer');
    assert.equal(firstTag.getAttribute('ping'), null);
  });

  test('addStremioButtonToDuckDuckGo injects Stremio Web new-tab link into about Quick links card', () => {
    const titleSection = global.document.createElement('div');
    titleSection.setAttribute('data-react-module-id', 'titles');
    const tvMeta = global.document.createElement('span');
    tvMeta.textContent = 'TV Series';
    titleSection.appendChild(tvMeta);

    const aboutSection = global.document.createElement('div');
    aboutSection.setAttribute('data-react-module-id', 'about');
    const aboutCard = global.document.createElement('div');
    aboutCard.setAttribute('data-testid', 'about');
    const section = global.document.createElement('section');

    const quickLinksContainer = global.document.createElement('div');
    const pHeader = global.document.createElement('p');
    const quickLinksSpan = global.document.createElement('span');
    quickLinksSpan.textContent = 'Quick links';
    pHeader.appendChild(quickLinksSpan);

    const quickLinksDiv = global.document.createElement('div');
    const imdbLink = global.document.createElement('a');
    imdbLink.href = 'https://www.imdb.com/title/tt0903747';
    imdbLink.setAttribute('ping', '/ping');
    const img = global.document.createElement('img');
    const span = global.document.createElement('span');
    span.textContent = 'IMDb';
    imdbLink.appendChild(img);
    imdbLink.appendChild(span);
    quickLinksDiv.appendChild(imdbLink);

    quickLinksContainer.appendChild(pHeader);
    quickLinksContainer.appendChild(quickLinksDiv);
    section.appendChild(quickLinksContainer);
    aboutCard.appendChild(section);
    aboutSection.appendChild(aboutCard);
    global.document.body.appendChild(titleSection);
    global.document.body.appendChild(aboutSection);

    scriptModule.addStremioButtonToDuckDuckGo();

    const stremioLink = quickLinksDiv.querySelector('.stremio-ddg-link');
    assert.ok(stremioLink, 'Stremio link should be inserted into about quick links');
    assert.equal(stremioLink.href, 'https://web.stremio.com/#/detail/series/tt0903747');
    assert.equal(stremioLink.target, '_blank');
    assert.equal(stremioLink.rel, 'noopener noreferrer');
    assert.equal(stremioLink.getAttribute('ping'), null);
    assert.equal(stremioLink.querySelector('span').textContent, 'Stremio');

    // Repeated call should not duplicate
    scriptModule.addStremioButtonToDuckDuckGo();
    assert.equal(quickLinksDiv.querySelectorAll('.stremio-ddg-link').length, 1);
  });

  test('addStremioButtonToDuckDuckGo supports redesigned about-redesign Quick links and FAB fallback', () => {
    const aboutRedesign = global.document.createElement('div');
    aboutRedesign.setAttribute('data-testid', 'about-redesign');

    const subtitle = global.document.createElement('div');
    subtitle.textContent = '2014 film by Christopher Nolan';
    aboutRedesign.appendChild(subtitle);

    const quickHeading = global.document.createElement('h3');
    quickHeading.textContent = 'Quick links';
    const region = global.document.createElement('div');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Quick links');

    const imdbLink = global.document.createElement('a');
    imdbLink.href = 'https://www.imdb.com/title/tt0816692';
    imdbLink.appendChild(global.document.createElement('img'));
    const span = global.document.createElement('span');
    span.textContent = 'IMDb';
    imdbLink.appendChild(span);
    region.appendChild(imdbLink);

    aboutRedesign.appendChild(quickHeading);
    aboutRedesign.appendChild(region);
    global.document.body.appendChild(aboutRedesign);

    scriptModule.addStremioButtonToDuckDuckGo();

    const stremioLink = region.querySelector('.stremio-ddg-link');
    assert.ok(stremioLink, 'Stremio link should be inserted into redesigned quick links');
    assert.equal(stremioLink.href, 'https://web.stremio.com/#/detail/movie/tt0816692');

    // Organic-only DuckDuckGo fallback (no about/titles module)
    global.document = new MockDocument();
    const organicLink = global.document.createElement('a');
    organicLink.href = 'https://www.imdb.com/title/tt0816692/';
    global.document.body.appendChild(organicLink);

    scriptModule.addStremioButtonToDuckDuckGo();
    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab, 'Should fall back to FAB when DuckDuckGo quick links module is absent');
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
  });

  test('addStremioButtonToGoogle prioritizes #rhs Knowledge Panel IMDb over organic results', () => {
    const organicImdb = global.document.createElement('a');
    organicImdb.href = 'https://www.imdb.com/title/tt6105098/'; // 2019 remake in organic results
    global.document.body.appendChild(organicImdb);

    const rhs = global.document.createElement('div');
    rhs.id = 'rhs';
    const rhsImdb = global.document.createElement('a');
    rhsImdb.href = 'https://www.imdb.com/title/tt0110357/'; // 1994 original in Knowledge Panel
    rhs.appendChild(rhsImdb);
    global.document.body.appendChild(rhs);

    scriptModule.addStremioButtonToGoogle();
    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab);
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/movie/tt0110357');
  });

  test('positionFabWithoutOverlap lifts FAB above existing bottom-right fixed widgets', () => {
    const prevInnerWidth = global.window.innerWidth;
    const prevInnerHeight = global.window.innerHeight;
    const prevGetComputedStyle = global.window.getComputedStyle;
    try {
      global.window.innerWidth = 1400;
      global.window.innerHeight = 900;

      const watchPill = global.document.createElement('div');
      watchPill.id = 'other-watch-pill';
      watchPill.getBoundingClientRect = () => ({
        left: 1180,
        right: 1384,
        top: 840,
        bottom: 884,
        width: 204,
        height: 44,
      });
      global.document.body.appendChild(watchPill);

      global.window.getComputedStyle = (el) => ({
        position: el.id === 'other-watch-pill' ? 'fixed' : 'static',
        display: 'block',
        visibility: 'visible',
      });

      scriptModule.addFabStremio('movie', 'tt0110357');
      const fab = global.document.getElementById('floating-btn');
      assert.ok(fab);
      // vh (900) - rect.top (840) + 12 = 72px
      assert.equal(fab.style.bottom, '72px');

      // Also verify closed Shadow DOM custom element fallback via elementsFromPoint
      watchPill.remove();
      const shadowHost = global.document.createElement('nuvio-watch-pill');
      global.document.documentElement.appendChild(shadowHost);
      global.document.elementsFromPoint = () => [shadowHost, global.document.body, global.document.documentElement];
      scriptModule.positionFabWithoutOverlap(fab);
      assert.equal(fab.style.bottom, '88px');
    } finally {
      delete global.document.elementsFromPoint;
      global.window.innerWidth = prevInnerWidth;
      global.window.innerHeight = prevInnerHeight;
      global.window.getComputedStyle = prevGetComputedStyle;
    }
  });

  test('addStremioButtonToDuckDuckGo injects horizontally into grid when links are wrapped in item divs', () => {
    const aboutCard = global.document.createElement('div');
    aboutCard.setAttribute('data-testid', 'about');

    const header = global.document.createElement('h3');
    header.textContent = 'Quick links';
    const grid = global.document.createElement('div');

    const wikiWrap = global.document.createElement('div');
    const wikiA = global.document.createElement('a');
    wikiA.href = 'https://en.wikipedia.org/wiki/King_(2026_film)';
    wikiA.appendChild(global.document.createElement('img'));
    const wikiSpan = global.document.createElement('span');
    wikiSpan.textContent = 'Wikipedia';
    wikiA.appendChild(wikiSpan);
    wikiWrap.appendChild(wikiA);

    const imdbWrap = global.document.createElement('div');
    const imdbA = global.document.createElement('a');
    imdbA.href = 'https://www.imdb.com/title/tt28228084';
    imdbA.appendChild(global.document.createElement('img'));
    const imdbSpan = global.document.createElement('span');
    imdbSpan.textContent = 'IMDb';
    imdbA.appendChild(imdbSpan);
    imdbWrap.appendChild(imdbA);

    grid.appendChild(wikiWrap);
    grid.appendChild(imdbWrap);
    aboutCard.appendChild(header);
    aboutCard.appendChild(grid);
    global.document.body.appendChild(aboutCard);

    scriptModule.addStremioButtonToDuckDuckGo();

    assert.equal(grid.children.length, 3, 'Should add Stremio as a horizontal grid sibling, not inside item wrapper');
    assert.equal(imdbWrap.children.length, 1, 'IMDb item wrapper must remain untouched');
    const stremioLink = grid.children[0].querySelector('.stremio-ddg-link');
    assert.ok(stremioLink);
    assert.equal(stremioLink.href, 'https://web.stremio.com/#/detail/movie/tt28228084');
    assert.equal(stremioLink.querySelector('span').textContent, 'Stremio');
  });

  test('addStremioButtonToBrave uses side floating button without modifying #infobox', () => {
    const infobox = global.document.createElement('section');
    infobox.id = 'infobox';

    const actions = global.document.createElement('div');
    actions.className = 'infobox-actions';
    const castBtn = global.document.createElement('button');
    castBtn.textContent = 'Cast';
    const episodesBtn = global.document.createElement('button');
    episodesBtn.textContent = 'Episodes';
    actions.appendChild(castBtn);
    actions.appendChild(episodesBtn);
    infobox.appendChild(actions);

    const ratings = global.document.createElement('div');
    ratings.className = 'infobox-ratings';
    const imdbLink = global.document.createElement('a');
    imdbLink.href = 'https://www.imdb.com/title/tt0903747/';
    ratings.appendChild(imdbLink);
    infobox.appendChild(ratings);

    global.document.body.appendChild(infobox);

    scriptModule.addStremioButtonToBrave();

    assert.equal(infobox.querySelector('.stremio-brave-btn'), null, 'Must not inject inside #infobox');
    assert.equal(actions.children.length, 2, 'Infobox actions must remain untouched');
    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab, 'Side floating button should be used on Brave Search');
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/series/tt0903747');
    assert.equal(fab.target, '_blank');
    assert.equal(fab.rel, 'noopener noreferrer');

    // Repeated call should update without duplicating
    scriptModule.addStremioButtonToBrave();
    assert.equal(global.document.querySelectorAll('#floating-btn').length, 1);
  });

  test('addStremioButtonToBrave falls back to organic <cite> IMDb code when infobox is absent', () => {
    const cite = global.document.createElement('cite');
    cite.textContent = 'https://imdb.com › title › tt0816692';
    global.document.body.appendChild(cite);

    scriptModule.addStremioButtonToBrave();

    const fab = global.document.getElementById('floating-btn');
    assert.ok(fab, 'Should show floating button on Brave organic results');
    assert.equal(fab.href, 'https://web.stremio.com/#/detail/movie/tt0816692');
    assert.equal(fab.target, '_blank');
    assert.equal(fab.rel, 'noopener noreferrer');
  });

  test('init dispatches correctly for Google, DuckDuckGo, and Brave Search hostnames', () => {
    const prevMutationObserver = global.MutationObserver;
    global.MutationObserver = undefined;
    try {
      // Brave Search
      global.window.location.hostname = 'search.brave.com';
      const cite = global.document.createElement('cite');
      cite.textContent = 'https://imdb.com › title › tt0816692';
      global.document.body.appendChild(cite);
      scriptModule.init();
      assert.equal(global.document.getElementById('floating-btn')?.href, 'https://web.stremio.com/#/detail/movie/tt0816692');

      // DuckDuckGo
      global.document = new MockDocument();
      global.window.location.hostname = 'duckduckgo.com';
      const ddgLink = global.document.createElement('a');
      ddgLink.href = 'https://www.imdb.com/title/tt0903747/';
      global.document.body.appendChild(ddgLink);
      scriptModule.init();
      assert.equal(global.document.getElementById('floating-btn')?.href, 'https://web.stremio.com/#/detail/movie/tt0903747');
    } finally {
      global.MutationObserver = prevMutationObserver;
      global.window.location.hostname = 'www.google.com';
    }
  });
});

describe('Security & Privacy Audit', () => {
  beforeEach(() => {
    global.document = new MockDocument();
  });

  test('script.js contains no unsafe HTML, eval, network, or storage calls', () => {
    const src = fs.readFileSync(path.join(__dirname, '../shared/scripts/script.js'), 'utf8');
    const forbiddenPatterns = [
      /\binnerHTML\b/,
      /\bouterHTML\b/,
      /\binsertAdjacentHTML\b/,
      /\bdocument\.write\b/,
      /\beval\s*\(/,
      /\bnew\s+Function\b/,
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bsendBeacon\b/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /stremio:\/\/\//,
    ];
    for (const pattern of forbiddenPatterns) {
      assert.equal(pattern.test(src), false, `Forbidden pattern found in script.js: ${pattern}`);
    }
  });

  test('getImdbCodeFromDom rejects spoofed non-IMDb hosts in links and <cite>', () => {
    const doc = new MockDocument();
    const spoofedLink = doc.createElement('a');
    spoofedLink.href = 'https://evil.example/?next=https://www.imdb.com/title/tt0816692/';
    doc.body.appendChild(spoofedLink);

    const spoofedCite = doc.createElement('cite');
    spoofedCite.textContent = 'https://evil.example/imdb.com/title/tt0903747';
    doc.body.appendChild(spoofedCite);

    assert.equal(scriptModule.getImdbCodeFromDom(doc), null);
  });

  test('getStremioWebUrl rejects invalid IMDb IDs and normalizes contentType', () => {
    assert.equal(scriptModule.getStremioWebUrl('movie', 'javascript:alert(1)'), null);
    assert.equal(scriptModule.getStremioWebUrl('movie', 'tt0816692/../../evil'), null);
    assert.equal(scriptModule.getStremioWebUrl('movie', ''), null);
    assert.equal(
      scriptModule.getStremioWebUrl('malicious', 'tt0816692'),
      'https://web.stremio.com/#/detail/movie/tt0816692',
    );
  });

  test('init ignores spoofed hostnames', () => {
    const originalLocation = global.window.location;
    try {
      for (const badHost of ['search.brave.com.evil.example', 'duckduckgo.com.attacker.test', 'evil-google.com']) {
        global.document = new MockDocument();
        global.window.location = { hostname: badHost };
        const link = global.document.createElement('a');
        link.href = 'https://www.imdb.com/title/tt0816692/';
        global.document.body.appendChild(link);
        scriptModule.init();
        assert.equal(global.document.getElementById('floating-btn'), null, `Should not inject on ${badHost}`);
      }
    } finally {
      global.window.location = originalLocation;
    }
  });

  test('DuckDuckGo cloned quick link strips id, onclick, jsaction, data-handled-by-react, and ping', () => {
    const aboutCard = global.document.createElement('div');
    aboutCard.setAttribute('data-testid', 'about-redesign');
    const region = global.document.createElement('div');
    region.setAttribute('aria-label', 'Quick links');
    const imdbLink = global.document.createElement('a');
    imdbLink.id = 'ddg-imdb-id';
    imdbLink.href = 'https://www.imdb.com/title/tt0816692';
    imdbLink.setAttribute('ping', '/ping');
    imdbLink.setAttribute('onclick', 'track()');
    imdbLink.setAttribute('jsaction', 'click:track');
    imdbLink.setAttribute('data-handled-by-react', 'true');
    imdbLink.appendChild(global.document.createElement('img'));
    const span = global.document.createElement('span');
    span.textContent = 'IMDb';
    imdbLink.appendChild(span);
    region.appendChild(imdbLink);
    aboutCard.appendChild(region);
    global.document.body.appendChild(aboutCard);

    scriptModule.addStremioButtonToDuckDuckGo();

    const stremioLink = region.querySelector('.stremio-ddg-link');
    assert.ok(stremioLink);
    assert.equal(stremioLink.id, '');
    assert.equal(stremioLink.getAttribute('ping'), null);
    assert.equal(stremioLink.getAttribute('onclick'), null);
    assert.equal(stremioLink.getAttribute('jsaction'), null);
    assert.equal(stremioLink.getAttribute('data-handled-by-react'), null);
  });
});

describe('Extensions Zip Archives Structure', () => {
  const { execFileSync } = require('child_process');
  const extensionsDir = path.join(__dirname, '../extensions');

  const checkArchive = (zipName, expectedFolder) => {
    const zipPath = path.join(extensionsDir, zipName);
    assert.ok(fs.existsSync(zipPath), `${zipName} must exist in extensions/`);

    const output = execFileSync('tar', ['-tf', zipPath]).toString();
    const files = output.split(/\r?\n/).map(f => f.trim()).filter(Boolean);

    // Root folder must be expectedFolder/
    assert.ok(files.some(f => f === `${expectedFolder}/`), `Missing root folder ${expectedFolder}/ in ${zipName}`);
    assert.ok(files.some(f => f === `${expectedFolder}/manifest.json`), `Missing ${expectedFolder}/manifest.json in ${zipName}`);
    assert.ok(files.some(f => f === `${expectedFolder}/scripts/script.js`), `Missing script.js in ${zipName}`);
    assert.ok(files.some(f => f === `${expectedFolder}/styles/styles.css`), `Missing styles.css in ${zipName}`);
  };

  test('extensions folder contains only the 2 variation release zips', () => {
    const zips = fs.readdirSync(extensionsDir).filter(f => f.endsWith('.zip'));
    assert.deepEqual(zips.sort(), [
      'stremio-google-search-chrome-v2.0.0.zip',
      'stremio-google-search-firefox-v2.0.0.zip',
    ].sort());
  });

  test('stremio-google-search-chrome-v2.0.0.zip contains matching root folder', () => {
    checkArchive('stremio-google-search-chrome-v2.0.0.zip', 'stremio-google-search-chrome-v2.0.0');
  });

  test('stremio-google-search-firefox-v2.0.0.zip contains matching root folder', () => {
    checkArchive('stremio-google-search-firefox-v2.0.0.zip', 'stremio-google-search-firefox-v2.0.0');
  });
});

