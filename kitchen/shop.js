const catalogControls = document.querySelector('.catalog-controls');
const filters = document.querySelector('#filters');
const filtersToggle = document.querySelector('#filters-toggle');
const controls = [...filters.querySelectorAll('[data-filter]')];
const grid = document.querySelector('#products');
const initialGridNodes = [...grid.children];
const products = [...grid.querySelectorAll('.product')];
const groupTitles = [...grid.querySelectorAll('.group-title')];
const count = document.querySelector('#count');
const search = document.querySelector('input[type="search"]');
const empty = document.querySelector('#empty');
const collection = document.querySelector('#collection');
const shopTitle = document.querySelector('#shop-title');
const all = controls[0];
let selected = all;
let isSearchSorted = false;

const IRREGULAR_SINGULARS = {
  knives: 'knife',
  leaves: 'leaf',
  halves: 'half',
};

function stemToken(token) {
  if (IRREGULAR_SINGULARS[token]) return IRREGULAR_SINGULARS[token];
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function makeField(text) {
  const raw = (text || '').toLowerCase();
  const rawTokens = raw.match(/[a-z0-9]+/g) || [];
  const stemmedTokens = rawTokens.map(stemToken);
  return {
    rawTokens,
    stemmedTokens,
    compact: rawTokens.join(''),
    stemmedCompact: stemmedTokens.join(''),
  };
}

const productIndex = products.map((el, index) => ({
  el,
  index,
  categoryKey: (el.dataset.category || '').toLowerCase(),
  category: makeField(el.dataset.category),
  title: makeField(el.querySelector('h3')?.textContent),
  spec: makeField(el.querySelector('.spec')?.textContent),
  use: makeField(el.querySelector('.use')?.textContent),
}));

function matchField(field, token, { exactOnly = false } = {}) {
  const stem = stemToken(token);
  if (field.rawTokens.includes(token)) return 3;
  if (field.stemmedTokens.includes(stem)) return 2;
  if (!exactOnly && stem.length >= 4 && field.stemmedTokens.some(t => t.startsWith(stem))) return 1;
  if (!exactOnly && stem.length >= 5 && (field.compact.includes(token) || field.stemmedCompact.includes(stem))) return 1;
  return 0;
}

function parseQuery(raw) {
  return raw
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map(part => {
      const sub = part.match(/[a-z0-9]+/g) || [];
      return { sub, joined: sub.join('') };
    })
    .filter(group => group.sub.length > 0);
}

function scoreGroup(item, group) {
  // Either every hyphen-split sub-token matches, or the joined compound token (e.g. non-stick -> nonstick) matches.
  let splitTotal = 0;
  let allSplitMatched = true;
  for (const token of group.sub) {
    const titleScore = matchField(item.title, token);
    const categoryScore = matchField(item.category, token, { exactOnly: true });
    const specScore = matchField(item.spec, token);
    const useScore = matchField(item.use, token);
    const tokenScore =
      (titleScore === 3 ? 110 : titleScore === 2 ? 95 : titleScore === 1 ? 50 : 0) +
      (categoryScore === 3 ? 45 : categoryScore === 2 ? 40 : 0) +
      (specScore === 3 ? 30 : specScore === 2 ? 25 : specScore === 1 ? 15 : 0) +
      (useScore === 3 ? 12 : useScore === 2 ? 10 : useScore === 1 ? 5 : 0);
    if (tokenScore === 0) {
      allSplitMatched = false;
      break;
    }
    splitTotal += tokenScore;
  }
  if (allSplitMatched) return splitTotal;

  if (group.sub.length > 1) {
    const token = group.joined;
    const titleScore = matchField(item.title, token);
    const categoryScore = matchField(item.category, token);
    const specScore = matchField(item.spec, token);
    const useScore = matchField(item.use, token);
    return (
      (titleScore === 3 ? 110 : titleScore === 2 ? 95 : titleScore === 1 ? 55 : 0) +
      (categoryScore ? 40 : 0) +
      (specScore ? 25 : 0) +
      (useScore ? 10 : 0)
    );
  }
  return 0;
}

function scoreProduct(item, queryGroups) {
  let total = 0;
  for (const group of queryGroups) {
    const s = scoreGroup(item, group);
    if (s === 0) return 0;
    total += s;
  }
  return total;
}

function setFiltersExpanded(expanded) {
  catalogControls.classList.toggle('is-expanded', expanded);
  filtersToggle.setAttribute('aria-expanded', String(expanded));
  filtersToggle.setAttribute('aria-label', expanded ? 'Collapse categories' : 'Show all categories');
}

function syncFiltersOverflow() {
  const wasExpanded = catalogControls.classList.contains('is-expanded');
  if (wasExpanded) catalogControls.classList.remove('is-expanded');
  const hasOverflow = filters.scrollWidth > filters.clientWidth + 2;
  catalogControls.classList.toggle('has-overflow', hasOverflow);
  filtersToggle.hidden = !hasOverflow;
  if (wasExpanded && hasOverflow) {
    catalogControls.classList.add('is-expanded');
  } else if (wasExpanded && !hasOverflow) {
    setFiltersExpanded(false);
  }
}

function scrollSelectedTabIntoView() {
  if (catalogControls.classList.contains('is-expanded')) return;
  if (selected === all) {
    filters.scrollLeft = 0;
    return;
  }
  const left = selected.offsetLeft;
  const right = left + selected.offsetWidth + parseFloat(getComputedStyle(filters).paddingRight);
  if (left < filters.scrollLeft) filters.scrollLeft = left;
  else if (right > filters.scrollLeft + filters.clientWidth) filters.scrollLeft = right - filters.clientWidth;
}

function updateCatalog({ autoWiden = false } = {}) {
  const queryGroups = parseQuery(search.value);
  const scored = [];

  if (queryGroups.length > 0) {
    const allMatches = [];
    for (const item of productIndex) {
      const score = scoreProduct(item, queryGroups);
      if (score > 0) allMatches.push({ item, score });
    }
    if (autoWiden && selected !== all) {
      const selectedCat = selected.dataset.filter.toLowerCase();
      const inSelected = allMatches.some(entry => entry.item.categoryKey === selectedCat);
      if (!inSelected && allMatches.length > 0) selected = all;
    }
    const activeCat = selected === all ? null : selected.dataset.filter.toLowerCase();
    const matchedSet = new Set();
    for (const entry of allMatches) {
      if (!activeCat || entry.item.categoryKey === activeCat) {
        scored.push(entry);
        matchedSet.add(entry.item.el);
      }
    }
    productIndex.forEach(item => { item.el.hidden = !matchedSet.has(item.el); });
    scored.sort((a, b) => b.score - a.score || a.item.index - b.item.index);
    const fragment = document.createDocumentFragment();
    scored.forEach(entry => fragment.appendChild(entry.item.el));
    grid.appendChild(fragment);
    isSearchSorted = true;
  } else {
    if (isSearchSorted) {
      grid.append(...initialGridNodes);
      isSearchSorted = false;
    }
    const activeCat = selected === all ? null : selected.dataset.filter.toLowerCase();
    productIndex.forEach(item => {
      const visible = !activeCat || item.categoryKey === activeCat;
      item.el.hidden = !visible;
      if (visible) scored.push({ item, score: 0 });
    });
  }

  controls.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
  groupTitles.forEach(title => { title.hidden = selected !== all || queryGroups.length > 0; });
  count.textContent = scored.length + (scored.length === 1 ? ' item' : ' items');
  empty.hidden = scored.length !== 0;
  scrollSelectedTabIntoView();
}

function syncUrl() {
  const url = new URL(window.location.href);
  const query = search.value.trim();
  if (selected === all) url.searchParams.delete('category');
  else url.searchParams.set('category', selected.dataset.filter.toLowerCase().replaceAll(' ', '-'));
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  if (url.href !== window.location.href) history.replaceState(history.state, '', url);
}

function restoreCatalog() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category')?.trim().toLowerCase().replaceAll('-', ' ');
  selected = controls.find(button => button.dataset.filter.toLowerCase() === category) || all;
  search.value = params.get('q') || '';
  updateCatalog();
}

function applySelection(button, options = {}) {
  selected = button;
  if (catalogControls.classList.contains('is-expanded')) {
    setFiltersExpanded(false);
    syncFiltersOverflow();
  }
  updateCatalog(options);
  syncUrl();
  if (collection.getBoundingClientRect().top < 0) collection.scrollIntoView();
}

filters.hidden = false;
search.form.hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (button) applySelection(button);
});
filtersToggle.addEventListener('click', () => {
  setFiltersExpanded(!catalogControls.classList.contains('is-expanded'));
  syncFiltersOverflow();
});
search.addEventListener('input', () => applySelection(selected, { autoWiden: true }));
search.form.addEventListener('submit', event => {
  event.preventDefault();
  collection.scrollIntoView();
  shopTitle.focus({ preventScroll: true });
});
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  applySelection(all);
  all.focus({ preventScroll: true });
});
window.addEventListener('resize', () => {
  syncFiltersOverflow();
  scrollSelectedTabIntoView();
});
window.addEventListener('popstate', restoreCatalog);
syncFiltersOverflow();
restoreCatalog();
