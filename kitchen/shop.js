const filters = document.querySelector('#filters');
const controls = [...filters.querySelectorAll('[data-filter]')];
const products = [...document.querySelectorAll('.product')];
const groupTitles = [...document.querySelectorAll('.group-title')];
const count = document.querySelector('#count');
const search = document.querySelector('input[type="search"]');
const empty = document.querySelector('#empty');
const collection = document.querySelector('#collection');
const all = controls[0];
let selected = all;

function updateCatalog() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;
  controls.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
  products.forEach(product => {
    const category = product.dataset.category;
    const text = (category + ' ' + product.textContent).toLowerCase();
    const visible = (selected === all || selected.dataset.filter === category)
      && terms.every(term => text.includes(term));
    product.hidden = !visible;
    if (visible) matches += 1;
  });
  groupTitles.forEach(title => { title.hidden = selected !== all || terms.length > 0; });
  count.textContent = matches + (matches === 1 ? ' item' : ' items');
  empty.hidden = matches !== 0;

  // Keep the active tab clear of the fade without scrolling the page.
  if (selected === all) {
    filters.scrollLeft = 0;
  } else {
    const left = selected.offsetLeft;
    const right = left + selected.offsetWidth + parseFloat(getComputedStyle(filters).paddingRight);
    if (left < filters.scrollLeft) filters.scrollLeft = left;
    else if (right > filters.scrollLeft + filters.clientWidth) filters.scrollLeft = right - filters.clientWidth;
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
window.addEventListener('popstate', restoreCatalog);
restoreCatalog();
