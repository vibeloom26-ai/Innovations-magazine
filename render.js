// Turns content.json into the magazine's pages. Used by index.html (the magazine) and editor.html (the editor).
// Every value from the content file is text: it is escaped here, never treated as code.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Pictures are either a file (src) or a part cut from the cover (crop = "x y width height")
  const pic = (im, cls = 'pic', more = '') => !im ? '' : im.crop
    ? `<figure class="${cls}" data-crop="${esc(im.crop)}" aria-label="${esc(im.alt)}"${more}></figure>`
    : `<figure class="${cls}"${more}><img src="${esc(im.src)}" alt="${esc(im.alt)}" style="display:block;width:100%;height:100%;object-fit:cover"></figure>`;
  const thumb = im => !im ? '<div></div>' : im.crop ? `<div class="pic" data-crop="${esc(im.crop)}"></div>`
    : `<div style="aspect-ratio:104/66;background:#eee url('${esc(im.src)}') 50% 50%/cover"></div>`;
  // data-k: where this text lives in content.json, so the editor can change it right on the page
  const K = k => k ? ` data-k="${esc(k)}"` : '';
  const paras = (list, k) => (list || []).map((p, i) => `<p${K(k && k + '.' + i)}>${esc(p)}</p>`).join('');
  const word = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

  function project(P, n) {
    const k = 'projects.' + n + '.';
    const head = P.image?.src && !P.image.crop
      ? `<button class="zoom bleed top" aria-label="Enlarge: ${esc(P.title)} picture"><img src="${esc(P.image.src)}" alt="${esc(P.image.alt)}"></button>`
      : pic(P.image, 'pic bleed');
    const F = P.figures;
    const figs = F && (F.idea?.src || F.flow?.src) ? `
  <div class="figs" data-top="${P.pages || 2}"><h3>${esc(F.heading || 'From Imagination to Implementation')}</h3>
    ${F.idea?.src ? `<p class="step">${esc(F.idea.label || 'Imagination')}</p><button class="zoom" aria-label="Enlarge: ${esc(F.idea.label || 'Imagination')}"><img src="${esc(F.idea.src)}" alt="${esc(F.idea.alt)}"></button>` : ''}</div>
  <div class="infig" data-top="${P.pages || 2}">${F.flow?.src ? `${F.flow.label === '' ? '' : `<p class="step"><span aria-hidden="true">\u2193</span> ${esc(F.flow.label || 'Implementation')}</p>`}<button class="zoom flowimg" aria-label="Enlarge: ${esc(F.flow.label || 'Implementation')}"><img src="${esc(F.flow.src)}" alt="${esc(F.flow.alt)}"></button>` : ''}
    ${F.caption ? `<p class="cap">${esc(F.caption)}</p>` : ''}</div>` : '';
    // The author goes in the Contact box at the end, not in the title block
    const end = [[/,| and /.test(P.authors || '') ? 'Authors' : 'Author', P.authors, k + 'authors'], ...(P.end || []).map((r, j) => [r[0], r[1], k + 'end.' + j + '.1'])].filter(r => r[0] && r[1]);
    return `
<article class="project" id="${esc(P.id)}" data-pages="${P.pages === 4 ? 4 : 2}"${P.sample ? '' : ' data-real'}${(al => al === 'left' || al === 'justify' ? ` data-align="${al}"` : '')(P.align || P.locked?.bodyAlign)}${P.locked ? ` data-locked=""${+P.locked.textSize ? ` data-size="${+P.locked.textSize}"` : ''}` : ''}>
  <header>${head}
  <span class="dep"${K(k + 'department')}>${esc(P.department)}</span><h2${K(k + 'title')}>${esc(P.title)}</h2><p class="dek"${K(k + 'subtitle')}>${esc(P.subtitle)}</p></header>${figs}
  ${(P.sections || []).map((s, j) => `<h3${K(k + 'sections.' + j + '.heading')}>${esc(s.heading)}</h3>${paras(s.paragraphs, k + 'sections.' + j + '.paragraphs')}`).join('\n  ')}
  ${end.length ? `<div class="end contact-end"><h3>Contact</h3><dl>${end.map(r => `<dt>${esc(r[0])}</dt><dd${K(r[2])}>${esc(r[1])}</dd>`).join('')}</dl></div>` : ''}
</article>`;
  }

  function leader(L, n) {
    const k = 'leaders.' + n + '.';
    return `
<section class="lead" id="${esc(L.id)}" data-real>
  <div class="band"><p>With sincere thanks to our<br><b>${esc(L.label)}</b></p><p class="dek quote">\u201c<span${K(k + 'quote')}>${esc(L.quote)}</span>\u201d</p><img src="${esc(L.image)}" alt="Portrait of ${esc(L.name)}"></div>
  <h2${K(k + 'name')}>${esc(L.name)}</h2><p class="role">${esc(L.role)}<br>${esc(L.affiliation)}</p>
  <div class="thanks">${paras(L.paragraphs, k + 'paragraphs')}<p class="sign">With gratitude,<br><b>${esc(L.signoff)}</b></p></div>
</section>`;
  }

  function render(C) {
    const I = C.issue || {}, logoAlt = esc(`${I.university}, ${I.universityLine}`);
    const W = C.welcome || {}, T = C.contents || {}, S = C.submit || {}, B = C.back || {};
    const leaders = C.leaders || [], projects = C.projects || [];
    const toc = [];
    if (leaders.length) toc.push([leaders[0].id, T.leadersEntry?.title, T.leadersEntry?.line, thumb(T.leadersEntry?.crop ? { crop: T.leadersEntry.crop } : null)]);
    projects.forEach(P => toc.push([P.id, P.title, P.contentsLine || P.subtitle, thumb(P.image)]));
    toc.push(['submit', S.title, S.tocLine || 'What to include for the next issue', thumb({ crop: '690 640 330 210' })]);
    return `
<section class="cover" data-plain aria-label="Front cover: ${esc(I.name)}, ${esc(I.date)}. Click to open."><div class="sheet"><img class="logo" src="${esc(I.logo)}" alt="${logoAlt}"></div></section>
${leaders.map((L, n) => leader(L, n)).join('')}
<section id="welcome">
  ${pic(W.image, 'pic bleed')}
  <h2${K('welcome.title')}>${esc(W.title)}</h2>
  <p class="dek"${K('welcome.intro')}>${esc(W.intro)}</p>
  <div class="cols">${paras(W.paragraphs, 'welcome.paragraphs')}</div>
  <dl class="end">${(W.credits || []).map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
</section>
<section id="contents" data-real><h2>${esc(T.title || 'In this issue')}</h2><ol class="toc">${toc.map(([id, t, d, th]) => `<li><a href="#" data-ref="${esc(id)}"><strong></strong><div><h3>${esc(t)}</h3><span>${esc(d)}</span></div>${th}</a></li>`).join('')}</ol></section>
${projects.map((P, n) => project(P, n)).join('')}
<section id="submit" data-real><h2${K('submit.title')}>${esc(S.title)}</h2><p class="dek"${K('submit.intro')}>${esc(S.intro)}</p>
  <ul class="ask">${(S.items || []).map(r => `<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul>
  <div class="contact bleed"><h3>${esc(S.contactTitle)}</h3><p${K('submit.contactText')}>${esc(S.contactText)}</p></div></section>
<section class="back" data-plain><img class="logo" src="${esc(I.logo)}" alt="${logoAlt}"><p class="mark">${esc(I.name).toUpperCase().replace(/O/, '<i>O</i>')}</p><p>${esc(I.tagline)}</p><p class="dek">${esc(I.motto)}</p>
  <div class="low">${pic(B.image)}<div class="contact"><p class="dek">${esc(I.university)}</p><p>${esc(I.universityLine)}<br>${esc(I.website)}</p></div></div></section>`;
  }
  window.Magazine = { render, esc, word };
})();
