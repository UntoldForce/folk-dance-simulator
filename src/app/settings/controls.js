// ---------- The controls for the settings ----------
// Each checkbox, list, slider and number box shows its setting, and changes it when somebody uses it. Nothing else reads the controls.
const hallName = p => `${p.name}, ${p.short}`;
for (const p of PLACES) if (p.hall) $('hall').add(new Option(hallName(p), p.hall));   // (the menu of dance halls: the places on the map that are built)
for (const name of settings.names) {
  const el = $(name), box = el.type === 'checkbox', typed = /number|range/.test(el.type); let using = false;
  const show = () => { if (using) return; if (box) el.checked = settings[name]; else el.value = String(settings[name]); };
  settings.follow(name, show); show();
  el.addEventListener('change', () => { if (!settings.set(name, box ? el.checked : el.value)) show(); });
  // (While a slider moves or a number is typed, the setting follows, but the box is left as it is: it may be half typed.)
  if (typed) el.addEventListener('input', () => { using = true; settings.forNow(name, el.value); using = false; });
}
