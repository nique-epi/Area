// Minimal static renderer for .dc.html artboards: enough to take a screenshot of the first state.
class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState() {}
  forceUpdate() {}
}

function lookup(scope, path) {
  path = path.trim();
  if (path === 'true') return true;
  if (path === 'false') return false;
  return path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), scope);
}

function fill(text, scope) {
  return text.replace(/\{\{([^}]+)\}\}/g, (_, p) => {
    const v = lookup(scope, p);
    return v == null || typeof v === 'function' ? '' : String(v);
  });
}

function walk(node, scope) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      child.textContent = fill(child.textContent, scope);
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;
    const tag = child.tagName.toLowerCase();
    if (tag === 'sc-for') {
      const list = lookup(scope, child.getAttribute('list').replace(/[{}]/g, '')) || [];
      const as = child.getAttribute('as');
      const frag = document.createDocumentFragment();
      list.forEach((item, i) => {
        const holder = document.createElement('div');
        holder.innerHTML = child.innerHTML;
        walk(holder, { ...scope, [as]: item, $index: i });
        while (holder.firstChild) frag.appendChild(holder.firstChild);
      });
      child.replaceWith(frag);
      continue;
    }
    if (tag === 'sc-if') {
      const keep = lookup(scope, child.getAttribute('value').replace(/[{}]/g, ''));
      if (!keep) { child.remove(); continue; }
      walk(child, scope);
      child.replaceWith(...child.childNodes);
      continue;
    }
    for (const attr of [...child.attributes]) {
      if (/^on[A-Z]/.test(attr.name) || /^on[a-z]+$/.test(attr.name)) { child.removeAttribute(attr.name); continue; }
      if (attr.value.includes('{{')) {
        const whole = attr.value.match(/^\{\{([^}]+)\}\}$/);
        const v = whole ? lookup(scope, whole[1]) : fill(attr.value, scope);
        if (attr.name === 'checked') { if (v) child.setAttribute('checked', ''); else child.removeAttribute('checked'); }
        else child.setAttribute(attr.name, v == null ? '' : String(v));
      }
    }
    walk(child, scope);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const script = document.querySelector('script[data-dc-script]');
  const defs = JSON.parse(script.getAttribute('data-props') || '{}');
  const props = {};
  for (const [k, d] of Object.entries(defs)) if (!k.startsWith('$') && d && 'default' in d) props[k] = d.default;
  const Component = new Function('DCLogic', script.textContent + '\nreturn Component;')(DCLogic);
  const vals = new Component(props).renderVals();
  const root = document.querySelector('x-dc');
  walk(root, vals);
  for (const h of root.querySelectorAll('helmet')) { document.head.append(...h.childNodes); h.remove(); }
});
