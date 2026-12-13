const filters = document.querySelector('#filters');
const controls = [...filters.querySelectorAll('button')];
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
  if (collection.getBoundingClientRect().top < 0) collection.scrollIntoView();
}

filters.hidden = false;
search.form.hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  selected = button;
  updateCatalog();
});
search.addEventListener('input', () => {
  selected = all;
  filters.scrollLeft = 0;
  updateCatalog();
});
search.form.addEventListener('submit', event => {
  event.preventDefault();
  search.blur();
  collection.scrollIntoView();
});
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  selected = all;
  updateCatalog();
  all.focus();
});
updateCatalog();
