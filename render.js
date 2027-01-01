// Turns content.json into the magazine's pages. Used by index.html (the magazine) and editor.html (the editor).
// Every value from the content file is text: it is escaped here, never treated as code.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Pictures are either a file (src) or a part cut from the cover (crop = "x y width height")
  const pic = (im, cls = 'pic', more = '') => !im ? '' : im.crop
    ? `<figure class="${cls}" data-crop="${esc(im.crop)}" aria-label="${esc(im.alt)}"${more}></figure>`
    : `<figure class="${cls}"${more}><img src="${esc(im.src)}" alt="${esc(im.alt)}" style="display:block;width:100%;height:100%;object-fit:cover"></figure>`;
  const thumb = im => !im ? '<div class="nopic"></div>' : im.crop ? `<div class="pic" data-crop="${esc(im.crop)}"></div>`
    : `<div style="aspect-ratio:104/66;background:#eee url('${esc(im.src)}') 50% 50%/cover"></div>`;
  // data-k: where this text lives in content.json, so the editor can change it right on the page
  const K = k => k ? ` data-k="${esc(k)}"` : '';
  // Light formatting inside paragraphs: **bold**, *italic*, __underline__, and an optional [center] / [left] / [right] / [justify] at the start
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/(^|[^*])\*([^*\s](?:[^*]*?[^*\s])?)\*(?!\*)/g, '$1<i>$2</i>');
  // A student's name line at the end of an article ("[right]*Name, 1st Year, B.Tech*") is drawn as a highlighted byline
  const byline = (p, k) => { const m = String(p ?? '').match(/^\[right\]\s*\*([^*,]+?),\s*([^*]+)\*\s*$/); return m ? `<p class="byline"${K(k)}><b>${esc(m[1].trim())}</b><span>${esc(m[2].trim())}</span></p>` : null; };
  const para = (p, k) => { const b = byline(p, k); if (b) return b; const m = String(p ?? '').match(/^\[(left|center|right|justify)\]\s*/); return `<p${K(k)}${m ? ` style="text-align:${m[1]}"` : ''}>${inline(m ? String(p).slice(m[0].length) : p)}</p>`; };
  // A picture's own size (set by dragging its corner in the editor): a share of the available width, proportions kept
  const sz = im => im && +im.tall > 0 ? ` style="width:100%;max-height:none;height:${+im.tall}px;object-fit:cover"` : im && +im.size > 0 ? ` style="width:${Math.max(10, Math.min(100, +im.size))}%;max-height:none;height:auto"` : '';
  const paras = (list, k) => (list || []).map((p, i) => para(p, k && k + '.' + i)).join('');
  const word = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;

  function project(P, n) {
    const k = 'projects.' + n + '.';
    const head = P.image?.side ? '' : P.image?.src && !P.image.crop
      ? `<button class="zoom bleed top" data-img="${k}image" aria-label="Enlarge: ${esc(P.title)} picture"><img src="${esc(P.image.src)}" alt="${esc(P.image.alt)}"${sz(P.image)}></button>${P.image.caption ? `<p class="cap topcap">${esc(P.image.caption)}</p>` : ''}`
      : pic(P.image, 'pic bleed', ` data-img="${k}image"`);
    const F = P.figures;
    // A figure placed inside the text (after a given section), at column width, with its caption: as in the author's document
    const inl = F?.flow?.src && Number.isInteger(F.flow.after) ? F.flow : null;
    const inlineFig = inl ? `<figure class="colfig"><button class="zoom" data-img="${k}figures.flow" aria-label="Enlarge: ${esc(inl.caption || 'figure')}"><img src="${esc(inl.src)}" alt="${esc(inl.alt)}"${sz(inl)}></button>${inl.caption ? `<figcaption class="cap">${esc(inl.caption)}</figcaption>` : ''}</figure>` : '';
    // A two-page article with two figures shows them side by side, each with its caption
    const cell = (f, slot) => `<div class="cell"><button class="zoom" data-img="${k}figures.${slot}" aria-label="Enlarge: ${esc(f.caption || f.label || 'figure')}"><img src="${esc(f.src)}" alt="${esc(f.alt)}"${sz(f)}></button>${f.caption ? `<p class="cap">${esc(f.caption)}</p>` : ''}</div>`;
    const row = P.pages === 2 && F?.idea?.src && F?.flow?.src ? `
  <div class="figrow" data-top="2">${F.heading ? `<h3>${esc(F.heading)}</h3>` : ''}<div class="cells">${cell(F.idea, 'idea')}${cell(F.flow, 'flow')}</div>${F.caption ? `<p class="cap">${esc(F.caption)}</p>` : ''}</div>` : '';
    const Fe = F && { ...F, idea: Number.isInteger(F.idea?.after) ? null : F.idea, flow: Number.isInteger(F.flow?.after) ? null : F.flow };
    const figs = row ? row : Fe && (Fe.idea?.src || Fe.flow?.src) ? `
  <div class="figs" data-top="${P.pages === 'free' ? 'end' : P.pages || 2}">${Fe.heading === '' ? '' : `<h3>${esc(Fe.heading || 'From Imagination to Implementation')}</h3>`}
    ${Fe.idea?.src ? `${Fe.idea.label === '' ? '' : `<p class="step">${esc(Fe.idea.label || 'Imagination')}</p>`}<button class="zoom" data-img="${k}figures.idea" aria-label="Enlarge: ${esc(Fe.idea.label || 'Imagination')}"><img src="${esc(Fe.idea.src)}" alt="${esc(Fe.idea.alt)}"${sz(Fe.idea)}></button>${Fe.idea.caption ? `<p class="cap">${esc(Fe.idea.caption)}</p>` : ''}` : ''}</div>
  <div class="infig${Fe.flow?.wide ? ' wide' : ''}" data-top="${P.pages === 'free' ? 'end' : P.pages || 2}">${Fe.flow?.src ? `${Fe.flow.label === '' ? '' : `<p class="step"><span aria-hidden="true">\u2193</span> ${esc(Fe.flow.label || 'Implementation')}</p>`}<button class="zoom flowimg" data-img="${k}figures.flow" aria-label="Enlarge: ${esc(Fe.flow.label || 'Implementation')}"><img src="${esc(Fe.flow.src)}" alt="${esc(Fe.flow.alt)}"${sz(Fe.flow)}></button>${Fe.flow.caption ? `<p class="cap">${esc(Fe.flow.caption)}</p>` : ''}` : ''}
    ${Fe.caption ? `<p class="cap">${esc(Fe.caption)}</p>` : ''}</div>` : '';
    // The author goes in the Contact box at the end, not in the title block
    const end = [[/,| and /.test(P.authors || '') ? 'Innovators' : 'Innovator', P.authors, k + 'authors'], ...(P.end || []).map((r, j) => [r[0], r[1], k + 'end.' + j + '.1']).filter(r => /\S+@\S+\.\S+/.test(r[1] || '')).map(r => ['Email', r[1], r[2]])].filter(r => r[0] && r[1]);
    if (!end.some(r => r[0] === 'Email')) end.push(['Email', '', k + 'end.' + (P.end || []).length + '.1']);   // no email yet: the line stays, blank, ready to be filled in   // the Contact box shows only the innovators and their email addresses
    return `
<article class="project" id="${esc(P.id)}" data-pages="${P.pages === 4 ? 4 : P.pages === 'free' ? 'free' : 2}"${P.sample ? '' : ' data-real'}${(al => al === 'left' || al === 'justify' ? ` data-align="${al}"` : '')(P.align || P.locked?.bodyAlign)}${P.locked ? ` data-locked=""${+P.locked.textSize ? ` data-size="${+P.locked.textSize}"` : ''}` : ''}>
  <header>
  <h2><span${K(k + 'title')}>${esc(P.title)}</span>${P.department && String(P.title || '').trim().split(/\s+/).length <= 3 && !String(P.title).toLowerCase().includes(String(P.department).toLowerCase()) ? `<span class="depj"> – <span${K(k + 'department')}>${esc(P.department)}</span></span>` : ''}</h2><p class="dek"${K(k + 'subtitle')}>${esc(P.subtitle)}</p>${head}</header>${figs}
  ${P.image?.src && P.image.side ? `<figure class="colfig sidepic"><button class="zoom" data-img="${k}image" aria-label="Enlarge: ${esc(P.title)} picture"><img src="${esc(P.image.src)}" alt="${esc(P.image.alt || '')}"${sz(P.image)}></button></figure>` : ''}${(P.sections || []).map((s, j) => `${s.heading ? `<h3${s.kind === 'article' ? ' class="art"' : ''}${K(k + 'sections.' + j + '.heading')}>${esc(s.heading)}</h3>` : ''}${paras(s.paragraphs, k + 'sections.' + j + '.paragraphs')}${['idea', 'flow'].map(sl => { const f = F?.[sl]; return f?.src && f.after === j ? `<figure class="colfig"><button class="zoom" data-img="${k}figures.${sl}" aria-label="Enlarge: ${esc(f.caption || f.label || 'figure')}"><img src="${esc(f.src)}" alt="${esc(f.alt || '')}"${sz(f)}></button>${f.caption ? `<figcaption class="cap">${esc(f.caption)}</figcaption>` : ''}</figure>` : '' }).join('')}`).join('\n  ')}
  ${end.length ? `<div class="end contact-end"><h3>Contact</h3><dl>${end.map(r => `<dt>${esc(r[0])}</dt><dd${K(r[2])}>${r[0] === 'Email' ? esc(r[1]).replace('@', '@<wbr>') : esc(r[1])}</dd>`).join('')}</dl></div>` : ''}
</article>`;
  }

  // A full message (Chancellor, Vice-Chancellor) or the Preface: heading, portrait, the text in two columns, signed at the end
  function message(M, k, id, portrait) {
    return `
<section class="lead msg${portrait ? '' : ' preface'}" id="${esc(id)}" data-real>
  <div class="mhead">${portrait ? `<img src="${esc(M.image)}" data-img="${k}image" alt="Portrait of ${esc(M.name)}">` : ''}<div><p class="kicker"${K(k + 'kicker')}>${esc(M.kicker)}</p>${portrait ? `<h2${K(k + 'name')}>${esc(M.name)}</h2><p class="mrole">${esc(M.role)}<br>${esc(M.affiliation)}</p>` : `<h2${K(k + 'title')}>${esc(M.title)}</h2>`}</div></div>
  <div class="mtext">${paras(M.paragraphs, k + 'paragraphs')}${M.noSign ? '' : `<p class="sign"><b>${esc(portrait ? M.name : M.signoff)}</b>${portrait ? `<br>${esc(M.role)}` : ''}</p>`}</div>
</section>`;
  }
  function leader(L, n) {
    const k = 'leaders.' + n + '.';
    if (L.kicker) return message(L, k, L.id, true);
    return `
<section class="lead" id="${esc(L.id)}" data-real>
  <div class="band"><p>With sincere thanks to our<br><b>${esc(L.label)}</b></p><p class="dek quote">\u201c<span${K(k + 'quote')}>${esc(L.quote)}</span>\u201d</p><img src="${esc(L.image)}" data-img="${k}image" alt="Portrait of ${esc(L.name)}"></div>
  <h2${K(k + 'name')}>${esc(L.name)}</h2><p class="role">${esc(L.role)}<br>${esc(L.affiliation)}</p>
  <div class="thanks">${paras(L.paragraphs, k + 'paragraphs')}<p class="sign">With gratitude,<br><b>${esc(L.signoff)}</b></p></div>
</section>`;
  }

  function render(C) {
    const I = C.issue || {}, logoAlt = esc(`${I.university}, ${I.universityLine}`);

  // Advisory and Editorial Board page: tables like the Word template; empty cells are left blank to fill in
  const board = (B) => `<section id="board" class="board" data-real>
  <p class="kicker"${K('board.kicker')}>${esc(B.kicker || '')}</p><h2${K('board.title')}>${esc(B.title || 'Advisory and Editorial Board')}</h2>
  ${B.about ? `<p class="about"${K('board.about')}>${esc(B.about)}</p>` : ''}
  ${(B.groups || []).map((g, n) => `<h3${K('board.groups.' + n + '.title')}>${esc(g.title)}</h3><table><thead><tr>${(g.cols || []).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${(g.rows || []).map((r, j) => `<tr>${(g.cols || []).map((c, x) => `<td${K('board.groups.' + n + '.rows.' + j + '.' + x)}>${esc(r[x] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}
  ${B.office ? `<div class="office"><h3>Editorial Office</h3><dl>${B.office.map((r, j) => `<dt>${esc(r[0])}</dt><dd${K('board.office.' + j + '.1')}>${esc(r[1] || '')}</dd>`).join('')}</dl></div>` : ''}
</section>`;
    const W = C.welcome || {}, T = C.contents || {}, S = C.submit || {}, B = C.back || {};
  // The editorial panel: a side column of names joined to a band along the bottom (on the contents page, or on its own page)
  const grpHTML = (g, n) => `<div class="grp${g.wide ? ' wide' : ''}"><h4${K('contents.side.' + n + '.role')}>${esc(g.role)}</h4>${g.wide ? `<div class="nms"${g.cols ? ` style="grid-template-columns:repeat(${+g.cols},auto)!important"` : ''}>` : ''}${(g.names || []).map((nm, j) => `<p${K('contents.side.' + n + '.names.' + j)}>${esc(nm)}</p>`).join('')}${g.wide ? '</div>' : ''}${g.note ? `<small${K('contents.side.' + n + '.note')}>${esc(g.note)}</small>` : ''}${g.wide ? '' : `<span class="namebtns"><button type="button" class="addname" data-grp="${n}" title="Add a name line">+ name</button><button type="button" class="delname" data-grp="${n}" title="Remove the last name line">− name</button></span>`}</div>`;
  const panelSide = T.side ? `<aside class="side">${(T.side || []).map((g, n) => g.wide ? '' : grpHTML(g, n)).filter(Boolean).join('<i class="orn"></i>')}${T.sideNote ? `<p class="snote"${K('contents.sideNote')}>${esc(T.sideNote)}</p>` : ''}</aside>` : '';
  const panelBand = T.publisher ? `<div class="pubband">${(T.side || []).map((g, n) => g.wide ? grpHTML(g, n) : '').join('')}${[['by', 'Published by'], ['email', 'For feedback'], ['website', 'Website']].map(([f, l]) => `<p class="f"><b>${l}</b><span${K('contents.publisher.' + f)}>${f === 'email' ? esc(T.publisher[f] || '').replace('@', '@<wbr>') : esc(T.publisher[f] || '')}</span></p>`).join('')}</div>` : '';
  const masthead = T.panel === 'page' ? `<section id="masthead" class="spread mast" data-real><div class="sp">${panelSide}<div class="main mfill">${T.panelTitle ? `<h3 class="ptitle"${K('contents.panelTitle')}>${esc(T.panelTitle)}</h3>` : ''}${(T.panelText || []).map((x, n) => `<p${K('contents.panelText.' + n)}>${esc(x)}</p>`).join('')}${T.panelNote ? `<div class="pnote"><h4${K('contents.panelNote.title')}>${esc(T.panelNote.title || '')}</h4><p${K('contents.panelNote.text')}>${esc(T.panelNote.text || '')}</p></div>` : ''}</div>${panelBand}</div></section>` : '';
    const leaders = C.leaders || [], projects = C.projects || [];
    const toc = [];
    const msgs = leaders.some(L => L.kicker);
    const by = {}, num = {};
    if (leaders.length) by[leaders[0].id] = leaders[0].name || '';
    projects.forEach((P, n) => { by[P.id] = P.authors || ''; num[P.id] = n + 1 });
    if (leaders.length) toc.push([leaders[0].id, msgs ? (leaders.length > 1 ? 'Messages' : (leaders[0].tocTitle || 'Message from the Chancellor')) : T.leadersEntry?.title, msgs ? (leaders.length > 1 ? 'From our Chancellor and Vice-Chancellor' : (leaders[0].name || '')) : T.leadersEntry?.line, thumb(T.leadersEntry?.crop ? { crop: T.leadersEntry.crop } : null)]);
    if (C.preface) toc.push(['preface', C.preface.kicker || 'Preface', C.preface.title || '', thumb({ src: C.preface.thumb || 'images/preface-thumb.jpg' })]);
    projects.forEach(P => toc.push([P.id, P.title, P.contentsLine || P.subtitle, thumb(P.image)]));
    toc.push(['submit', S.title, S.tocLine || 'What to include for the next issue', thumb({ crop: '690 640 330 210' })]);
    const essayHTML = () => `<section id="essay" class="essaypg" data-real>${C.essay.kicker ? `<p class="kicker"${K('essay.kicker')}>${esc(C.essay.kicker)}</p>` : ''}<h2${K('essay.title')}>${esc(C.essay.title || '')}</h2><div class="cols">${(C.essay.paragraphs || []).map((t, n) => (C.essay.image && n === (C.essay.imageAfter ?? 2) ? `<figure class="eimg"><img src="${esc(C.essay.image)}" alt=""${K('essay.image')}></figure>` : '') + `<p${K('essay.paragraphs.' + n)}>${esc(t)}</p>`).join('')}</div></section>`;
    const aboutHTML = () => `<section id="about" class="about-pg" data-real>${(() => { const A = C.aboutPage; return `${A.kicker ? `<p class="kicker"${K('aboutPage.kicker')}>${esc(A.kicker)}</p>` : ''}${A.title ? `<h2${K('aboutPage.title')}>${esc(A.title)}</h2>` : ''}${A.motto ? `<p class="motto"${K('aboutPage.motto')}>${esc(A.motto)}</p>` : ''}${A.gallery ? `<div class="gallery${A.gallery.length === 1 ? ' one' : ''}">${A.gallery.map((x, n) => `<img src="${esc(x)}" alt=""${K('aboutPage.gallery.' + n)}>`).join('')}</div>${A.ringText ? `<p class="gcap"${K('aboutPage.ringText')}>${esc(A.ringText)}</p>` : ''}` : ''}${!A.gallery && A.hero ? `<div class="hero"><div class="ring${A.heroSmall?.length ? ' pie' : ''}">${A.heroSmall?.length ? `<div class="slices"><img class="w0" src="${esc(A.hero)}" alt=""${K('aboutPage.hero')}>${A.heroSmall.slice(0, 2).map((x, n) => `<img class="w${n + 1}" src="${esc(x)}" alt=""${K('aboutPage.heroSmall.' + n)}>`).join('')}<svg viewBox="0 0 100 100" class="cuts"><line x1="50" y1="50" x2="50" y2="100"/><line x1="50" y1="50" x2="6.7" y2="25"/><line x1="50" y1="50" x2="93.3" y2="25"/></svg></div>` : `<img src="${esc(A.hero)}" alt=""${K('aboutPage.hero')}>`}${A.ringText ? `<svg viewBox="0 0 400 400" aria-label="${esc(A.ringText)}"><defs><path id="ringpath" d="M200,200 m-176,0 a176,176 0 1,1 352,0 a176,176 0 1,1 -352,0"/></defs><text><textPath href="#ringpath" textLength="1100" lengthAdjust="spacing">${esc(A.ringText)}</textPath></text></svg>` : ''}</div></div>` : ''}${A.circles ? `<div class="circles">${A.circles.map((c, n) => `<figure class="cq${n % 2 ? ' r' : ''}"><img src="${esc(c.img)}" alt="" style="object-position:${esc(c.pos || '50% 50%')}"${K('aboutPage.circles.' + n + '.img')}><blockquote><p${K('aboutPage.circles.' + n + '.quote')}>${esc(c.quote || '')}</p>${c.by ? `<cite${K('aboutPage.circles.' + n + '.by')}>${esc(c.by)}</cite>` : ''}</blockquote></figure>`).join('')}</div>` : ''}${(A.sections || []).map((x, n) => `<h3${K('aboutPage.sections.' + n + '.title')}>${esc(x.title || '')}</h3>${(x.paragraphs || []).map((t, j) => `<p${K('aboutPage.sections.' + n + '.paragraphs.' + j)}>${esc(t)}</p>`).join('')}${x.points ? `<ul>${x.points.map((t, j) => `<li${K('aboutPage.sections.' + n + '.points.' + j)}>${esc(t)}</li>`).join('')}</ul>` : ''}`).join('')}${A.note ? `<div class="pnote"><h4${K('aboutPage.note.title')}>${esc(A.note.title || '')}</h4><p${K('aboutPage.note.text')}>${esc(A.note.text || '')}</p></div>` : ''}` })()}</section>`;
    return `
<section class="cover" data-plain aria-label="Front cover: ${esc(I.name)}, ${esc(I.date)}. Click to open."><img class="fullpage" src="${esc(I.frontPage || 'images/front-cover-2027.jpg')}" alt="Front cover of ${esc(I.name)}, ${esc(I.date)}"></section>
${C.aboutPage && !C.aboutPage.hide && C.aboutPage.first ? aboutHTML() : ''}${C.essay && C.essay.first ? essayHTML() : ''}${C.insideCover?.image ? `<section class="insidepic" data-real><img src="${esc(C.insideCover.image)}" alt=""${K('insideCover.image')}></section>` : C.insideCoverBlank ? '<section class="blank" data-plain></section>' : ''}${C.mastFirst ? masthead : ''}${C.leadersAfterContents ? '' : leaders.map((L, n) => leader(L, n)).join('')}${C.mastFirst ? '' : masthead}${C.aboutPage && !C.aboutPage.hide && !C.aboutPage.first ? aboutHTML() : ''}${C.board ? board(C.board) : ''}${C.preface ? message(C.preface, 'preface.', 'preface', false) : ''}
${C.preface || !C.showWelcome ? '' : `<section id="welcome">
  ${pic(W.image, 'pic bleed')}
  <h2${K('welcome.title')}>${esc(W.title)}</h2>
  <p class="dek"${K('welcome.intro')}>${esc(W.intro)}</p>
  <div class="cols">${paras(W.paragraphs, 'welcome.paragraphs')}</div>
  <dl class="end">${(W.credits || []).map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>
</section>`}
${C.essay && !C.essay.first ? `<section id="essay" class="essaypg" data-real>${C.essay.kicker ? `<p class="kicker"${K('essay.kicker')}>${esc(C.essay.kicker)}</p>` : ''}<h2${K('essay.title')}>${esc(C.essay.title || '')}</h2><div class="cols">${(C.essay.paragraphs || []).map((t, n) => (C.essay.image && n === (C.essay.imageAfter ?? 2) ? `<figure class="eimg"><img src="${esc(C.essay.image)}" alt=""${K('essay.image')}></figure>` : '') + `<p${K('essay.paragraphs.' + n)}>${esc(t)}</p>`).join('')}</div></section>` : C.guidelinesPage && S.guidelines ? `<section id="guidelines" class="guidepg" data-real><p class="kicker">For contributors</p><h2${K('submit.guidelines.title')}>${esc(S.guidelines.title || '')}</h2><ol>${(S.guidelines.points || []).map((t, n) => `<li${K('submit.guidelines.points.' + n)}>${esc(t)}</li>`).join('')}</ol></section>` : C.blankBeforeContents && !C.leadersAfterContents ? '<section class="blank" data-plain></section>' : ''}${T.layout === 'spread' || T.layout === 'indexed' ? `<section id="contents" class="spread${T.layout === 'indexed' ? ' indexed' : ''}${T.panel === 'page' ? ' noside' : ''}" data-real><div class="sp">${T.layout === 'indexed' || T.panel === 'page' ? '' : panelSide}<div class="main"><h2>${esc(T.title || 'Contents')}</h2><ol class="toc">${toc.map(([id, t, d, th]) => `<li><a href="#" data-ref="${esc(id)}"><span class="no">${num[id] ? num[id] + '.' : ''}</span><span class="tt"><h3>${esc(t)}</h3>${by[id] ? `<em>${esc(by[id])}</em>` : ''}</span><i class="dots"></i><strong></strong></a><div class="pop" aria-hidden="true">${th}<div class="pt"><b>${esc(t)}</b><span>${esc(d)}</span></div></div></li>`).join('')}</ol></div>${T.layout === 'indexed' || T.panel === 'page' ? '' : panelBand}</div></section>` : `<section id="contents"${T.layout === 'numbered' ? ' class="numbered"' : ''} data-real><h2>${esc(T.title || 'In this issue')}</h2><ol class="toc">${toc.map(([id, t, d, th]) => `<li><a href="#" data-ref="${esc(id)}">${T.layout === 'numbered' ? `<span class="no">${num[id] ? num[id] + '.' : ''}</span>` : ''}<strong></strong><h3>${esc(t)}</h3></a><div class="pop" aria-hidden="true">${th}<div class="pt"><b>${esc(t)}</b><span>${esc(d)}</span></div></div></li>`).join('')}</ol></section>`}
${C.leadersAfterContents ? leaders.map((L, n) => leader(L, n)).join('') + (C.blankBeforeContents ? '<section class="blank" data-plain></section>' : '') : ''}${projects.map((P, n) => project(P, n)).join('')}
${S.guidelines && C.guidelinesOwnPage ? `<section id="guidelines" class="guidepg" data-real><p class="kicker">For contributors</p><h2${K('submit.guidelines.title')}>${esc(S.guidelines.title || '')}</h2><ol>${(S.guidelines.points || []).map((t, n) => `<li${K('submit.guidelines.points.' + n)}>${esc(t)}</li>`).join('')}</ol></section>` : ''}<section id="submit" data-real${S.guidelines && !C.guidelinesPage && !C.guidelinesOwnPage ? ' class="withguide"' : ''}>${S.guidelines && !C.guidelinesPage && !C.guidelinesOwnPage ? `<div class="guide"><h3${K('submit.guidelines.title')}>${esc(S.guidelines.title || '')}</h3><ol>${(S.guidelines.points || []).map((t, n) => `<li${K('submit.guidelines.points.' + n)}>${esc(t)}</li>`).join('')}</ol></div>` : ''}<h2${K('submit.title')}>${esc(S.title)}</h2><p class="dek"${K('submit.intro')}>${esc(S.intro)}</p>
  <ul class="ask">${(S.items || []).map(r => `<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul>
  <div class="contact bleed"><h3>${esc(S.contactTitle)}</h3><p${K('submit.contactText')}>${esc(S.contactText)}</p></div></section>
${I.insideBack ? `<section class="insideback" data-plain><img class="fullpage" data-img="issue.insideBack" src="${esc(I.insideBack)}" alt="Inside back cover: ${esc(I.university || '')}"></section>` : ''}<section class="back" data-plain><img class="fullpage" data-img="issue.backPage" src="${esc(I.backPage || 'images/closing-page-2027-2.jpg')}" alt="Back cover: ${esc(I.university)}, ${esc(I.universityLine)}. ${esc(I.website)}"></section>`;
  }
  window.Magazine = { render, esc, word };
})();
