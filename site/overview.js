// Rounded from experiment 005 at the validation FPR ≤ 5% cutoffs.
// Keep this small so the overview doesn't need to load all prediction rows.
const sets = {
  msd: {
    description: 'The model faced unfamiliar skill structures (1,947 skills).',
    five: 60, one: 37, falseFive: 6.7, falseOne: 3.8
  },
  sd: {
    description: 'The model faced skills from sources held out of fitting (1,384 skills).',
    five: 17, one: 12, falseFive: 4.6, falseOne: 2.6
  }
};

const buttons = document.querySelectorAll('[data-test]');
function show(key) {
  const set = sets[key];
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.test === key);
  document.querySelector('#cohort').textContent = set.description;
  for (const method of ['five', 'one']) {
    const label = document.getElementById(method);
    label.textContent = set[method];
    const grid = label.nextElementSibling;
    if (!grid.childElementCount) {
      for (let i = 0; i < 100; i++) grid.append(document.createElement('i'));
    }
    [...grid.children].forEach((cell, i) => cell.classList.toggle('hit', i < set[method]));
  }
  document.querySelector('#cost').textContent =
    `Each square represents 1 in 100 harmful skills, rounded. Colored squares show detections. Among safe skills, five questions flagged ${set.falseFive}% by mistake, compared with ${set.falseOne}% for one question.`;
  for (const link of document.querySelectorAll('a[href^="results.html"]')) {
    link.href = 'results.html?p=' + key;
  }
}
for (const button of buttons) button.onclick = () => show(button.dataset.test);
show('msd');
