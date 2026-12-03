'use strict';
// Small DOM adapter for exercising the real UI event handlers without dependencies.
// This verifies rendering behavior, not browser layout or native accessibility.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  constructor(tag = 'div') {
    this.tagName = tag;
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.hidden = false;
    this.value = '';
    this.className = '';
    this._text = '';
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this._text = ''; this.children = children; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  async fire(name) { await this.listeners[name]?.({ target: this, preventDefault() {} }); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() {}
  reset() { for (const field of Object.values(this.elements)) field.value = ''; }
}

async function browser(assignments = [], options = {}) {
  const publicDir = path.join(__dirname, '../../public');
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const nodes = new Map();
  for (const match of html.matchAll(/<([\w-]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)) {
    const node = new Element(match[1]);
    for (const attribute of match[2].matchAll(/([\w-]+)="([^"]*)"/g)) {
      node.setAttribute(attribute[1], attribute[2]);
    }
    node.hidden = /\bhidden\b/.test(match[2]);
    nodes.set(match[3], node);
  }
  const get = id => {
    if (!nodes.has(id)) throw new Error('Missing HTML element: ' + id);
    return nodes.get(id);
  };
  get('assignment-form').elements = Object.fromEntries(
    ['title', 'course', 'dueDate', 'description', 'priority'].map(id => [id, get(id)])
  );
  let saved = JSON.stringify(assignments);
  let sequence = 0;
  const context = vm.createContext({
    document: { getElementById: get, createElement: tag => new Element(tag),
      createTextNode: text => { const node = new Element('#text'); node.textContent = text; return node; } },
    location: { protocol: 'file:', port: '' },
    localStorage: { getItem: () => saved, setItem: (key, value) => { saved = value; } },
    crypto: options.crypto || { randomUUID: () => 'created-' + (++sequence) },
    FormData: class { constructor(form) { this.form = form; }
      entries() { return Object.entries(this.form.elements).map(([key, field]) => [key, field.value]); } },
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : ['2026-12-28T12:00:00'])); }
    },
    setTimeout: () => 1, clearTimeout() {}
  });
  vm.runInContext(fs.readFileSync(path.join(publicDir, 'js/assignment-view.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(path.join(publicDir, 'js/script.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  return { get, saved: () => JSON.parse(saved),
    async submit(fields) {
      for (const [key, value] of Object.entries(fields)) get(key).value = value;
      await get('assignment-form').fire('submit');
    }
  };
}

function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }
function byLabel(node, label) {
  const found = descendants(node).find(child => child.attributes['aria-label'] === label);
  if (!found) throw new Error('Missing control: ' + label);
  return found;
}
module.exports = { browser, descendants, byLabel };
