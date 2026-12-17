/* Brugerfladen. Al behandling sker lokalt i browseren; der gemmes ingenting og sendes ingenting. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  var state = {
    interests: [],
    ads: [],
    imported: false,
    summary: null,
    tab: 'profil',
    filter: 'alle',
    open: {},          // id -> Hvorfor? er foldet ud
    calc: {},          // id -> Sådan er styrken regnet er foldet ud
    slider: 70
  };

  var SIGNAL_INFO = [
    ['set', 'Set', 'At se videoer til ende eller gense dem'],
    ['liket', 'Liket', 'At trykke på like eller hjerte'],
    ['soegt', 'Søgt', 'Ord, du skriver i søgefeltet'],
    ['delt', 'Delt', 'At sende indhold til andre'],
    ['pauset', 'Pauset', 'Lange pauser på et opslag eller en video'],
    ['gemt', 'Gemt', 'At bogmærke et opslag'],
    ['vist', 'Vist', 'At få vist et opslag'],
    ['emne', 'Angivet emne', 'En kategori, der står i din eksport']
  ];
  var TAG_LABEL = {};
  SIGNAL_INFO.forEach(function (s) { TAG_LABEL[s[0]] = s[1]; });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) {
    for (var i = 0; i < state.interests.length; i++) if (state.interests[i].id === id) return state.interests[i];
    return null;
  }
  function count(status) {
    return state.interests.filter(function (i) { return i.status === status; }).length;
  }

  /* ---------- Tællere ---------- */
  function renderCounters() {
    $('cnt-udledt').textContent = count('udledt');
    $('cnt-bekraeftet').textContent = count('bekræftet');
    $('cnt-pers').textContent = state.slider + ' %';
  }

  /* ---------- Importoversigt ---------- */
  function fileList(items, withNote) {
    if (!items.length) return '<p class="muted">Ingen.</p>';
    var max = 60;
    var html = '<ul>' + items.slice(0, max).map(function (f) {
      return '<li>' + esc(f.name) + (withNote && f.note ? ' <small>(' + esc(f.note) + ')</small>' : '') + '</li>';
    }).join('') + '</ul>';
    if (items.length > max) html += '<p class="muted">Plus ' + (items.length - max) + ' flere.</p>';
    return html;
  }

  function renderSummary() {
    var box = $('import-oversigt');
    var s = state.summary;
    if (!s) { box.hidden = true; return; }
    var found = s.files.filter(function (f) { return f.status === 'fundet'; });
    var unknown = s.files.filter(function (f) { return f.status === 'ukendt'; });
    var failed = s.files.filter(function (f) { return f.status === 'fejl'; });
    var activity = s.records.filter(function (r) { return r.type !== 'emne'; }).length;
    var label = Parser.platformLabel(s.platforms);
    var html = '<h2 id="oversigt-titel">Importoversigt</h2>';
    html += '<p>' + (label ? esc(label) + ' · ' : '') + found.length + (found.length === 1 ? ' fil fundet · ' : ' filer fundet · ') + s.records.length +
      (s.records.length === 1 ? ' element læst (' : ' elementer læst (') + activity + (activity === 1 ? ' aktivitetspost).</p>' : ' aktivitetsposter).</p>');
    html += '<details><summary>Fundne filer (' + found.length + ')</summary>' +
      fileList(found.map(function (f) { return { name: f.name, note: f.platform }; }), true) + '</details>';
    html += '<details><summary>Ukendte filer (' + unknown.length + ')</summary>' + fileList(unknown, true) + '</details>';
    html += '<details><summary>Kunne ikke læses (' + failed.length + ')</summary>' + fileList(failed, true) + '</details>';
    if (s.mediaSkipped) html += '<p class="muted">Billeder og videoer i ZIP-filen (' + s.mediaSkipped + ') er ikke læst.</p>';
    html += '<p class="note">TikTok-videolinks tæller kun med som aktivitet; de fortæller os ikke, hvad en video handlede om.</p>';
    box.innerHTML = html;
    box.hidden = false;
  }

  /* ---------- Din profil ---------- */
  function cardHtml(it) {
    var conf = it.status === 'bekræftet';
    var open = !!state.open[it.id];
    var src = it.platformLabels.length
      ? '<span class="chip src">Fra ' + esc(it.platformLabels.map(function (p) { return p.platform === 'tiktok' ? 'TikTok' : 'Instagram'; })
          .filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' og ')) + '</span>'
      : '';
    var actions = (conf ? '' : '<button type="button" class="btn-conf" data-act="bekraeft" data-id="' + esc(it.id) + '">Bekræft</button>') +
      '<button type="button" class="btn-rem" data-act="fjern" data-id="' + esc(it.id) + '">Fjern</button>';
    var signalCount = it.total;
    var whyLabel = signalCount
      ? 'Hvorfor? ' + signalCount + (signalCount === 1 ? ' signal fundet' : ' signaler fundet')
      : 'Hvorfor? Angivet af platformen';
    var lines = it.lines.map(function (l) {
      return '<div class="sig"><span class="tag t-' + l.type + '">' + esc(TAG_LABEL[l.type]) + '</span><span>' + esc(l.text) +
        ' <span class="src">(' + (l.platform === 'tiktok' ? 'TikTok' : 'Instagram') + ')</span></span></div>';
    }).join('');
    var based = it.basedOn
      ? '<p class="based">' + esc(it.basedOn) + '</p>'
      : '<p class="based">Ingen handlinger i eksporten matcher interessen. Den er angivet af platformen.</p>';
    return '<article class="interest ' + (conf ? 'bekraeftet' : 'udledt') + '" data-card="' + esc(it.id) + '">' +
      '<div class="i-top"><div><h3>' + esc(it.name) + '</h3>' +
      '<span class="badge ' + (conf ? 'bekraeftet' : 'udledt') + '">' + (conf ? '✓ Bekræftet' : '~ Udledt') + '</span></div>' +
      '<div class="i-actions">' + actions + '</div></div>' +
      '<p class="cat">' + esc(it.cat) + '</p>' +
      '<p class="strength">' + (conf ? 'Du har bekræftet denne interesse. Vores estimat af signalet' : 'Estimeret styrke af signalet') + '</p>' +
      levelHtml(it) +
      '<span class="chip">Vores estimat</span>' + src +
      based + calcHtml(it) +
      '<div class="why"><button type="button" class="why-btn" data-act="why" data-id="' + esc(it.id) + '" aria-expanded="' + open + '">' +
      '<span class="tri" aria-hidden="true">' + (open ? '▼' : '▶') + '</span><span>' + esc(whyLabel) + '</span></button>' +
      (open ? '<div class="why-body">' + lines + '</div>' : '') + '</div></article>';
  }

  function levelHtml(it) {
    var segs = '';
    for (var i = 1; i <= 3; i++) segs += '<i class="' + (i <= it.level.bars ? 'on' : '') + '"></i>';
    return '<div class="level lv-' + it.level.key + '"><span class="segs" role="img" aria-label="' + it.level.name + ' signal, ' + it.points + ' point">' + segs + '</span>' +
      '<span class="lv-text"><b>' + it.level.name + ' signal</b> <span class="pts">' + it.points + ' point</span></span></div>';
  }

  function calcHtml(it) {
    var open = !!state.calc[it.id];
    var L = Interests.LEVELS;
    var body = '';
    if (open) {
      body = '<div class="calc-body">' +
        '<p>Hver handling i din eksport, der peger på interessen, giver point. Det, du selv aktivt vælger at gøre, vægter mest. Et opslag, du bare har fået vist, vægter mindst, fordi det er platformen, der har valgt det.</p>' +
        '<table><tbody>' + it.calc.map(function (c) {
          return '<tr><td><span class="tag t-' + c.type + '">' + esc(TAG_LABEL[c.type]) + '</span></td><td>' + esc(c.text) + '</td><td class="num">' + c.pts + '</td></tr>';
        }).join('') +
        '<tr class="sum"><td></td><td>I alt</td><td class="num">' + it.points + '</td></tr></tbody></table>' +
        '<p>Under ' + L.middel + ' point er et svagt signal, ' + L.middel + ' til ' + (L.staerkt - 1) + ' point er middel, og ' + L.staerkt + ' point eller mere er stærkt.</p>' +
        '<p class="muted">Pointene er gruppens eget skøn. TikTok og Instagram viser ikke, hvordan de selv vægter dine handlinger.</p></div>';
    }
    return '<div class="calc"><button type="button" class="calc-btn" data-act="calc" data-id="' + esc(it.id) + '" aria-expanded="' + open + '">' +
      '<span class="tri" aria-hidden="true">' + (open ? '▼' : '▶') + '</span><span>Sådan er styrken regnet</span></button>' + body + '</div>';
  }

  function noticeHtml(it) {
    return '<div class="notice" role="status" tabindex="-1" data-notice="' + esc(it.id) + '">' +
      '<p><strong>' + esc(it.name) + '</strong> er fjernet fra din profil i dette dashboard. Det ændrer ikke din profil på TikTok eller Instagram. ' +
      'Uden denne interesse ville dashboardet sandsynligvis vise færre eksempler på reklamer om ' + esc(it.ad) + '.</p>' +
      '<div class="row"><button type="button" class="primary" data-act="fortryd" data-id="' + esc(it.id) + '">Fortryd</button>' +
      '<button type="button" data-act="luk" data-id="' + esc(it.id) + '">Luk</button></div></div>';
  }

  function renderProfil() {
    var el = $('panel-profil');
    if (!state.imported) {
      el.innerHTML = '<p class="empty">Importér dine data for at se, hvordan platformene kunne profilere dig.</p>';
      return;
    }
    var live = state.interests.filter(function (i) { return i.status !== 'fjernet'; });
    var notices = state.interests.filter(function (i) { return i.status === 'fjernet' && i.notice; });
    if (!live.length && !notices.length) {
      el.innerHTML = '<p class="empty">' + (state.interests.length
        ? 'Alle interesser er fjernet fra dashboardet.'
        : 'Vi kunne ikke udlede interesser ud fra de filer, du har valgt. TikTok-videolinks fortæller os ikke, hvad en video handlede om.') + '</p>';
      return;
    }
    var nU = count('udledt'), nB = count('bekræftet'), nA = nU + nB;
    var fits = function (st) {
      return state.filter === 'alle' || (state.filter === 'udledt' && st === 'udledt') || (state.filter === 'bekraeftet' && st === 'bekræftet');
    };
    // Kortene i fast rækkefølge; en fjernet interesse viser sin besked på kortets plads
    var list = state.interests.filter(function (i) {
      return i.status === 'fjernet' ? (i.notice && fits(i.removedFrom)) : fits(i.status);
    });
    var f = function (key, label, n) {
      return '<button type="button" data-filter="' + key + '" aria-pressed="' + (state.filter === key) + '">' + label + ' (' + n + ')</button>';
    };
    el.innerHTML = '<div class="filters" role="group" aria-label="Filtrér interesser">' +
      f('alle', 'Alle', nA) + f('udledt', 'Udledt', nU) + f('bekraeftet', 'Bekræftet', nB) + '</div>' +
      '<p class="helper">Åbn ’Hvorfor?’ for at se signalerne bag en interesse</p>' +
      (list.length ? list.map(function (i) { return i.status === 'fjernet' ? noticeHtml(i) : cardHtml(i); }).join('') : '<p class="empty">Ingen interesser i denne visning.</p>');
  }

  /* ---------- Derfor ser du det ---------- */
  var ICON_AD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>';

  function renderDerfor() {
    var el = $('panel-derfor');
    var html = '<p class="helper">Disse forklaringer er hypotetiske og bygger på dine vigtigste importerede interesser. De viser ikke reklamer, du faktisk har fået, og bekræfter ikke, hvorfor en platform har vist dem.</p>';
    if (!state.imported || !state.ads.length) {
      html += '<p class="empty">' + (state.imported ? 'Der er ingen interesser at vise eksempler for.' : 'Importér dine data for at se eksempler.') + '</p>';
      el.innerHTML = html;
      return;
    }
    html += state.ads.map(function (ad) {
      var it = byId(ad.interestId);
      var gone = it && it.status === 'fjernet';
      return '<article class="ad' + (gone ? ' markeret' : '') + '"><div class="ad-head">' + ICON_AD +
        '<span class="label">Reklame</span></div>' +
        '<p>' + esc(ad.text) + '</p>' +
        (gone ? '<span class="mark">Du har fjernet ' + esc(it.name) + ' fra din profil i dette dashboard. Uden interessen ville dashboardet sandsynligvis vise færre eksempler som dette.<br><button type="button" data-act="fortryd" data-id="' + esc(it.id) + '">Fortryd</button></span>' : '') +
        '</article>';
    }).join('');
    el.innerHTML = html;
  }

  /* ---------- Indstillinger ---------- */
  var FEED_SIZE = 10;

  // Fordeler n pladser efter point (største rest), så de stærkeste interesser fylder mest
  function share(items, n) {
    var total = items.reduce(function (a, it) { return a + it.points; }, 0);
    if (!total || !n) return items.map(function () { return 0; });
    var raw = items.map(function (it) { return n * it.points / total; });
    var got = raw.map(Math.floor);
    var left = n - got.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, i) { return { i: i, rest: r - got[i] }; })
      .sort(function (a, b) { return b.rest - a.rest || a.i - b.i; })
      .slice(0, left).forEach(function (o) { got[o.i]++; });
    return got;
  }

  // Simuleret feed med 10 opslag. Andelen fra din profil følger slideren
  function feedMix(v) {
    var live = state.interests.filter(function (i) { return i.status !== 'fjernet'; }).slice(0, 4);
    var mine = state.imported ? (live.length ? Math.round(v / 100 * FEED_SIZE) : 0) : Math.round(v / 100 * FEED_SIZE);
    var tiles = [];
    if (state.imported) {
      var n = share(live, mine);
      live.forEach(function (it, i) { for (var k = 0; k < n[i]; k++) tiles.push({ mine: true, name: it.name }); });
    } else {
      for (var a = 0; a < mine; a++) tiles.push({ mine: true, name: 'Din interesse' });
    }
    var known = {};
    state.interests.forEach(function (i) { known[i.id] = true; });
    var fresh = Interests.TAXONOMY.filter(function (d) { return !known[d.id]; });
    // Fast, blandet rækkefølge, så nye emner ikke kommer fra samme kategori
    var order = ['rejser', 'mad', 'kunst', 'dyr', 'viden', 'humor', 'sport', 'film', 'tech', 'musik', 'mode', 'biler', 'oekonomi', 'mental', 'fitness', 'gaming', 'fodbold', 'hiphop', 'makeup', 'hudpleje'];
    fresh.sort(function (x, y) { return order.indexOf(x.id) - order.indexOf(y.id); });
    var newNames = [];
    for (var b = 0; b < FEED_SIZE - mine; b++) {
      var d = fresh[b % Math.max(fresh.length, 1)];
      var nm = state.imported && d ? d.name : 'Nyt emne';
      tiles.push({ mine: false, name: nm });
      if (newNames.indexOf(nm) < 0) newNames.push(nm);
    }
    var top = [];
    tiles.forEach(function (t) { if (t.mine && top.indexOf(t.name) < 0) top.push(t.name); });
    return { tiles: tiles, mine: mine, top: top, newNames: newNames, noInterests: state.imported && !live.length };
  }

  function joinNames(arr) {
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' og ' + arr[arr.length - 1];
  }

  function feedHtml(v) {
    var m = feedMix(v);
    var other = FEED_SIZE - m.mine;
    var grid = '<ol class="feed" aria-label="Eksempel på 10 opslag i et feed">' + m.tiles.map(function (t, i) {
      return '<li class="post ' + (t.mine ? 'mine' : 'new') + '"><span class="post-n">' + (i + 1) + '</span><span class="post-kind">' + (t.mine ? 'Din profil' : 'Nyt') + '</span><span class="post-name">' + esc(t.name) + '</span></li>';
    }).join('') + '</ol>';

    var lead;
    if (m.noInterests) {
      lead = 'Der er ingen interesser tilbage i din profil, så alle 10 opslag er nye emner.';
    } else if (!state.imported) {
      lead = m.mine + ' af 10 opslag handler om dine interesser, og ' + other + ' af 10 er nye emner. Importér dine data for at se eksemplet med dine egne interesser.';
    } else if (m.mine === 0) {
      lead = 'Ingen af de 10 opslag bygger på din profil. Alle ' + FEED_SIZE + ' er nye emner, fx ' + joinNames(m.newNames.slice(0, 3)) + '.';
    } else if (other === 0) {
      lead = 'Alle 10 opslag handler om dine interesser, især ' + joinNames(m.top.slice(0, 2)) + '. Der er ingen plads til nye emner.';
    } else {
      lead = m.mine + ' af 10 opslag handler om dine interesser, især ' + joinNames(m.top.slice(0, 2)) + '. ' +
        other + ' af 10 er emner, du ikke har vist interesse for, fx ' + joinNames(m.newNames.slice(0, 3)) + '.';
    }
    var effect = v === 0
      ? 'Feedet tager slet ikke hensyn til, hvad du har vist interesse for. Du møder meget nyt og skal selv finde det, der interesserer dig.'
      : v <= 30
      ? 'Du møder meget nyt. Til gengæld rammer en stor del af feedet ved siden af det, du plejer at se.'
      : v < 80
        ? 'Feedet rammer ofte dine interesser og giver stadig plads til nye emner.'
        : 'Næsten alt ligner det, du allerede har set. Det kaldes en filterboble, og nye emner har svært ved at slippe ind.';
    return grid +
      '<div class="slider-note" id="slider-note"><p><strong>' + v + ' % personalisering.</strong> ' + esc(lead) + '</p><p>' + effect + '</p></div>';
  }

  function renderIndstillinger() {
    var el = $('panel-indstillinger');
    var W = Interests.WEIGHT;
    var ptsFor = { set: W.set, liket: W.liket, soegt: W.soegt, delt: W.delt, gemt: W.gemt, vist: W.vist, emne: W.emne };
    el.innerHTML =
      '<section class="card"><h2>Tilpasning af feed</h2>' +
      '<p class="muted">Prøv, hvordan 10 opslag i dit feed kunne fordele sig, når algoritmen vægter dine interesser mere eller mindre. De stærkeste interesser fra din profil fylder mest. Fjerner du en interesse under Din profil, forsvinder den også herfra.</p>' +
      '<div class="slider-wrap"><small>Mere variation</small>' +
      '<input type="range" id="slider" min="0" max="100" step="10" value="' + state.slider + '" aria-label="Tilpasning af feed i procent" aria-describedby="slider-note">' +
      '<small>Mere tilpasset</small></div>' +
      '<div class="ticks" aria-hidden="true"><span>0 %</span><span>50 %</span><span>100 %</span></div>' +
      '<div id="feed-wrap">' + feedHtml(state.slider) + '</div>' +
      '<p class="muted small">Det er en simulering i dashboardet og ændrer ikke dit rigtige feed. Både TikTok og Instagram har en funktion i indstillingerne, hvor du kan nulstille dine anbefalinger og starte forfra.</p></section>' +
      '<section class="card"><h2>Hvad tæller som et signal?</h2>' +
      '<p class="muted">Det er handlinger, platforme bruger til at opbygge din interesseprofil. Tallet viser, hvor mange point handlingen giver i dashboardets estimat.</p>' +
      '<ul class="signals">' + SIGNAL_INFO.map(function (s) {
        var p = ptsFor[s[0]];
        return '<li class="t-' + s[0] + '"><span class="tag">' + esc(s[1]) + '</span><span>' + esc(s[2]) + '</span>' +
          '<span class="sig-pts">' + (p ? p + ' point' : 'Tæller ikke') + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="muted small">Pauser findes ikke i eksporterne fra TikTok og Instagram, så de tæller ikke med her, selvom platformene bruger dem.</p></section>';
  }

  /* ---------- Faner ---------- */
  function showTab(tab, focus) {
    state.tab = tab;
    ['profil', 'derfor', 'indstillinger'].forEach(function (t) {
      var sel = t === tab;
      var b = $('tab-' + t);
      b.setAttribute('aria-selected', sel);
      b.tabIndex = sel ? 0 : -1;
      $('panel-' + t).hidden = !sel;
      if (sel && focus) b.focus();
    });
  }

  function renderAll() {
    renderCounters();
    renderSummary();
    renderProfil();
    renderDerfor();
    renderIndstillinger();
  }

  /* ---------- Handlinger ---------- */
  function onAction(e) {
    var f = e.target.closest('[data-filter]');
    if (f) { state.filter = f.getAttribute('data-filter'); renderProfil(); return; }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), it = byId(id);
    if (!it) return;
    if (act === 'calc') {
      state.calc[id] = !state.calc[id];
      renderProfil();
      var cb = document.querySelector('[data-act="calc"][data-id="' + CSS.escape(id) + '"]');
      if (cb) cb.focus();
    } else if (act === 'why') {
      state.open[id] = !state.open[id];
      renderProfil();
      var nb = document.querySelector('[data-act="why"][data-id="' + CSS.escape(id) + '"]');
      if (nb) nb.focus();
    } else if (act === 'bekraeft') {
      it.status = 'bekræftet';
      renderCounters(); renderProfil();
    } else if (act === 'fjern') {
      it.removedFrom = it.status;
      it.status = 'fjernet';
      it.notice = true;
      renderAll();
      var n = document.querySelector('[data-notice="' + CSS.escape(id) + '"]');
      if (n) n.focus({ preventScroll: true });
    } else if (act === 'fortryd') {
      it.status = it.removedFrom || 'udledt';
      it.notice = false;
      renderAll();
    } else if (act === 'luk') {
      it.notice = false;
      renderProfil();
    }
  }

  async function doImport(files) {
    var status = $('import-status');
    status.className = 'status';
    status.hidden = false;
    status.textContent = 'Læser filerne i din browser...';
    $('import-knap').disabled = true;
    var res;
    try { res = await Parser.readFiles(files); }
    catch (err) {
      status.className = 'status err';
      status.textContent = 'Noget gik galt under indlæsningen: ' + err.message;
      $('import-knap').disabled = false;
      return;
    }
    $('import-knap').disabled = false;

    if (!res.records.length) {
      var broken = res.files.some(function (f) { return f.status === 'fejl'; });
      var html = res.files.some(function (f) { return /\.html?$/i.test(f.name); });
      status.className = 'status err';
      status.textContent = (broken
        ? 'Vi kunne ikke læse mindst én af filerne, og vi fandt ingen data, vi kan bruge. '
        : 'Vi fandt ingen data, vi kan bruge, i de valgte filer. ') +
        'Tjek, at du har valgt en ZIP- eller JSON-eksport fra Instagram eller TikTok' +
        (html ? ' (HTML-eksporter kan ikke bruges)' : '') + ', og prøv igen.' +
        (state.imported ? ' Din tidligere import er uændret.' : '');
      return;
    }

    var built = Interests.build(res.records);
    state.interests = built.interests;
    state.ads = built.ads;
    state.imported = true;
    state.summary = res;
    state.slider = 70;
    state.open = {};
    state.calc = {};
    state.filter = 'alle';
    status.textContent = 'Færdig. Dine data er læst i din browser.';
    renderAll();
    showTab('profil');
  }

  function init() {
    renderAll();
    showTab('profil');

    $('import-knap').addEventListener('click', function () { $('fil-input').click(); });
    $('fil-input').addEventListener('change', function (e) {
      var files = e.target.files;
      if (files && files.length) doImport(files);
      e.target.value = '';
    });

    document.querySelector('.tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (b) showTab(b.getAttribute('data-tab'));
    });
    document.querySelector('.tabs').addEventListener('keydown', function (e) {
      var order = ['profil', 'derfor', 'indstillinger'];
      var i = order.indexOf(state.tab);
      if (e.key === 'ArrowRight') { showTab(order[(i + 1) % 3], true); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { showTab(order[(i + 2) % 3], true); e.preventDefault(); }
    });

    $('panel-profil').addEventListener('click', onAction);
    $('panel-derfor').addEventListener('click', onAction);
    $('panel-indstillinger').addEventListener('input', function (e) {
      if (e.target.id !== 'slider') return;
      state.slider = Number(e.target.value);
      $('feed-wrap').innerHTML = feedHtml(state.slider);
      renderCounters();
    });

    // Til test og fejlsøgning i konsollen
    window.Dashboard = { importFiles: doImport, state: state };
  }

  init();
})();
