const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
function closeMenu() {
  toggle?.setAttribute('aria-expanded', 'false');
  navigation?.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});
navigation?.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
matchMedia('(min-width: 901px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});

const enquiry = document.querySelector('#enquiry-form');
if (enquiry) {
  const service = enquiry.elements.service;
  const selected = new URLSearchParams(location.search).get('service');
  if ([...service.options].some(option => option.value === selected)) service.value = selected;
  const status = document.querySelector('#form-status');
  const fallback = document.querySelector('#brief-fallback');
  const buttons = [...enquiry.querySelectorAll('button[type="submit"]')];
  const setStatus = (text, kind = '') => {
    status.className = kind ? `is-${kind}` : '';
    status.textContent = text;
  };
  let sending = false;

  // Cloudflare Turnstile human check. It loads only when the server has a site key set,
  // and stays invisible unless Cloudflare needs the visitor to click a box.
  const humanCheck = {enabled: false, widget: null, token: '', waiting: []};
  const humanBox = document.querySelector('#turnstile');
  const settingsReady = humanBox && enquiry.dataset.endpoint
    ? fetch(enquiry.dataset.endpoint, {headers: {'Accept': 'application/json'}})
      .then(response => response.ok ? response.json() : {})
      .then(settings => {
        if (!settings.turnstileSiteKey) return;
        humanCheck.enabled = true;
        window.sgtTurnstileReady = () => {
          humanCheck.widget = window.turnstile.render(humanBox, {
            sitekey: settings.turnstileSiteKey,
            action: 'enquiry',
            appearance: 'interaction-only',
            size: 'flexible',
            callback: token => {
              humanCheck.token = token;
              humanCheck.waiting.splice(0).forEach(resolve => resolve(token));
            },
            'before-interactive-callback': () => {
              if (sending) setStatus('Please complete the quick security check above to send your enquiry.');
            },
            'expired-callback': () => { humanCheck.token = ''; },
            'error-callback': () => { humanCheck.token = ''; }
          });
        };
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=sgtTurnstileReady';
        script.async = true;
        document.head.append(script);
      })
      .catch(() => {})
    : Promise.resolve();
  const humanToken = async () => {
    await settingsReady;
    if (!humanCheck.enabled || humanCheck.token) return humanCheck.token;
    return new Promise(resolve => {
      humanCheck.waiting.push(resolve);
      setTimeout(() => resolve(''), 20000);
    });
  };
  const resetHumanCheck = () => {
    humanCheck.token = '';
    if (humanCheck.widget !== null && window.turnstile) window.turnstile.reset(humanCheck.widget);
  };

  enquiry.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !enquiry.reportValidity()) return;
    const fields = new FormData(enquiry);
    const chosen = service.selectedOptions[0]?.textContent || 'Not specified';
    const summary = String(fields.get('message')).trim();
    const brief = [
      'SGT — PROJECT ENQUIRY', '',
      `Name: ${String(fields.get('name')).trim()}`,
      `Email: ${String(fields.get('email')).trim()}`,
      `Organisation: ${String(fields.get('organisation')).trim() || 'Not specified'}`,
      `Area of interest: ${service.value ? chosen : 'Not specified'}`,
      `Target timescale: ${String(fields.get('timescale')).trim() || 'Not specified'}`,
      '', 'PROJECT SUMMARY', summary,
      '', 'Prepared for Sustainability Globe Technologies Ltd, Glasgow, Scotland.'
    ].join('\n');
    const action = event.submitter?.value || 'send';
    fallback.hidden = true;
    if (action === 'send' && enquiry.dataset.endpoint) {
      sending = true;
      buttons.forEach(button => { button.disabled = true; });
      enquiry.setAttribute('aria-busy', 'true');
      setStatus('Sending your enquiry…');
      const payload = Object.fromEntries(['name', 'email', 'organisation', 'service', 'message', 'timescale', 'website']
        .map(name => [name, String(fields.get(name) ?? '')]));
      try {
        payload.turnstileToken = await humanToken();
        if (humanCheck.enabled && !payload.turnstileToken) {
          throw Object.assign(new Error('human check incomplete'), {userMessage: 'The security check could not be completed. Please reload the page and try again.'});
        }
        setStatus('Sending your enquiry…');
        const response = await fetch(enquiry.dataset.endpoint, {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.ok) {
          const email = payload.email.trim();
          enquiry.reset();
          setStatus(result.confirmationSent
            ? `Thank you, your enquiry has been sent (reference ${result.reference}). A confirmation email is on its way to ${email}.`
            : `Thank you, your enquiry has been sent (reference ${result.reference}). We will reply to ${email}.`, 'success');
        } else if (response.status === 400 && result.error) {
          setStatus(result.error, 'error');
          const field = result.field && enquiry.elements[result.field];
          if (field) field.focus();
        } else {
          throw Object.assign(new Error(`HTTP ${response.status}`), {userMessage: [403, 429, 503].includes(response.status) ? result.error : ''});
        }
      } catch (error) {
        setStatus('', 'error');
        const link = document.createElement('a');
        link.href = `mailto:${enquiry.dataset.email}?subject=${encodeURIComponent('SGT project enquiry' + (service.value ? ' — ' + chosen : ''))}&body=${encodeURIComponent(brief)}`;
        link.textContent = 'email your enquiry instead';
        status.append(error.userMessage ? `${error.userMessage} Alternatively, ` : 'Sorry, your enquiry could not be sent just now. Please try again in a moment, or ', link, '.');
      } finally {
        resetHumanCheck();
        sending = false;
        buttons.forEach(button => { button.disabled = false; });
        enquiry.removeAttribute('aria-busy');
      }
    } else if (action === 'copy') {
      fallback.value = brief;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      setStatus('Your brief is ready below. Copy the selected text to share it.');
      try {
        await navigator.clipboard.writeText(brief);
        fallback.hidden = true;
        setStatus('Your project brief has been copied. It has not been sent to SGT.');
      } catch {
        setStatus('Your brief is ready below. Select and copy the text to share it.');
      }
    } else {
      const blob = new Blob([brief], {type: 'text/plain;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'SGT-project-brief.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('Your project brief is ready to download. It has not been sent to SGT.');
    }
  });
}
