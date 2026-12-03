// Ersatzteillager: Bestand, Mindestbestand, Entnahme mit Anlagenbezug und Bestellliste
'use strict';
const { $, $$, esc, jetzt, vor, zeit, zahl, toast, navAktiv, anlagenListe } = WZ;

const KATEGORIEN = ['Elektrik', 'Antrieb', 'Lager und Dichtungen', 'Pneumatik', 'Sensorik', 'Verbrauchsmaterial', 'Sonstiges'];
const EINHEITEN = ['Stück', 'm', 'Satz', 'Liter', 'Packung', 'kg'];
const ART_NAME = { entnahme: 'Entnahme', zugang: 'Zugang', inventur: 'Inventur' };

function demoDaten() {
  const anlagen = [
    { id: 'A-001', name: 'Motor 1', ort: 'Halle 1' }, { id: 'A-002', name: 'Frequenzumrichter 2', ort: 'Schaltschrank 2' },
    { id: 'A-003', name: 'Pumpe 1', ort: 'Halle 1' }, { id: 'A-004', name: 'Kompressor 1', ort: 'Technikraum' },
    { id: 'A-005', name: 'Förderband 1', ort: 'Halle 2' }
  ];
  const art = (id, bezeichnung, artikelnr, hersteller, kategorie, lagerort, bestand, mindest, einheit, preis, lieferant, verwendung, bewegungen = []) =>
    ({ id, von: 'T. Hauser', erstellt: vor(60), geaendert: vor(2), geaendert_von: 'T. Hauser',
      daten: { bezeichnung, artikelnr, hersteller, kategorie, lagerort, bestand, mindest, einheit, preis, lieferant, verwendung, bewegungen } });
  const bew = (tage, a, menge, bestand, wer, anlage, grund) => ({ zeit: vor(tage, 10, 15), art: a, menge, bestand, wer, anlage, grund });
  const eintraege = [
    art(1, 'Rillenkugellager 6205-2RS', '6205-2RS1', 'SKF', 'Lager und Dichtungen', 'Regal 1, Fach B2', 1, 2, 'Stück', 9.8, 'Würth', 'Motor 1, Förderband 1',
      [bew(15, 'entnahme', 2, 1, 'T. Hauser', 'Motor 1', 'Lager B-Seite getauscht'), bew(40, 'zugang', 3, 3, 'T. Hauser', '', 'Lieferung')]),
    art(2, 'Schütz 3RT2026, 24 V DC', '3RT2026-1BB40', 'Siemens', 'Elektrik', 'Schrank E, Fach 3', 2, 1, 'Stück', 64.5, 'Conrad', 'Motor 1',
      [bew(44, 'entnahme', 1, 2, 'M. Becker', 'Motor 1', 'Schütz K1 klebte')]),
    art(3, 'Induktiver Näherungsschalter M12', 'IFS204', 'ifm', 'Sensorik', 'Schrank E, Fach 5', 4, 2, 'Stück', 38, 'ifm', 'Förderband 1'),
    art(4, 'Keilriemen SPZ 1250', 'SPZ1250', 'Optibelt', 'Antrieb', 'Regal 2, Fach A1', 0, 2, 'Stück', 12.4, 'Würth', 'Kompressor 1',
      [bew(9, 'entnahme', 2, 0, 'S. Wagner', 'Kompressor 1', 'Riemen gerissen')]),
    art(5, 'Magnetventil 5/2, G1/4, 24 V', 'VUVG-L14-M52', 'Festo', 'Pneumatik', 'Regal 3, Fach C4', 1, 1, 'Stück', 89, 'Festo', 'Förderband 1'),
    art(6, 'Feinsicherung 6,3 A träge 5x20', 'FST-6.3', 'ESKA', 'Elektrik', 'Schrank E, Fach 1', 18, 10, 'Stück', 0.4, 'Conrad', 'Allgemein'),
    art(7, 'Gleitringdichtung 22 mm', 'MG1-22', 'EagleBurgmann', 'Lager und Dichtungen', 'Regal 1, Fach B4', 1, 1, 'Stück', 46, 'Pumpen Maier', 'Pumpe 1',
      [bew(31, 'entnahme', 1, 1, 'T. Hauser', 'Pumpe 1', 'Leckage')]),
    art(8, 'Kettenspray 400 ml', 'KS-400', 'Würth', 'Verbrauchsmaterial', 'Regal 4', 5, 3, 'Stück', 7.9, 'Würth', 'Förderband 1'),
    art(9, 'Lüfter 120 mm, 24 V DC', '4214 NH', 'ebm-papst', 'Elektrik', 'Schrank E, Fach 6', 2, 1, 'Stück', 31, 'Conrad', 'Frequenzumrichter 2')
  ];
  return { eintraege, anlagen };
}

