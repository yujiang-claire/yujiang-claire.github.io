'use strict';

const byId = id => document.getElementById(id);
const more = byId('more');
const earlier = byId('earlier');
earlier.hidden = true;
more.hidden = false;
more.addEventListener('click', () => {
  earlier.hidden = !earlier.hidden;
  more.setAttribute('aria-expanded', String(!earlier.hidden));
  more.firstChild.textContent = earlier.hidden ? 'All news ' : 'Show less ';
  more.lastElementChild.textContent = earlier.hidden ? '+' : '−';
});

// The HTML is the publication catalogue. Without JS, every record stays readable.
const papers = byId('papers');
const records = [...papers.querySelectorAll('article')];
const selected = byId('selected');
const all = byId('all');
const expand = byId('expand-papers');

function showPapers(picksOnly) {
  let count = 0;
  for (const record of records) {
    record.hidden = picksOnly && !record.classList.contains('pick');
    if (!record.hidden) count++;
  }
  papers.classList.toggle('full', !picksOnly);
  selected.setAttribute('aria-pressed', String(picksOnly));
  all.setAttribute('aria-pressed', String(!picksOnly));
  byId('result-count').textContent = count + (count === 1 ? ' paper' : ' papers');
  expand.textContent = picksOnly ? 'View all publications ↓' : 'Back to selected ↑';
}

selected.onclick = () => showPapers(true);
all.onclick = () => showPapers(false);
expand.onclick = () => {
  showPapers(papers.classList.contains('full'));
  byId('publications').focus({ preventScroll: true });
  byId('publications').scrollIntoView();
};
showPapers(true);
document.querySelector('.filters').hidden = expand.hidden = false;

// Always leave a selectable citation available, even when clipboard access is denied.
const dialog = byId('citation');
const citation = dialog.querySelector('pre');
const statusText = dialog.querySelector('[role=status]');
for (const button of papers.querySelectorAll('.resources button')) {
  button.hidden = false;
  button.onclick = () => {
    citation.textContent = button.nextElementSibling.content.textContent.trim();
    statusText.textContent = '';
    dialog.showModal();
    citation.scrollTop = 0;
  };
}
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent);
    statusText.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(citation);
    statusText.textContent = 'Selected. Press ⌘C or Ctrl+C to copy.';
  }
};
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
};

const navigation = [...document.querySelectorAll('nav a[href^="#"]')];
function markSection() {
  const active = navigation.filter(a => document.querySelector(a.hash).getBoundingClientRect().top <= 110).pop();
  for (const link of navigation) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
markSection();
