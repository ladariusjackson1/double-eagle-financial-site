/* Free checklist: save the email, then open the list right away. The list opens even if the email can't be saved. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var form = $('getList'), email = $('ckEmail'), CFG = window.DE_CONFIG || {};
  function open(note) { $('ask').hidden = true; $('list').hidden = false; $('listNote').textContent = note; $('listTitle').focus(); window.scrollTo(0, 0); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = email.value.trim(), bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), b = form.querySelector('button');
    email.closest('.field').classList.toggle('has-error', bad); email.setAttribute('aria-invalid', bad); $('ckErr').textContent = bad ? 'Enter a valid email address.' : '';
    if (bad) { email.focus(); return; }
    if ($('ckHp').value) { open(''); return; }
    b.disabled = true; b.textContent = 'Opening...';
    fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ form_name: 'Year-end checklist', email: v, source_page: location.pathname }) })
      .then(function (r) { open(r.ok ? 'Thank you. Check off each item as you gather it.' : 'Here is your list. Check off each item as you gather it.'); }, function () { open('Here is your list. Check off each item as you gather it.'); });
  });
  $('printList').onclick = function () { window.print(); };
})();