const W = WZ.erstelle({
  modul: 'lager', recht: 'anlagen', demo: demoDaten, route,
  untertitel: 'Ersatzteile finden, entnehmen und rechtzeitig nachbestellen',
  demoPruefen: (neu, alt) => { neu.bestand = alt.bestand; neu.bewegungen = alt.bewegungen; },
  demoAktion: (e, name, body, w) => {
    if (name !== 'buchung') throw new Error('Unbekannte Aktion');
    const d = e.daten, menge = Number(body.menge);
    if (!(menge >= 0) || (body.art !== 'inventur' && menge <= 0)) throw new Error('Die Menge muss größer als 0 sein');
    if (body.art === 'entnahme' && menge > d.bestand) throw new Error(`Nur noch ${zahl(d.bestand, 3)} auf Lager`);
    const neu = Math.round((body.art === 'entnahme' ? d.bestand - menge : body.art === 'zugang' ? d.bestand + menge : menge) * 1000) / 1000;
    d.bestand = neu;
    d.bewegungen = [{ zeit: jetzt(), art: body.art, menge, bestand: neu, wer: w.name(), anlage: body.anlage || '', grund: body.grund || '' }].concat(d.bewegungen || []).slice(0, 300);
    return { bestand: neu };
  }
});

const status = d => d.bestand <= 0 ? ['rot', 'Leer'] : d.bestand < d.mindest ? ['warn', 'Unter Mindestbestand'] : d.bestand === d.mindest ? ['warn', 'Mindestbestand'] : ['ok', 'Ausreichend'];
const nachbestellen = d => d.bestand <= d.mindest;
const vorschlag = d => Math.max(1, Math.ceil(d.mindest * 2 - d.bestand));
const euro = z => Number(z || 0).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

