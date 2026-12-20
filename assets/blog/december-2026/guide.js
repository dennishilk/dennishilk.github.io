// Local, stateless learning controls. No storage, network calls or hardware access.
const template = (el, selector) => el.querySelector(selector)?.content.textContent.trim() || '';
for (const el of document.querySelectorAll('[data-checklist]')) {
  const inputs = [...el.querySelectorAll('input[type="checkbox"]')];
  const progress = el.querySelector('progress'), result = el.querySelector('.dec-result');
  const update = () => {
    const n = inputs.filter(input => input.checked).length;
    progress.value = n;
    result.textContent = template(el, n === inputs.length ? '[data-done]' : '[data-pending]').replace('{n}', String(n));
  };
  el.addEventListener('change', update); update(); el.dataset.ready = '';
}
for (const el of document.querySelectorAll('[data-vm-choice]')) {
  const host = el.querySelector('#vm-host'), purpose = el.querySelector('#vm-purpose');
  const result = el.querySelector('.dec-result');
  const update = () => {
    const key = ['existing','retro'].includes(purpose.value) ? purpose.value : host.value + '-' + purpose.value;
    result.textContent = template(el, '[data-answer="'+key+'"]');
  };
  el.addEventListener('change', update); update(); el.dataset.ready = '';
}
for (const el of document.querySelectorAll('[data-sparse]')) {
  const inputs = [...el.querySelectorAll('input[type="checkbox"]')];
  const meter = el.querySelector('[data-bound]'), result = el.querySelector('.dec-result');
  const update = () => {
    const n = inputs.filter(input => input.checked).length;
    meter.value = n;
    meter.textContent = n + '/' + inputs.length;
    result.textContent = template(el, '[data-pattern]').replace('{n}', String(n)).replace('{u}', String(inputs.length-n));
  };
  el.addEventListener('change', update); update(); el.dataset.ready = '';
}
