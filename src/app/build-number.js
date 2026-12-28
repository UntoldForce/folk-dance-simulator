// The build: one number for each version that goes onto the main page, and the day it was made. Raise it with
// `node tools/bump-build.js` (each pull request); tools/preview.sh adds the commit to a preview's copy.
const BUILD = { number: 113, date: '2026-12-28', commit: '' };
const buildText = () => {
  const [y, m, d] = BUILD.date.split('-').map(Number);
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1];
  return `Build ${BUILD.number} · ${d} ${month} ${y}${BUILD.commit ? ` · preview of ${BUILD.commit}` : ''}`;
};
for (const el of document.querySelectorAll('[data-build]')) el.textContent = buildText();