// ---------- Lagerliste ----------
let filter = { q: '', kat: '', knapp: false };
function ansichtListe() {
  navAktiv('liste');
  const alle = W.daten.eintraege;
  const knapp = alle.filter(e => nachbestellen(e.daten));
  const wert = alle.reduce((a, e) => a + (e.daten.bestand || 0) * (e.daten.preis || 0), 0);
  const q = filter.q.toLowerCase();
  const liste = alle.filter(e => {
    const d = e.daten;
    return (!q || [d.bezeichnung, d.artikelnr, d.hersteller, d.lagerort, d.verwendung].join(' ').toLowerCase().includes(q))
      && (!filter.kat || d.kategorie === filter.kat) && (!filter.knapp || nachbestellen(d));
  }).sort((a, b) => a.daten.bezeichnung.localeCompare(b.daten.bezeichnung, 'de'));
  $('#inhalt').innerHTML = `
    <div class="kpis">
      <div class="kpi"><b>${alle.length}</b><span>Artikel</span></div>
      <div class="kpi ${knapp.length ? 'faellig' : 'ok'}" id="kKnapp" style="cursor:pointer"><b>${knapp.length}</b><span>Nachbestellen</span><small>${filter.knapp ? 'Filter aktiv, klicken zum Aufheben' : 'klicken zum Filtern'}</small></div>
      <div class="kpi gesperrt"><b>${alle.filter(e => e.daten.bestand <= 0).length}</b><span>Leer</span></div>
      <div class="kpi"><b>${euro(wert)}</b><span>Lagerwert</span></div>
    </div>
    <div class="leiste-aktionen"><div class="filter">
      <input id="suche" type="search" placeholder="Teil, Artikelnummer, Lagerort oder Anlage suchen …" value="${esc(filter.q)}">
      <select id="fKat" aria-label="Kategorie"><option value="">Alle Kategorien</option>${KATEGORIEN.map(k => `<option ${k === filter.kat ? 'selected' : ''}>${k}</option>`).join('')}</select>
    </div>${W.darf('anlagen') ? '<a class="btn btn-primaer" href="#neu">+ Artikel</a>' : ''}</div>
    <div class="karte"><div class="tabelle-huelle"><table class="tabelle mobil-karten">
      <thead><tr><th>Artikel</th><th>Lagerort</th><th>Bestand</th><th>Status</th></tr></thead>
      <tbody>${liste.map(e => { const d = e.daten, s = status(d); return `<tr class="klickbar" data-id="${e.id}">
        <td><b>${esc(d.bezeichnung)}</b><span class="meta">${esc([d.hersteller, d.artikelnr].filter(Boolean).join(' · '))}${d.verwendung ? ' · für ' + esc(d.verwendung) : ''}</span></td>
        <td>${esc(d.lagerort || '–')}</td>
        <td class="zahl"><b>${zahl(d.bestand, 3)}</b> ${esc(d.einheit)}<span class="meta">min. ${zahl(d.mindest, 3)}</span></td>
        <td><span class="status ${s[0]}">${s[1]}</span></td></tr>`; }).join('') || '<tr><td colspan="4" class="leer-hinweis">Keine Artikel gefunden</td></tr>'}</tbody>
    </table></div></div>`;
  $('#suche').oninput = ev => { filter.q = ev.target.value; const p = ev.target.selectionStart; ansichtListe(); const s = $('#suche'); s.focus(); s.setSelectionRange(p, p); };
  $('#fKat').onchange = ev => { filter.kat = ev.target.value; ansichtListe(); };
  $('#kKnapp').onclick = () => { filter.knapp = !filter.knapp; ansichtListe(); };
  $$('[data-id]').forEach(tr => tr.onclick = () => { location.hash = 'artikel=' + tr.dataset.id; });
}

// ---------- Bestellliste ----------
function ansichtBestellen() {
  navAktiv('bestellen');
  const liste = W.daten.eintraege.filter(e => nachbestellen(e.daten)).sort((a, b) => (a.daten.lieferant || '').localeCompare(b.daten.lieferant || '', 'de'));
  const summe = liste.reduce((a, e) => a + vorschlag(e.daten) * (e.daten.preis || 0), 0);
  const nachLieferant = {};
  liste.forEach(e => { (nachLieferant[e.daten.lieferant || 'Ohne Lieferant'] = nachLieferant[e.daten.lieferant || 'Ohne Lieferant'] || []).push(e); });
  $('#inhalt').innerHTML = `
    <div class="leiste-aktionen"><span class="meta">Alle Artikel auf oder unter Mindestbestand. Vorschlag: auffüllen auf das Doppelte des Mindestbestands.</span>
      <div class="zeile"><button class="btn btn-linie" id="kopieren">Als Text kopieren</button><button class="btn btn-linie" id="drucken">Drucken</button></div></div>
    ${Object.entries(nachLieferant).map(([l, arts]) => `<div class="karte abschnitt"><div class="karte-kopf"><h3>${esc(l)}</h3><span class="meta">${arts.length} Position${arts.length > 1 ? 'en' : ''}</span></div>
      <div class="tabelle-huelle"><table class="tabelle"><thead><tr><th>Artikel</th><th>Artikelnr.</th><th>Bestand</th><th>Bestellen</th><th>Preis</th></tr></thead><tbody>
      ${arts.map(e => { const d = e.daten; return `<tr class="klickbar" data-id="${e.id}"><td><b>${esc(d.bezeichnung)}</b><span class="meta">${esc(d.hersteller || '')}</span></td><td class="zahl">${esc(d.artikelnr || '–')}</td>
        <td class="zahl">${zahl(d.bestand, 3)} / min. ${zahl(d.mindest, 3)}</td><td class="zahl"><b>${vorschlag(d)} ${esc(d.einheit)}</b></td><td class="zahl">${d.preis ? euro(vorschlag(d) * d.preis) : '–'}</td></tr>`; }).join('')}
      </tbody></table></div></div>`).join('') || '<div class="karte leer">Alles ausreichend auf Lager. Nichts zu bestellen.</div>'}
    ${liste.length ? `<div class="hinweis-box abschnitt">Geschätzte Summe: <b>${euro(summe)}</b> netto, nach hinterlegten Preisen.</div>` : ''}`;
  $$('[data-id]').forEach(tr => tr.onclick = () => { location.hash = 'artikel=' + tr.dataset.id; });
  $('#drucken').onclick = () => window.print();
  $('#kopieren').onclick = async () => {
    const text = Object.entries(nachLieferant).map(([l, arts]) => `${l}:\n` + arts.map(e => `- ${vorschlag(e.daten)} ${e.daten.einheit} ${e.daten.bezeichnung}${e.daten.artikelnr ? ' (' + e.daten.artikelnr + ')' : ''}`).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(text || 'Nichts zu bestellen'); toast('Bestellliste kopiert'); } catch (e) { toast('Kopieren nicht möglich', true); }
  };
}

