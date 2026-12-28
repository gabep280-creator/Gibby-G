const menu = document.querySelector('.menu');
menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', open);
  document.getElementById('nav').classList.toggle('open', open);
});

for (const form of document.querySelectorAll('[data-zip]')) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = form.querySelector('[role=status]');
    const zip = form.zip.value.trim();
    try {
      const hit = (await (await fetch('/zips.json')).json())[zip];
      status.textContent = hit ? `Yes, we serve ${hit.n}. ` : `${zip} is not on our usual list. Call (337) 213-1787 and we will let you know. `;
      if (hit) {
        const a = document.createElement('a');
        a.href = '/book';
        a.textContent = 'Get a free quote';
        status.append(a);
      }
    } catch {
      status.textContent = 'We could not check that just now. Call (337) 213-1787 and we will confirm.';
    }
  });
}

for (const form of document.querySelectorAll('[data-quote]')) {
  for (const slug of new URLSearchParams(location.search).getAll('item')) {
    const box = [...form.querySelectorAll('[name=item]')].find((b) => b.value === slug);
    if (box) box.checked = true;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = form.querySelector('.status');
    const button = form.querySelector('button');
    if (form.company.value) return;
    const data = Object.fromEntries(new FormData(form));
    delete data.company;
    delete data.item;
    data.services = [...form.querySelectorAll('[name=item]:checked')].map((b) => b.dataset.label).join(', ');
    data.page = location.pathname;
    const { endpoint, email } = form.dataset;
    if (!endpoint) {
      const body = [`Name: ${data.name}`, `Phone: ${data.phone}`, `Email: ${data.email}`, `Address: ${data.address}`, `Services: ${data.services || 'Not specified'}`, `How soon: ${data.urgency}`, `Best time: ${data.time}`, '', data.notes].join('\n');
      location.href = `mailto:${email}?subject=${encodeURIComponent('Quote request')}&body=${encodeURIComponent(body)}`;
      status.textContent = 'Your email app should open with the request filled in. Press send there to finish. If nothing opened, call (337) 213-1787.';
      return;
    }
    button.disabled = true;
    status.textContent = 'Sending...';
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      status.textContent = 'Request sent. We will get back to you to talk through the job.';
    } catch {
      status.textContent = 'That did not go through. Please try again or call (337) 213-1787.';
    } finally {
      button.disabled = false;
    }
  });
}
