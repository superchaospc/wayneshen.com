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
const all = controls[0];
let selected = all;
let isSearchSorted = false;

const productIndex = products.map((el, index) => {
  const category = (el.dataset.category || '').toLowerCase();
  const title = (el.querySelector('h3')?.textContent || '').toLowerCase();
  const spec = (el.querySelector('.spec')?.textContent || '').toLowerCase();
  const use = (el.querySelector('.use')?.textContent || '').toLowerCase();
  return {
    el,
    index,
    category,
    title,
    spec,
    use,
    full: `${category} ${title} ${spec} ${use}`,
  };
});

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scoreMatch(item, terms) {
  let score = 0;
  for (const term of terms) {
    const wordRe = new RegExp(`\\b${escapeRegExp(term)}\\b`);
    if (wordRe.test(item.title)) score += 100;
    else if (item.title.includes(term)) score += 45;

    if (wordRe.test(item.category)) score += 40;
    else if (item.category.includes(term)) score += 25;

    if (wordRe.test(item.spec)) score += 25;
    else if (item.spec.includes(term)) score += 15;

    if (wordRe.test(item.use)) score += 10;
    else if (item.use.includes(term)) score += 5;
  }
  return score;
}

function setFiltersExpanded(expanded) {
  catalogControls.classList.toggle('is-expanded', expanded);
  filtersToggle.setAttribute('aria-expanded', String(expanded));
  filtersToggle.setAttribute('aria-label', expanded ? 'Collapse categories' : 'Show all categories');
}

function syncFiltersOverflow() {
  if (catalogControls.classList.contains('is-expanded')) {
    filtersToggle.hidden = false;
    return;
  }
  const hasOverflow = filters.scrollWidth > filters.clientWidth + 2;
  catalogControls.classList.toggle('has-overflow', hasOverflow);
  filtersToggle.hidden = !hasOverflow;
}

function updateCatalog() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matched = [];
  controls.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));

  productIndex.forEach(item => {
    const visible = (selected === all || selected.dataset.filter.toLowerCase() === item.category)
      && terms.every(term => item.full.includes(term));
    item.el.hidden = !visible;
    if (visible) matched.push(item);
  });

  if (terms.length > 0) {
    matched.sort((a, b) => scoreMatch(b, terms) - scoreMatch(a, terms) || a.index - b.index);
    const fragment = document.createDocumentFragment();
    matched.forEach(item => fragment.appendChild(item.el));
    grid.appendChild(fragment);
    isSearchSorted = true;
  } else if (isSearchSorted) {
    grid.append(...initialGridNodes);
    isSearchSorted = false;
  }

  groupTitles.forEach(title => { title.hidden = selected !== all || terms.length > 0; });
  count.textContent = matched.length + (matched.length === 1 ? ' item' : ' items');
  empty.hidden = matched.length !== 0;

  // Keep the active tab clear of the fade without scrolling the page.
  if (!catalogControls.classList.contains('is-expanded')) {
    if (selected === all) {
      filters.scrollLeft = 0;
    } else {
      const left = selected.offsetLeft;
      const right = left + selected.offsetWidth + parseFloat(getComputedStyle(filters).paddingRight);
      if (left < filters.scrollLeft) filters.scrollLeft = left;
      else if (right > filters.scrollLeft + filters.clientWidth) filters.scrollLeft = right - filters.clientWidth;
    }
  }
}

function restoreCatalog() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category')?.trim().toLowerCase().replaceAll('-', ' ');
  selected = controls.find(button => button.dataset.filter.toLowerCase() === category) || all;
  search.value = params.get('q') || '';
  updateCatalog();
}

function applySelection(button) {
  selected = button;
  if (catalogControls.classList.contains('is-expanded')) {
    setFiltersExpanded(false);
    syncFiltersOverflow();
  }
  updateCatalog();

  const url = new URL(window.location.href);
  const query = search.value.trim();
  if (selected === all) url.searchParams.delete('category');
  else url.searchParams.set('category', selected.dataset.filter.toLowerCase().replaceAll(' ', '-'));
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  if (url.href !== window.location.href) history.replaceState(history.state, '', url);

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
search.addEventListener('input', () => applySelection(all));
search.form.addEventListener('submit', event => {
  event.preventDefault();
  search.blur();
  collection.scrollIntoView();
});
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  applySelection(all);
  all.focus({ preventScroll: true });
});
window.addEventListener('resize', syncFiltersOverflow);
window.addEventListener('popstate', restoreCatalog);
restoreCatalog();
syncFiltersOverflow();