// ---------- Artikel ----------
function ansichtArtikel(id) {
  navAktiv('liste');
  const e = W.eintrag(id);
  if (!e) { $('#inhalt').innerHTML = '<p>Artikel nicht gefunden.</p><a class="link" href="#">← Zum Lager</a>'; return; }
  const d = e.daten, s = status(d);
  const darfEntnehmen = W.darf('wartung'), darfZugang = W.darf('anlagen');
  $('#inhalt').innerHTML = `
    <p><a class="link" href="#">← Zum Lager</a></p>
    <div class="detail-raster">
      <div class="karte"><div class="karte-kopf"><h2>${esc(d.bezeichnung)}</h2><span class="status ${s[0]}">${s[1]}</span></div>
        <div class="karte-inhalt"><dl class="daten">
          <div><dt>Hersteller</dt><dd>${esc(d.hersteller || '–')}</dd></div>
          <div><dt>Artikelnummer</dt><dd>${esc(d.artikelnr || '–')}</dd></div>
          <div><dt>Kategorie</dt><dd>${esc(d.kategorie || '–')}</dd></div>
          <div><dt>Lagerort</dt><dd>${esc(d.lagerort || '–')}</dd></div>
          <div><dt>Verwendet in</dt><dd>${esc(d.verwendung || '–')}</dd></div>
          <div><dt>Lieferant</dt><dd>${esc(d.lieferant || '–')}</dd></div>
          <div><dt>Preis</dt><dd>${d.preis ? euro(d.preis) + ' je ' + esc(d.einheit) : '–'}</dd></div>
        </dl>
        ${darfZugang ? `<div class="zeile abschnitt"><a class="btn btn-linie" href="#bearbeiten=${e.id}">Bearbeiten</a>${W.darf('loeschen') ? '<button class="btn btn-linie" id="loeschen">Löschen</button>' : ''}</div>` : ''}
        <div id="loeschBereich"></div></div></div>
      <div class="karte"><div class="karte-kopf"><h3>Bestand</h3></div><div class="karte-inhalt">
        <p class="bestand">${zahl(d.bestand, 3)} <small>${esc(d.einheit)}, Mindestbestand ${zahl(d.mindest, 3)}</small></p>
        ${darfEntnehmen || darfZugang ? `<form class="formular abschnitt" id="fB">
          <div class="wahl" id="artWahl">
            ${darfEntnehmen ? '<label><input type="radio" name="art" value="entnahme" checked> Entnahme</label>' : ''}
            ${darfZugang ? `<label><input type="radio" name="art" value="zugang" ${darfEntnehmen ? '' : 'checked'}> Zugang</label><label><input type="radio" name="art" value="inventur"> Inventur</label>` : ''}
          </div>
          <div class="zwei"><label id="mengeLabel">Menge<input name="menge" type="number" min="0" step="any" required value="1"></label>
            <label id="anlageLabel">Für Anlage<input name="anlage" list="anlagenListe" maxlength="120" placeholder="optional"></label></div>
          ${anlagenListe('anlagenListe', W.daten.anlagen)}
          <label>Grund<input name="grund" maxlength="200" placeholder="z. B. Lager getauscht, Lieferung, Zählung"></label>
          <div><button class="btn btn-primaer" id="btnB">Buchen</button></div>
        </form>` : '<p class="meta">Zum Buchen fehlt dir die Berechtigung.</p>'}
      </div></div>
    </div>
    <div class="karte abschnitt"><div class="karte-kopf"><h3>Bewegungen</h3><span class="meta">die letzten 300</span></div>
      <div class="tabelle-huelle"><table class="tabelle mobil-karten"><thead><tr><th>Zeit</th><th>Art</th><th>Menge</th><th>Bestand danach</th><th>Anlage, Grund</th><th>Wer</th></tr></thead><tbody>
      ${(d.bewegungen || []).map(b => `<tr><td class="zahl">${zeit(b.zeit)}</td><td>${ART_NAME[b.art]}</td><td class="zahl">${b.art === 'entnahme' ? '−' : b.art === 'zugang' ? '+' : '='}${zahl(b.menge, 3)}</td><td class="zahl">${zahl(b.bestand, 3)}</td>
        <td>${esc([b.anlage, b.grund].filter(Boolean).join(': ') || '–')}</td><td>${esc(b.wer)}</td></tr>`).join('') || '<tr><td colspan="6" class="leer-hinweis">Noch keine Bewegungen</td></tr>'}
      </tbody></table></div></div>`;
  const f = $('#fB');
  if (f) {
    const art = () => (f.querySelector('input[name=art]:checked') || {}).value;
    const anpassen = () => {
      const a = art();
      $('#mengeLabel').firstChild.textContent = a === 'inventur' ? 'Gezählter Bestand' : 'Menge';
      $('#anlageLabel').hidden = a !== 'entnahme';
      $('#btnB').textContent = a === 'entnahme' ? 'Entnehmen' : a === 'zugang' ? 'Zugang buchen' : 'Bestand setzen';
    };
    f.onchange = anpassen; anpassen();
    f.onsubmit = ev => {
      ev.preventDefault();
      const menge = Number(String(f.menge.value).replace(',', '.'));
      if (!Number.isFinite(menge) || menge < 0) { toast('Bitte eine gültige Menge eingeben', true); return; }
      W.ausfuehren(() => W.aktion(e.id, 'buchung', { art: art(), menge, anlage: art() === 'entnahme' ? f.anlage.value.trim() : '', grund: f.grund.value.trim() }),
        r => `Gebucht. Neuer Bestand: ${zahl(r.bestand, 3)} ${d.einheit}${r.bestand <= d.mindest ? '. Bitte nachbestellen.' : ''}`);
    };
  }
  if ($('#loeschen')) $('#loeschen').onclick = () => {
    $('#loeschBereich').innerHTML = `<div class="hinweis-box rot abschnitt">Artikel samt Bewegungen wirklich löschen?
      <div class="zeile" style="margin-top:10px"><button class="btn btn-rot" id="ja">Ja, löschen</button><button class="btn btn-linie" id="nein">Abbrechen</button></div></div>`;
    $('#nein').onclick = () => { $('#loeschBereich').innerHTML = ''; };
    $('#ja').onclick = () => W.ausfuehren(() => W.loeschen(e.id), 'Artikel gelöscht', '#');
  };
}

