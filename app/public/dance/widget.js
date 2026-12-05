/* AUZsDance embeddable widget. Paste the <div>+<script> snippet from the studio's AUZsDance
   dashboard (Website integration page) onto any plain HTML page. Self-contained: no dependency on
   the rest of the app, calls the public_dance_* RPCs directly over fetch. Never claims a submission
   succeeded unless the server actually confirmed it. */
(function () {
  'use strict';
  var script = document.currentScript || (function () { var s = document.querySelectorAll('script[data-studio]'); return s[s.length - 1]; })();
  if (!script) return;
  var API = new URL(script.src, location.href).origin;
  var slug = script.getAttribute('data-studio');
  var kind = script.getAttribute('data-kind') || 'trial';
  var mount = document.getElementById('auzsdance-' + kind) || (function () { var d = document.createElement('div'); script.parentNode.insertBefore(d, script); return d; })();
  if (!document.getElementById('auzsdance-style')) {
    var st = document.createElement('style'); st.id = 'auzsdance-style';
    st.textContent = '.auzd{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:520px;color:#222}' +
      '.auzd h3{margin:0 0 6px}.auzd p{margin:0 0 14px;color:#555;font-size:14px}' +
      '.auzd label{display:block;font-size:13px;color:#555;margin:10px 0 4px}' +
      '.auzd input,.auzd select,.auzd textarea{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #ccc;border-radius:8px;font-size:15px}' +
      '.auzd button{margin-top:14px;padding:12px 20px;border:0;border-radius:8px;background:#800020;color:#fff;font-size:15px;font-weight:600;cursor:pointer}' +
      '.auzd button:disabled{opacity:.6;cursor:default}.auzd .auzd-hp{position:absolute;left:-9999px;opacity:0}' +
      '.auzd .auzd-msg{margin-top:10px;font-size:14px}.auzd .auzd-msg.err{color:#b00020}.auzd .auzd-msg.ok{color:#1a7f37}' +
      '.auzd .auzd-cls{border:1px solid #e2e2e2;border-radius:10px;padding:12px;margin-bottom:10px}' +
      '.auzd .auzd-cls b{display:block}.auzd .auzd-cls .auzd-sub{font-size:13px;color:#666}';
    document.head.appendChild(st);
  }
  function el(tag, attrs, kids) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function call(fn, args) {
    return fetch(API + '/rpc/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(args || {}) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.error) || 'Something went wrong'); return j.data; }); });
  }
  function msgBox() { var m = el('div', { class: 'auzd-msg' }); return m; }
  function setMsg(m, text, ok) { m.textContent = text; m.className = 'auzd-msg ' + (ok ? 'ok' : 'err'); }
  function honeypot() { return el('input', { type: 'text', name: 'hp', class: 'auzd-hp', tabindex: '-1', autocomplete: 'off' }); }

  call('public_dance_studio', { tenant_slug: slug }).then(function (studio) {
    if (!studio) { mount.appendChild(el('p', {}, ['This studio could not be found.'])); return; }
    if (kind === 'classes') renderClasses(studio);
    else if (kind === 'event') renderEventForm(studio);
    else renderTrialForm(studio);
  }).catch(function (e) { mount.appendChild(el('p', {}, ['Could not load: ' + e.message])); });

  function renderClasses(studio) {
    var wrap = el('div', { class: 'auzd' });
    wrap.appendChild(el('h3', {}, [studio.studioName || 'Classes']));
    if (!studio.batches.length) { wrap.appendChild(el('p', {}, ['No classes are listed publicly yet.'])); mount.appendChild(wrap); return; }
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    studio.batches.forEach(function (b) {
      var card = el('div', { class: 'auzd-cls' });
      card.appendChild(el('b', {}, [b.courseName + (b.style ? ' (' + b.style + ')' : '')]));
      card.appendChild(el('div', { class: 'auzd-sub' }, [(b.weekdays || []).map(function (d) { return days[d]; }).join(', ') + ' · ' + (b.sessionTime || '').slice(0, 5) + (b.venue ? ' · ' + b.venue : '')]));
      card.appendChild(el('div', { class: 'auzd-sub' }, [(b.spotsLeft > 0 ? b.spotsLeft + ' spots left' : 'Waitlist only') + (b.price ? ' · ₹' + b.price : '')]));
      wrap.appendChild(card);
    });
    mount.appendChild(wrap);
  }

  function renderTrialForm(studio) {
    var wrap = el('div', { class: 'auzd' });
    wrap.appendChild(el('h3', {}, ['Book a trial class']));
    if (studio.widgetIntroText) wrap.appendChild(el('p', {}, [studio.widgetIntroText]));
    var batchSel = el('select', {}, [el('option', { value: '' }, ['Pick a class'])].concat(studio.batches.map(function (b) { return el('option', { value: b.id }, [b.courseName + ' — ' + b.name]); })));
    var name = el('input', { type: 'text', placeholder: 'Your name' });
    var phone = el('input', { type: 'tel', placeholder: 'Phone number' });
    var email = el('input', { type: 'email', placeholder: 'Email (optional)' });
    var consent = el('input', { type: 'checkbox' });
    var hp = honeypot();
    var msg = msgBox();
    var btn = el('button', { type: 'button' }, ['Book trial']);
    btn.onclick = function () {
      if (!name.value.trim() || !phone.value.trim() || !batchSel.value) { setMsg(msg, 'Please fill in your name, phone and choose a class.', false); return; }
      btn.disabled = true; setMsg(msg, 'Sending…', true);
      call('public_dance_trial_book', { tenant_slug: slug, p: { name: name.value, phone: phone.value, email: email.value, batchId: batchSel.value, consent: consent.checked, origin: location.origin, hp: hp.value } })
        .then(function (r) { setMsg(msg, r.message || 'Thanks! The studio will confirm shortly.', true); form.style.display = 'none'; })
        .catch(function (e) { setMsg(msg, e.message, false); btn.disabled = false; });
    };
    var form = el('div', {}, [
      el('label', {}, ['Class']), batchSel, el('label', {}, ['Your name']), name, el('label', {}, ['Phone']), phone, el('label', {}, ['Email']), email,
      el('label', {}, [consent, ' I consent to being contacted about this trial class']), hp, btn, msg]);
    wrap.appendChild(form); mount.appendChild(wrap);
  }

  function renderEventForm(studio) {
    var wrap = el('div', { class: 'auzd' });
    wrap.appendChild(el('h3', {}, ['Plan your event with us']));
    if (studio.widgetIntroText) wrap.appendChild(el('p', {}, [studio.widgetIntroText]));
    var typeSel = el('select', {}, [['wedding', 'Wedding'], ['school', 'School event'], ['corporate', 'Corporate event'], ['cultural', 'Cultural event'], ['other', 'Other']].map(function (o) { return el('option', { value: o[0] }, [o[1]]); }));
    var name = el('input', { type: 'text', placeholder: 'Your name' });
    var phone = el('input', { type: 'tel', placeholder: 'Phone number' });
    var email = el('input', { type: 'email', placeholder: 'Email (optional)' });
    var eventDate = el('input', { type: 'date' });
    var venue = el('input', { type: 'text', placeholder: 'Venue (if known)' });
    var message = el('textarea', { rows: 3, placeholder: 'Tell us about your event' });
    var consent = el('input', { type: 'checkbox' });
    var hp = honeypot();
    var msg = msgBox();
    var btn = el('button', { type: 'button' }, ['Send inquiry']);
    btn.onclick = function () {
      if (!name.value.trim() || !phone.value.trim()) { setMsg(msg, 'Please fill in your name and phone.', false); return; }
      btn.disabled = true; setMsg(msg, 'Sending…', true);
      call('public_dance_event_inquiry', { tenant_slug: slug, p: { name: name.value, phone: phone.value, email: email.value, eventType: typeSel.value, eventDate: eventDate.value, venue: venue.value, message: message.value, consent: consent.checked, origin: location.origin, hp: hp.value } })
        .then(function (r) { setMsg(msg, r.message || 'Thanks! We will be in touch.', true); form.style.display = 'none'; })
        .catch(function (e) { setMsg(msg, e.message, false); btn.disabled = false; });
    };
    var form = el('div', {}, [
      el('label', {}, ['Event type']), typeSel, el('label', {}, ['Your name']), name, el('label', {}, ['Phone']), phone, el('label', {}, ['Email']), email,
      el('label', {}, ['Event date']), eventDate, el('label', {}, ['Venue']), venue, el('label', {}, ['Message']), message,
      el('label', {}, [consent, ' I consent to being contacted about this inquiry']), hp, btn, msg]);
    wrap.appendChild(form); mount.appendChild(wrap);
  }
})();
