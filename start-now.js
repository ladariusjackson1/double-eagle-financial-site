/* Start now: price, details, then pay. The details are sent (Formspree) before payment, so nobody is lost if they stop there.
   Payment links and the upload link live in assets/js/config.js. No passwords, EINs or bank details are collected here. */
(function () {
  var form = document.getElementById('startForm');
  if (!form) return;
  var CFG = window.DE_CONFIG || {};
  var steps = Array.prototype.slice.call(form.querySelectorAll('.flow-step'));
  var nav = Array.prototype.slice.call(document.querySelectorAll('#flowSteps li'));
  var status = document.getElementById('flowStatus');
  var current = 1;
  /* Pricing (approved Dec 24, 2026): a rate per transaction, never under $500 a month or $1,200 for a catch-up.
     Work tracked by job or property costs more. LINKS are the exact amounts Stripe can take now; anything else gets an emailed invoice. */
  var MIN_MONTH = 500, MIN_CATCHUP = 1200, RATE = { agent: 3, other: 3, contractor: 4, rental: 4 }, MAX_COUNT = 600;
  var LINKS = { month: { 500: 'standard', 800: 'plus' }, start: { 1200: 'cleanup' } };

  function $(id) { return document.getElementById(id); }
  function money(n) { return '$' + n.toLocaleString('en-US'); }
  function offer() { var o = form.querySelector('input[name="offer"]:checked'); return o ? o.value : ''; }
  function isCleanup() { return offer() === 'Catch-up / Cleanup'; }

  /* Price finder. People rarely know their transaction count, so I estimate it from things they do know.
     Each answer carries a number (data-n) near the top of its range. A month has about 4.33 weeks.
     Agents: about 4 entries per closing (commission, split, fees, referral). Contractors: customer payments, plus weekly pay per worker.
     Rentals: about 3 per unit (rent, repair, loan or bill). Everyone: purchases a week, plus 3 per account for fees and transfers. */
  var known = false;
  function kind() { var k = form.querySelector('input[name="industry"]:checked'); return k ? k.dataset.kind : ''; }
  function num(id) { var o = $(id).selectedOptions[0]; return o && o.value ? +o.dataset.n : NaN; }
  function estimate() {
    var k = kind(), n = num('sn-buys') * 4.33 + num('sn-accts') * 3;
    if (k === 'agent') n += num('sn-deals') * 4;
    if (k === 'contractor') n += num('sn-paid') + num('sn-crew') * 4.33;
    if (k === 'rental') n += num('sn-units') * 3;
    if (k === 'other') n += num('sn-paid');
    return k ? n : NaN;
  }
  /* Transactions a month: what they typed, or my estimate rounded to the nearest 10. */
  function count() {
    if (!kind()) return NaN;
    if (known) { var v = Number($('sn-tx').value); return v >= 1 && v % 1 === 0 ? v : NaN; }
    var n = estimate(); return isNaN(n) ? NaN : Math.max(10, Math.round(n / 10) * 10);
  }

  /* What this person would pay. `link` is the Stripe link for exactly that amount, or '' when I email an invoice. */
  function quote() {
    var n = count(), months = parseInt($('sn-behind').value, 10);
    if (!offer() || isNaN(n) || (isCleanup() && !(months >= 1 && months <= 120))) return null;
    if (n > MAX_COUNT) return { head: 'I’ll confirm your price by email', text: 'I’ll take a quick look and send one flat price within one business day. You pay nothing until you say yes.' };
    var month = Math.max(MIN_MONTH, n * RATE[kind()]);
    if (!isCleanup()) return { due: month, link: LINKS.month[month] || '', head: money(month) + ' a month', text: 'Billed a month ahead. Cancel with 30 days’ notice.' };
    var total = Math.max(MIN_CATCHUP, month * months), start = Math.max(MIN_CATCHUP, Math.ceil(total / 2));
    return { due: start, link: LINKS.start[start] || '', head: money(total),
      text: (start === total ? 'You pay it before I start.' : 'You pay ' + money(start) + ' to start and ' + money(total - start) + ' when the work is nearly done.') + ' I send your flat price in writing before I begin. If you don’t want to go ahead at that price, you get your money back.' };
  }
  function payLink(q) {
    var u = q && q.link && (CFG.payments || {})[q.link] || '';
    return /^https:\/\/(buy|book)\.stripe\.com\//.test(u) ? u : '';
  }
  function sync() {
    var k = kind();
    $('guess').hidden = !k || known;
    $('known').hidden = !k || !known;
    form.querySelectorAll('[data-for]').forEach(function (f) { f.hidden = f.dataset.for.split(' ').indexOf(k) < 0; });
    $('behindField').hidden = !k || !isCleanup();
    var q = quote(), box = $('priceBox');
    box.hidden = !q;
    box.innerHTML = q ? '<b class="big">' + q.head + '</b><p>' + (q.due ? 'Based on ' + (known ? '' : 'about ') + count() + ' transactions a month and the kind of work you do. If your statements show something different, I’ll tell you before anything changes. ' : '') + q.text + '</p>' : '';
  }

  function setError(field, msg) {
    var wrap = field.closest('.field') || field.closest('.consent') || field.parentNode;
    var err = wrap.querySelector('.field-error');
    wrap.classList.toggle('has-error', !!msg);
    if (err) err.textContent = msg || '';
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function say(msg) { status.className = msg ? 'form-status is-visible is-error' : 'form-status'; status.textContent = msg || ''; }

  function validate(n) {
    var first = null, problem = '';
    say('');
    if (n === 1 && !offer()) problem = 'Pick whether you are behind or caught up.';
    else if (n === 1 && !kind()) problem = 'Pick what you do.';
    steps[n - 1].querySelectorAll('input, select').forEach(function (f) {
      if (f.closest('[hidden]') || f.type === 'radio' || f.name === 'company_website') return;
      var v = String(f.value).trim(), msg = '';
      if (f.type === 'checkbox') { if (f.required && !f.checked) { msg = 'x'; problem = problem || 'Please agree to the terms to continue.'; } }
      else if (f.required && !v) msg = 'Please fill this in.';
      else if (f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = 'Enter a valid email address.';
      else if (f.type === 'number' && !(+v >= 1 && +v <= +f.max && +v % 1 === 0)) msg = 'Enter a whole number from 1 to ' + (+f.max).toLocaleString('en-US') + '.';
      setError(f, msg);
      if (msg && !first) first = f;
    });
    if (problem) say(problem);
    if (first) first.focus();
    return !first && !problem;
  }

  function show(n) {
    current = n;
    steps.forEach(function (s) { s.hidden = +s.dataset.step !== n; });
    nav.forEach(function (li) {
      var k = +li.dataset.step;
      li.classList.toggle('done', k < n);
      if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    say('');
    if (n > 1) {
      var lg = steps[n - 1].querySelector('legend');
      lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true });
      document.querySelector('.flow').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function collect(id) {
    var d = {}, q = quote();
    new FormData(form).forEach(function (v, k) { if (k !== 'company_website') d[k] = v; });
    if (!isCleanup()) delete d.months_behind;
    form.querySelectorAll('.flow-step[data-step="1"] select').forEach(function (f) {
      for (var p = f.parentNode; p && p !== form; p = p.parentNode) if (p.hidden && !p.matches('.flow-step')) { delete d[f.name]; break; }
    });
    d.monthly_transactions = known ? String(count()) : 'About ' + count() + ' (estimated from their answers)';
    d.price_shown = q.head;
    d.payment = payLink(q) ? 'Sent to Stripe for ' + money(q.due) + '. Check Stripe to see if they paid.' : q.due ? 'NOT PAID. Email them an invoice for ' + money(q.due) + '.' : 'NOT PAID. Email them a price.';
    d.reference = id;
    try { var from = JSON.parse(sessionStorage.getItem('de_source') || 'null'); if (from) d.came_from = from.s + (from.c ? ' / ' + from.c : ''); } catch (e) { /* storage blocked */ }
    d.form_name = 'start-now';
    d.submitted_at = new Date().toISOString();
    d._subject = 'New client: ' + d.business_name + ' (' + d.offer + ')';
    return d;
  }

  function finish(id) {
    var q = quote(), link = payLink(q), box = $('doneBox');
    if (!link) {
      $('doneTitle').textContent = 'Thank you. You are almost finished.';
      box.innerHTML = '<p>I’ll email you within one business day with ' + (q.due ? 'a secure invoice for ' + money(q.due) : 'your flat price') + '. Nothing has been charged. You can get your files ready now.</p><a class="btn pay-btn" href="/welcome.html">See what to send</a>';
      return;
    }
    var u = new URL(link);
    u.searchParams.set('prefilled_email', $('sn-email').value.trim());
    u.searchParams.set('client_reference_id', id);
    $('doneTitle').textContent = 'Pay securely';
    box.innerHTML = '<div class="price-box"><b class="big">' + money(q.due) + (isCleanup() ? ' today' : ' a month') + '</b><p>' + (isCleanup() ? 'Counts toward your total.' : q.text) + '</p></div>'
      + '<a class="btn pay-btn">Pay ' + money(q.due) + '</a><p class="note">You’ll pay on Stripe’s secure page, then come right back here to send your files.</p>';
    box.querySelector('.pay-btn').href = u.href;
  }

  form.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-next') && validate(current)) show(current + 1);
    if (t.hasAttribute('data-back')) show(current - 1);
    if (t.hasAttribute('data-known')) { known = !known; sync(); (known ? $('sn-tx') : $('sn-buys')).focus(); }
  });
  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (current === 1) { if (validate(1)) show(2); return; }       // Enter on the first step
    if (current !== 2 || !validate(2) || $('sn-hp').value) return;
    var btn = $('snSubmit'), id = 'DE-' + Date.now().toString(36);
    btn.disabled = true; btn.textContent = 'Sending...';
    fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(collect(id)) })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (window.deTrack) window.deTrack('start_now_submit', { offer: offer() });
        finish(id); show(3);
      })
      .catch(function () { say('That did not send. Try again, or email hello@doubleeaglefinancial.com.'); })
      .then(function () { btn.disabled = false; btn.textContent = 'Continue'; });
  });

  var want = new URLSearchParams(location.search).get('offer') || '';
  var pick = /clean|catch/i.test(want) ? 'Catch-up / Cleanup' : /month/i.test(want) ? 'Monthly Bookkeeping' : '';
  if (pick) form.querySelector('input[name="offer"][value="' + pick + '"]').checked = true;
  var who = new URLSearchParams(location.search).get('type') || '', whoBox = /^(agent|contractor|rental|other)$/.test(who) && form.querySelector('input[data-kind="' + who + '"]');
  if (whoBox) whoBox.checked = true;
  sync(); show(1);
})();