function ansichtFormular(id) {
  navAktiv(id ? 'liste' : 'neu');
  if (!W.darf('anlagen')) { $('#inhalt').innerHTML = '<p class="meta">Zum Anlegen fehlt dir das Recht „Anlagen und Geräte anlegen“.</p>'; return; }
  const e = id ? W.eintrag(id) : null;
  if (id && !e) { $('#inhalt').innerHTML = '<p>Artikel nicht gefunden.</p>'; return; }
  const d = e ? e.daten : { bezeichnung: '', artikelnr: '', hersteller: '', kategorie: '', lagerort: '', mindest: 1, einheit: 'Stück', preis: '', lieferant: '', verwendung: '' };
  $('#inhalt').innerHTML = `
    <p><a class="link" href="${e ? '#artikel=' + e.id : '#'}">← Zurück</a></p>
    <div class="karte"><div class="karte-kopf"><h2>${e ? 'Artikel bearbeiten' : 'Neuer Artikel'}</h2></div>
    <form class="karte-inhalt formular" id="fA" autocomplete="off">
      <label>Bezeichnung<input name="bezeichnung" required maxlength="120" value="${esc(d.bezeichnung)}" placeholder="z. B. Rillenkugellager 6205-2RS"></label>
      <div class="drei">
        <label>Hersteller<input name="hersteller" maxlength="80" value="${esc(d.hersteller)}"></label>
        <label>Artikelnummer<input name="artikelnr" maxlength="80" value="${esc(d.artikelnr)}"></label>
        <label>Kategorie<select name="kategorie">${KATEGORIEN.map(k => `<option ${k === d.kategorie ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      </div>
      <div class="drei">
        <label>Lagerort<input name="lagerort" maxlength="80" value="${esc(d.lagerort)}" placeholder="z. B. Regal 1, Fach B2"></label>
        <label>Mindestbestand<input name="mindest" type="number" min="0" step="any" required value="${esc(d.mindest)}"></label>
        <label>Einheit<select name="einheit">${EINHEITEN.map(k => `<option ${k === d.einheit ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      </div>
      <div class="drei">
        <label>Preis je Einheit (€, netto)<input name="preis" type="number" min="0" step="0.01" value="${esc(d.preis)}"></label>
        <label>Lieferant<input name="lieferant" maxlength="80" value="${esc(d.lieferant)}"></label>
        <label>Verwendet in (Anlagen)<input name="verwendung" maxlength="200" value="${esc(d.verwendung)}" placeholder="z. B. Motor 1, Förderband 1"></label>
      </div>
      ${e ? '' : '<p class="meta">Der Anfangsbestand wird nach dem Speichern als Zugang gebucht.</p><label>Anfangsbestand<input name="anfang" type="number" min="0" step="any" value="0"></label>'}
      <div><button class="btn btn-primaer">${e ? 'Speichern' : 'Artikel anlegen'}</button></div>
    </form></div>`;
  $('#fA').onsubmit = ev => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(ev.target));
    const daten = { bezeichnung: f.bezeichnung.trim(), hersteller: f.hersteller.trim(), artikelnr: f.artikelnr.trim(), kategorie: f.kategorie, lagerort: f.lagerort.trim(),
      mindest: Math.max(0, Number(f.mindest) || 0), einheit: f.einheit, preis: f.preis === '' ? '' : Math.max(0, Number(f.preis) || 0), lieferant: f.lieferant.trim(), verwendung: f.verwendung.trim() };
    // Bestand und Bewegungen nicht mitschicken: die ändert nur der Server über Buchungen (und der Verlauf wäre für eine Anfrage zu groß)
    const anfang = Number(f.anfang) || 0;
    W.ausfuehren(async () => {
      if (e) { await W.aendern(e.id, daten); return e.id; }
      const neueId = await W.neu(daten);
      if (anfang > 0) { if (W.modus === 'demo') await W.laden(); await W.aktion(neueId, 'buchung', { art: 'zugang', menge: anfang, grund: 'Anfangsbestand' }); }
      return neueId;
    }, e ? 'Gespeichert' : 'Artikel angelegt', neueId => '#artikel=' + neueId);
  };
}

function route() {
  if (!W.modus) {
    navAktiv('');
    W.startseite(`<p class="kennung">Modul WZ-09</p><h2>Das Ersatzteil ist da, wenn es gebraucht wird</h2>
      <p>Jedes Teil mit Lagerort, Mindestbestand und den Anlagen, in denen es steckt. Bei der Entnahme wird die Anlage mitgebucht. Was knapp wird, landet automatisch auf der Bestellliste, sortiert nach Lieferant.</p>
      <ul><li>Suche nach Teil, Artikelnummer, Lagerort oder Anlage</li><li>Entnahme, Zugang und Inventur mit Verlauf</li><li>Bestellliste mit Mengenvorschlag und Summe</li><li>Lagerwert auf einen Blick</li></ul>`);
    return;
  }
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'neu') ansichtFormular(null);
  else if (h === 'bestellen') ansichtBestellen();
  else if (h.startsWith('artikel=')) ansichtArtikel(h.slice(8));
  else if (h.startsWith('bearbeiten=')) ansichtFormular(h.slice(11));
  else ansichtListe();
  window.scrollTo(0, 0);
}
W.start();
