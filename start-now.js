/* Get started now: multi-step self-serve onboarding. Posts to the Formspree endpoint in config.js. No passwords are collected. */
(function () {
  var form = document.getElementById('startForm');
  if (!form) return;
  var steps = Array.prototype.slice.call(form.querySelectorAll('.flow-step'));
  var nav = Array.prototype.slice.call(document.querySelectorAll('#flowSteps li'));
  var status = document.getElementById('flowStatus');
  var current = 1;
  var ENDPOINT = (window.DE_CONFIG && window.DE_CONFIG.formEndpoint) || 'https://formspree.io/f/xljrovea';
  var EMAIL = 'mailto:' + ((window.DE_CONFIG && window.DE_CONFIG.email) || 'hello@doubleeaglefinancial.com');

  var TIERS = {
    'Up to 75': 'Starter, $300/month',
    '76 to 125': 'Standard, $500/month',
    '126 to 200': 'Plus, $800/month',
    'More than 200': 'Custom quote (more than ~200 transactions a month)',
    'Not sure': 'I will confirm your tier after seeing your accounts'
  };

  function $(id) { return document.getElementById(id); }
  function offer() { var o = form.querySelector('input[name="offer"]:checked'); return o ? o.value : ''; }
  function isCleanup() { return offer() === 'Catch-up / Cleanup'; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function setError(field, msg) {
    var wrap = field.closest('.field') || field.parentNode;
    var err = wrap.querySelector('.field-error');
    wrap.classList.toggle('has-error', !!msg);
    if (err) err.textContent = msg || '';
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function show(n) {
    current = n;
    steps.forEach(function (s) { s.hidden = +s.dataset.step !== n; });
    nav.forEach(function (li) {
      var k = +li.dataset.step;
      li.classList.toggle('done', k < n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    status.className = 'form-status'; status.textContent = '';
    var lg = steps[n - 1].querySelector('legend');
    if (lg) { lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }
    var top = document.querySelector('.flow'); if (top) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (n === 5) renderReview('reviewBox');
  }

  function syncOffer() {
    $('behindField').hidden = !isCleanup();
  }
  function syncTier() {
    var v = $('sn-tx').value;
    $('tierNote').textContent = v ? (isCleanup() ? 'Monthly tier after cleanup: ' : 'Your tier: ') + TIERS[v] + '.' : '';
  }
  function syncQbo() {
    var v = $('sn-qbo').value;
    var noQbo = v && v.indexOf('Yes') !== 0;
    $('qboSetupNote').hidden = !noQbo;
    $('qboInvitedWrap').hidden = !!noQbo;
  }

  function validate(n) {
    var fs = steps[n - 1], ok = true, first = null;
    function bad(f, m) { ok = false; setError(f, m); if (!first) first = f; }
    if (n === 1) {
      if (!offer()) { ok = false; status.className = 'form-status is-visible is-error'; status.textContent = 'Choose an offer to continue.'; }
      var b = $('sn-behind');
      if (isCleanup() && (!b.value || +b.value < 1)) bad(b, 'Enter how many months behind your books are.'); else setError(b, '');
    }
    fs.querySelectorAll('input, select, textarea').forEach(function (f) {
      if (f.closest('[hidden]') || f.type === 'radio' || f.name === 'company_website' || f.name === 'bank_access' || f.name === 'qbo_invite_sent') return;
      if (f.required && (f.type === 'checkbox' ? !f.checked : !String(f.value).trim())) bad(f, f.type === 'checkbox' ? 'Please check this box to continue.' : 'This field is required.');
      else if (f.type === 'email' && f.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value.trim())) bad(f, 'Enter a valid email address.');
      else if (f.pattern && f.value && !(new RegExp('^(?:' + f.pattern + ')$')).test(f.value.trim())) bad(f, 'Enter the EIN as 9 digits, like 12-3456789.');
      else if (f.type !== 'checkbox') setError(f, '');
      if (f.type === 'checkbox' && f.checked) setError(f, '');
    });
    if (n === 3 && $('sn-qbo').value.indexOf('Yes') === 0 && !form.querySelector('input[name="qbo_invite_sent"]').checked) {
      ok = false; status.className = 'form-status is-visible is-error';
      status.textContent = 'Check the box once you have sent the accountant invite, or choose "please set QuickBooks Online up for me" if you cannot.';
    }
    if (n === 4 && !form.querySelectorAll('input[name="bank_access"]:checked').length) {
      ok = false; $('bankErr').textContent = 'Choose at least one way to share bank activity.'; if (!first) first = form.querySelector('input[name="bank_access"]');
    } else if (n === 4) { $('bankErr').textContent = ''; }
    if (first) first.focus();
    return ok;
  }

  function collect() {
    var d = {};
    new FormData(form).forEach(function (v, k) {
      if (k === 'company_website') return;
      if (d[k]) d[k] += '; ' + v; else d[k] = v;
    });
    d.offer = offer();
    if (!isCleanup()) delete d.months_behind;
    d.tier = TIERS[$('sn-tx').value] || '';
    if ($('sn-qbo').value.indexOf('Yes') !== 0) d.qbo_invite_sent = 'Not applicable yet';
    else if (!d.qbo_invite_sent) d.qbo_invite_sent = 'No';
    d.form_name = 'start-now';
    d.source_page = location.pathname;
    d.submitted_at = new Date().toISOString();
    d._subject = 'Get started now: ' + (d.legal_business_name || d.email) + ' (' + d.offer + ')';
    return d;
  }

  function renderReview(id) {
    var d = collect();
    var rows = [
      ['Offer', d.offer + (isCleanup() ? ', ' + d.months_behind + ' month(s) behind' : '')],
      ['Tier', d.tier],
      ['Legal business name', d.legal_business_name],
      ['Entity type', d.entity_type],
      ['EIN', d.ein || 'Will send later'],
      ['Owner', d.name],
      ['Email', d.email],
      ['Phone', d.phone || 'Not given'],
      ['Industry', d.industry],
      ['Bank and card accounts', d.bank_card_accounts],
      ['Transactions a month', d.monthly_transactions],
      ['QuickBooks Online', d.quickbooks_online],
      ['Accountant invite sent', d.qbo_invite_sent],
      ['Bank activity', d.bank_access || '']
    ];
    $(id).innerHTML = '<table><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
  }

  form.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-next')) { if (validate(current)) show(current + 1); }
    if (t.hasAttribute('data-back')) show(current - 1);
  });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'offer') { syncOffer(); syncTier(); }
    if (e.target.id === 'sn-tx') syncTier();
    if (e.target.id === 'sn-qbo') syncQbo();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (current !== 5 || !validate(5)) return;
    if ($('sn-hp').value) return;
    var btn = $('snSubmit'); btn.disabled = true; btn.textContent = 'Sending...';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(collect()) })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        renderReview('paySummary');
        show(6);
      })
      .catch(function () {
        btn.disabled = false; btn.textContent = 'Send and continue to payment';
        status.className = 'form-status is-visible is-error';
        status.innerHTML = 'That did not send. Email <a href="' + EMAIL + '">hello@doubleeaglefinancial.com</a> or call (662) 506-2041.';
      });
  });

  // Preselect from links like /start-now.html?offer=cleanup&tier=standard
  var q = new URLSearchParams(location.search).get('offer');
  if (q) {
    var val = /clean|catch/i.test(q) ? 'Catch-up / Cleanup' : /month/i.test(q) ? 'Monthly Bookkeeping' : '';
    var r = val && form.querySelector('input[name="offer"][value="' + val + '"]');
    if (r) r.checked = true;
  }
  syncOffer(); syncQbo(); show(1);
})();
