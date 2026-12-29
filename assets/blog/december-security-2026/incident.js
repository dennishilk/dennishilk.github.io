// Progressive local guidance, not a vulnerability scanner or security verdict.
// No storage, network, telemetry or access to user accounts.
const de = document.documentElement.lang === 'de';
for (const check of document.querySelectorAll('[data-incident-check]')) {
  const inputs = [...check.querySelectorAll('input[data-choice]')];
  const advice = [...check.querySelectorAll('[data-advice]')];
  const status = check.querySelector('[data-choice-status]');
  const reset = check.querySelector('[data-choice-reset]');
  if (!status || !reset || !inputs.length || !advice.length) continue;
  const refresh = () => {
    const selected = new Set(inputs.filter(input => input.checked).map(input => input.dataset.choice));
    for (const panel of advice) panel.hidden = selected.size > 0 && !selected.has(panel.dataset.advice);
    status.textContent = selected.size === 0
      ? (de ? 'Keine Auswahl: alle Hinweise werden angezeigt. Dies ist keine Entwarnung.' : 'No selections: all guidance is shown. This is not an all-clear.')
      : (de ? 'Passende nächste Schritte – keine automatische Sicherheitsbewertung.' : 'Relevant next steps – not an automatic security verdict.');
  };
  for (const input of inputs) input.addEventListener('change', refresh);
  reset.hidden = false;
  reset.addEventListener('click', () => {
    for (const input of inputs) input.checked = false;
    refresh();
    inputs[0].focus();
  });
  refresh();
}
