const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

const root = document.querySelector('#epk');

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function urlAttr(value) {
  try {
    return esc(new URL(value, document.baseURI).href);
  } catch {
    return '';
  }
}

function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function youtubeSrc(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    if (url.protocol !== 'https:') return '';
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return '';
    return url.href;
  } catch {
    return '';
  }
}

function soundcloudSrc(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    if (url.protocol !== 'https:' || host !== 'soundcloud.com') return '';
    const player = new URL('https://w.soundcloud.com/player/');
    player.searchParams.set('url', url.href);
    player.searchParams.set('auto_play', 'false');
    player.searchParams.set('hide_related', 'true');
    player.searchParams.set('show_comments', 'false');
    player.searchParams.set('show_user', 'true');
    player.searchParams.set('show_reposts', 'false');
    player.searchParams.set('show_teaser', 'false');
    return player.href;
  } catch {
    return '';
  }
}

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
    || (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: text };
  const meta = {};
  const lines = match[1].split(/\r?\n/);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim() || line.trim().startsWith('#')) {
      index += 1;
      continue;
    }
    const found = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!found) {
      index += 1;
      continue;
    }
    const key = found[1];
    const rest = found[2];
    let look = index + 1;
    while (look < lines.length && !lines[look].trim()) look += 1;
    const next = lines[look] || '';
    const isList = rest.trim() === '' && /^\s+-\s+/.test(next);
    if (!isList) {
      meta[key] = unquote(rest);
      index += 1;
      continue;
    }
    const items = [];
    index += 1;
    while (index < lines.length) {
      if (!lines[index].trim() || lines[index].trim().startsWith('#')) {
        index += 1;
        continue;
      }
      if (!/^\s/.test(lines[index])) break;
      if (!lines[index].trim().startsWith('- ')) {
        index += 1;
        continue;
      }
      const item = {};
      const first = lines[index].trim().slice(2).match(/^([A-Za-z0-9_]+):\s*(.*)$/);
      if (first) item[first[1]] = unquote(first[2]);
      index += 1;
      while (index < lines.length && /^\s+\S/.test(lines[index]) && !lines[index].trim().startsWith('- ')) {
        const field = lines[index].trim().match(/^([A-Za-z0-9_]+):\s*(.*)$/);
        if (field) item[field[1]] = unquote(field[2]);
        index += 1;
      }
      items.push(item);
    }
    meta[key] = items;
  }
  return { meta, body: text.slice(match[0].length) };
}

function inline(value) {
  return esc(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function tableHtml(rows) {
  const parsed = rows.map((row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim()));
  const body = [];
  let head = null;
  parsed.forEach((cells, rowIndex) => {
    if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) return;
    if (!head && rowIndex === 0) {
      head = cells;
      return;
    }
    body.push(cells);
  });
  const headHtml = head
    ? `<thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead>`
    : '';
  const bodyHtml = body
    .map((cells) => `<tr>${cells.map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="table-wrap"><table>${headHtml}<tbody>${bodyHtml}</tbody></table></div>`;
}

function blocksHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let paragraph = [];
  const flush = () => {
    if (!paragraph.length) return;
    html += `<p>${inline(paragraph.join(' '))}</p>`;
    paragraph = [];
  };
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (line.startsWith('## ')) {
      flush();
      html += `<h3>${inline(line.slice(3).trim())}</h3>`;
      index += 1;
      continue;
    }
    if (line.startsWith('|')) {
      flush();
      const rows = [];
      while (index < lines.length && lines[index].startsWith('|')) {
        rows.push(lines[index]);
        index += 1;
      }
      html += tableHtml(rows);
      continue;
    }
    if (!line.trim()) {
      flush();
      index += 1;
      continue;
    }
    paragraph.push(line.trim());
    index += 1;
  }
  flush();
  return html;
}

function sectionsFrom(body) {
  const parts = body.split(/^# /m);
  return parts.filter((part) => part.trim()).map((part) => {
    const breakAt = part.indexOf('\n');
    const title = (breakAt === -1 ? part : part.slice(0, breakAt)).trim();
    const rest = breakAt === -1 ? '' : part.slice(breakAt + 1);
    return { title, html: blocksHtml(rest) };
  });
}

function columns(html) {
  const parts = html.split('<h3>').filter(Boolean);
  if (parts.length < 2) return `<div class="prose">${html}</div>`;
  return `<div class="split">${parts.map((part) => {
    const [title, ...rest] = part.split('</h3>');
    return `<article><h3>${title}</h3>${rest.join('')}</article>`;
  }).join('')}</div>`;
}

function sectionNamed(sections, name) {
  return sections.find((section) => section.title.toLowerCase() === name);
}

function photoLabel(label) {
  return /^[a-z0-9]$/i.test(label) ? `Shot ${label.toUpperCase()}` : label;
}

function displayTitle(title) {
  return title
    .replace(/\s+riprese$/i, '')
    .replace(/([a-zàèéìòù])([A-Z])/g, '$1 $2');
}

function trackPlayerHtml(tracks, withDownload) {
  const download = withDownload
    ? `<a class="btn btn-ghost wav" href="${urlAttr(tracks[0].download || tracks[0].play)}" download>Download</a>`
    : '';
  return `
    <div class="player">
      <button class="play" type="button" aria-label="Play">${ICON_PLAY}</button>
      <div>
        <p class="player-title">${esc(displayTitle(tracks[0].title))}</p>
        <input class="scrub" type="range" min="0" max="1000" value="0" step="1" aria-label="Position">
        <p class="player-time">0:00 / 0:00</p>
      </div>
      ${download}
    </div>
    <ol class="tracklist">
      ${tracks.map((track, index) => `
        <li>
          <button class="track${index === 0 ? ' is-current' : ''}" type="button" data-index="${index}">
            <span class="track-no">${String(index + 1).padStart(2, '0')}</span>
            <span>${esc(displayTitle(track.title))}</span>
          </button>
        </li>
      `).join('')}
    </ol>
    <audio preload="none"></audio>`;
}

function clock(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remain = Math.floor(seconds % 60);
  return `${minutes}:${String(remain).padStart(2, '0')}`;
}

function instagramHref(handle) {
  const name = String(handle).trim().replace(/^@/, '');
  if (!/^[\w.]+$/.test(name)) return '';
  return `https://instagram.com/${name}`;
}

function mailHref(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : '';
}

function renderPage(meta, sections, media) {
  const name = meta.name || 'Artist';
  const releases = Array.isArray(meta.releases) ? meta.releases : [];
  const contacts = Array.isArray(meta.contacts) ? meta.contacts : [];
  const bio = sectionNamed(sections, 'bio');
  const tech = sectionNamed(sections, 'tech');
  const contact = sectionNamed(sections, 'contact');
  const youtube = youtubeSrc(meta.youtube || '');
  const drive = httpsUrl(meta.drive || '');
  const spotify = httpsUrl(meta.spotify || '');
  const soundcloud = soundcloudSrc(meta.soundcloud || '');
  const albumPreview = /^(true|yes|1)$/i.test(String(meta.album_preview || '')) && media.tracks.length > 0;
  const hasMedia = media.gallery.length || releases.length || youtube;
  const links = [];
  if (bio) links.push(['bio', 'Bio']);
  if (media.videos.length) links.push(['stories', 'Video']);
  if (soundcloud || albumPreview) links.push(['preview', 'Preview']);
  if (hasMedia) links.push(['media', 'Media']);
  if (media.tracks.length && !albumPreview) links.push(['audio', 'Audio']);
  if (tech || meta.stageplan || meta.rider) links.push(['tech', 'Tech']);
  if (spotify && !hasMedia) links.push(['spotify', 'Spotify']);
  if (contact || contacts.length) links.push(['contact', 'Contact']);

  document.title = `${name} · Exclusive Press Kit`;

  const heroPhoto = meta.hero
    ? `<img class="hero-photo" src="${urlAttr(meta.hero)}" alt="">`
    : '';

  const stories = media.videos.length ? `
    <section class="block stories-block" id="stories">
      <div class="wrap">
        <p class="eyebrow">Video</p>
        <h2>Stories</h2>
      </div>
      <div class="segments">${media.videos.map(() => '<span><i></i></span>').join('')}</div>
      <div class="story-scroller">
        ${media.videos.map((clip, index) => `
          <article class="story" data-index="${index}">
            <video muted playsinline loop preload="metadata" src="${urlAttr(clip.src)}"></video>
            <button class="hit hit-prev" type="button" aria-label="Previous video"></button>
            <button class="hit hit-next" type="button" aria-label="Next video"></button>
            <button class="unmute" type="button">tap to unmute</button>
          </article>
        `).join('')}
      </div>
    </section>` : '';

  const gallery = media.gallery.length ? `
    <div class="gallery">
      ${media.gallery.map((shot) => `
        <figure class="shot">
          <img src="${urlAttr(shot.src)}" alt="${esc(photoLabel(shot.label))}">
          <figcaption>
            <span>${esc(photoLabel(shot.label))}</span>
            ${shot.download ? `<a class="chip" href="${urlAttr(shot.download)}" download>Download</a>` : ''}
          </figcaption>
        </figure>
      `).join('')}
    </div>` : '';

  const releaseGrid = releases.length ? `
    <h3 class="subhead">Releases</h3>
    <div class="releases">
      ${releases.map((release) => {
        const href = httpsUrl(release.url || '');
        const cover = httpsUrl(release.cover || '');
        const inner = `
          ${cover ? `<img src="${esc(cover)}" alt="">` : ''}
          <span class="release-title">${esc(release.title || '')}</span>
          <span class="release-year">${esc(release.year || '')}</span>`;
        return href
          ? `<a class="release" href="${esc(href)}" target="_blank" rel="noreferrer">${inner}</a>`
          : `<article class="release">${inner}</article>`;
      }).join('')}
    </div>` : '';

  const session = youtube ? `
    <h3 class="subhead">Live</h3>
    <div class="session">
      <iframe
        src="${esc(youtube)}"
        title="${esc(name)} live video"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen></iframe>
    </div>` : '';

  const mediaActions = [
    drive ? `<a class="btn" href="${esc(drive)}" target="_blank" rel="noreferrer">Press folder</a>` : '',
    spotify ? `<a class="btn btn-ghost" href="${esc(spotify)}" target="_blank" rel="noreferrer">Spotify</a>` : '',
  ].join('');

  const previewSection = (soundcloud || albumPreview) ? `
    <section class="block" id="preview">
      <div class="wrap">
        <p class="eyebrow">New album</p>
        <h2>Preview</h2>
        ${albumPreview ? `
          <div class="prose">
            <p>Album preview, not a full preview.</p>
            <p>Mixed by Tommaso Colliva.</p>
            <p>Master by Eleven Mastering.</p>
          </div>
          ${trackPlayerHtml(media.tracks, false)}
        ` : `
          <div class="prose">
            <p>Solo una parte dell'album.</p>
            <p><em>Only part of the album.</em></p>
          </div>
          <div class="soundcloud">
            <iframe
              src="${esc(soundcloud)}"
              title="${esc(name)} album preview"
              allow="autoplay"
              scrolling="no"></iframe>
          </div>
        `}
      </div>
    </section>` : '';

  const mediaSection = (gallery || releaseGrid || session) ? `
    <section class="block" id="media">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow">Cleared assets</p>
            <h2>Photography</h2>
          </div>
          <div class="actions">${mediaActions}</div>
        </div>
        ${gallery}
        ${releaseGrid}
        ${session}
      </div>
    </section>` : '';

  const audioSection = media.tracks.length && !albumPreview ? `
    <section class="block" id="audio">
      <div class="wrap">
        <p class="eyebrow">Next records</p>
        <h2>Listen</h2>
        ${trackPlayerHtml(media.tracks, true)}
      </div>
    </section>` : '';

  const stage = meta.stageplan ? `
    <figure class="stageplan">
      <img src="${urlAttr(meta.stageplan)}" alt="Stage plan">
      ${meta.rider ? `<a class="btn" href="${urlAttr(meta.rider)}" download>Download tech rider</a>` : ''}
    </figure>` : (meta.rider ? `<p><a class="btn" href="${urlAttr(meta.rider)}" download>Download tech rider</a></p>` : '');

  const techSection = (tech || stage) ? `
    <section class="block" id="tech">
      <div class="wrap">
        <p class="eyebrow">Technical</p>
        <h2>Stage and channels</h2>
        <div class="tech-grid">
          <div class="prose">${tech ? tech.html : ''}</div>
          ${stage}
        </div>
      </div>
    </section>` : '';

  const spotifySection = (spotify && !hasMedia) ? `
    <section class="block" id="spotify">
      <div class="wrap">
        <p class="eyebrow">Listen</p>
        <h2>Spotify</h2>
        <a class="btn" href="${esc(spotify)}" target="_blank" rel="noreferrer">Open artist page</a>
      </div>
    </section>` : '';

  const contactCards = contacts.map((person) => {
    const email = mailHref(person.email || '');
    const instagram = instagramHref(person.instagram || '');
    return `
      <article class="contact-card">
        <p class="eyebrow">${esc(person.role || '')}</p>
        <p class="contact-name">${esc(person.name || '')}</p>
        ${email ? `<p><a href="${esc(email)}">${esc(person.email)}</a></p>` : ''}
        ${instagram ? `<p><a href="${esc(instagram)}" target="_blank" rel="noreferrer">${esc(person.instagram)}</a></p>` : ''}
      </article>`;
  }).join('');

  const contactSection = (contact || contactCards) ? `
    <section class="block" id="contact">
      <div class="wrap">
        <p class="eyebrow">Management · Press · Booking</p>
        <h2>Contacts</h2>
        <div class="prose">${contact ? contact.html : ''}</div>
        <div class="contact-grid">${contactCards}</div>
        <p class="colophon">${esc(name)} · Private EPK · Animal House</p>
      </div>
    </section>` : '';

  root.innerHTML = `
    <div class="hero">${heroPhoto}<div class="hero-shade"></div></div>
    <div class="hero-spacer"></div>
    <div class="dock"></div>
    <div class="hero-lockup">
      <p class="hero-kicker">${esc(meta.kicker || 'Exclusive Press Kit')}</p>
      ${meta.notice ? `<p class="hero-notice">${esc(meta.notice)}</p>` : ''}
      <h1 class="hero-name">${esc(name)}</h1>
    </div>
    <nav class="topbar">${links.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav>
    <main>
      ${bio ? `<section class="block" id="bio"><div class="wrap"><p class="eyebrow">Biography</p><h2>${esc(name)}</h2>${columns(bio.html)}</div></section>` : ''}
      ${stories}
      ${previewSection}
      ${mediaSection}
      ${audioSection}
      ${techSection}
      ${spotifySection}
      ${contactSection}
    </main>`;

  const nameEl = root.querySelector('.hero-name');
  const spacer = root.querySelector('.hero-spacer');
  const onScroll = () => {
    const span = spacer.offsetHeight || window.innerHeight;
    const progress = Math.min(1, Math.max(0, window.scrollY / span));
    document.documentElement.style.setProperty('--shrink', progress.toFixed(4));
    const parked = progress > 0.92;
    nameEl.style.pointerEvents = parked ? 'auto' : 'none';
    nameEl.style.cursor = parked ? 'pointer' : 'default';
  };
  nameEl.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  root.querySelectorAll('.topbar a').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  if (media.videos.length) bootStories(root.querySelector('#stories'));
  const playerSection = albumPreview ? root.querySelector('#preview') : root.querySelector('#audio');
  if (playerSection && media.tracks.length) bootPlayer(playerSection, media.tracks);
}

function bootStories(section) {
  const scroller = section.querySelector('.story-scroller');
  const cards = [...section.querySelectorAll('.story')];
  const bars = [...section.querySelectorAll('.segments i')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let locking = false;

  function paintBars() {
    bars.forEach((bar, barIndex) => {
      if (barIndex < index) bar.style.width = '100%';
      else if (barIndex > index) bar.style.width = '0';
    });
  }

  function fit() {
    const side = Math.max(0, (scroller.clientWidth - cards[0].offsetWidth) / 2);
    const next = `${side}px`;
    if (scroller.style.paddingLeft === next && scroller.style.paddingRight === next) return false;
    scroller.style.paddingLeft = next;
    scroller.style.paddingRight = next;
    return true;
  }

  function place(cardIndex, smooth) {
    const card = cards[cardIndex];
    const left = card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
    locking = true;
    scroller.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
    window.setTimeout(() => {
      locking = false;
      syncToCenter();
    }, smooth ? 520 : 80);
  }

  function nearest() {
    const mid = scroller.getBoundingClientRect().left + scroller.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((card, cardIndex) => {
      const rect = card.getBoundingClientRect();
      const dist = Math.abs(rect.left + rect.width / 2 - mid);
      if (dist < bestDist) {
        best = cardIndex;
        bestDist = dist;
      }
    });
    return best;
  }

  function syncToCenter() {
    if (locking) return;
    const next = nearest();
    if (next !== index) activate(next, false);
  }

  function playCentered() {
    if (reduced) return;
    const video = cards[index].querySelector('video');
    const start = () => video.play().catch(() => {});
    if (video.readyState >= 2) start();
    else video.addEventListener('loadeddata', start, { once: true });
  }

  function activate(next, scroll) {
    index = (next + cards.length) % cards.length;
    cards.forEach((card, cardIndex) => {
      const video = card.querySelector('video');
      const active = cardIndex === index;
      card.classList.toggle('is-active', active);
      if (!active) {
        video.pause();
        video.muted = true;
        card.querySelector('.unmute').textContent = 'tap to unmute';
      }
    });
    paintBars();
    const card = cards[index];
    const video = card.querySelector('video');
    card.querySelector('.unmute').textContent = video.muted ? 'tap to unmute' : 'tap to mute';
    if (scroll) place(index, true);
    playCentered();
  }

  cards.forEach((card, cardIndex) => {
    const video = card.querySelector('video');
    video.muted = true;
    video.playsInline = true;
    card.querySelector('.hit-next').addEventListener('click', () => activate(cardIndex + 1, true));
    card.querySelector('.hit-prev').addEventListener('click', () => activate(cardIndex - 1, true));
    card.querySelector('.unmute').addEventListener('click', () => {
      const enable = video.muted;
      cards.forEach((other) => {
        other.querySelector('video').muted = true;
        other.querySelector('.unmute').textContent = 'tap to unmute';
      });
      activate(cardIndex, true);
      if (enable) {
        video.muted = false;
        card.querySelector('.unmute').textContent = 'tap to mute';
        video.play().catch(() => {});
      }
    });
    video.addEventListener('timeupdate', () => {
      if (cardIndex !== index || !video.duration) return;
      bars[cardIndex].style.width = `${(video.currentTime / video.duration) * 100}%`;
    });
  });

  let settle;
  const followScroll = () => {
    window.clearTimeout(settle);
    settle = window.setTimeout(syncToCenter, 80);
  };
  scroller.addEventListener('scroll', followScroll, { passive: true });
  scroller.addEventListener('scrollend', syncToCenter);

  const page = new IntersectionObserver((entries) => {
    const visible = entries.some((entry) => entry.isIntersecting);
    const video = cards[index].querySelector('video');
    if (!visible) video.pause();
    else if (!reduced && video.paused) playCentered();
  }, { threshold: 0.25 });
  page.observe(section);

  fit();
  place(0, false);
  activate(0, false);
  const refit = () => {
    if (!fit()) return;
    place(index, false);
  };
  window.addEventListener('resize', refit);
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(scroller);
}

function bootPlayer(section, tracks) {
  const audio = section.querySelector('audio');
  const playButton = section.querySelector('.play');
  const title = section.querySelector('.player-title');
  const range = section.querySelector('.scrub');
  const time = section.querySelector('.player-time');
  const download = section.querySelector('.wav');
  const rows = [...section.querySelectorAll('.track')];
  let current = 0;
  let dragging = false;

  function setIcon(playing) {
    playButton.classList.toggle('is-on', playing);
    playButton.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function load(index, autoplay) {
    current = index;
    const track = tracks[index];
    title.textContent = displayTitle(track.title);
    rows.forEach((row, rowIndex) => row.classList.toggle('is-current', rowIndex === index));
    if (download) {
      const file = track.download || track.play;
      download.href = new URL(file, document.baseURI).href;
      download.hidden = !track.download;
    }
    audio.src = new URL(track.play, document.baseURI).href;
    range.value = '0';
    range.style.setProperty('--pos', '0');
    time.textContent = '0:00 / 0:00';
    if (autoplay) audio.play().catch(() => {});
  }

  playButton.addEventListener('click', () => {
    if (!audio.src) load(current, true);
    else if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });

  rows.forEach((row) => {
    row.addEventListener('click', () => {
      const index = Number(row.dataset.index);
      if (index === current && audio.getAttribute('src')) {
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
        return;
      }
      load(index, true);
    });
  });

  audio.addEventListener('play', () => setIcon(true));
  audio.addEventListener('pause', () => setIcon(false));
  audio.addEventListener('timeupdate', () => {
    const duration = audio.duration;
    if (!dragging && Number.isFinite(duration) && duration > 0) {
      range.value = String(Math.round((audio.currentTime / duration) * 1000));
    }
    const pos = Number.isFinite(duration) && duration > 0 ? (audio.currentTime / duration) * 100 : 0;
    range.style.setProperty('--pos', String(pos));
    time.textContent = `${clock(audio.currentTime)} / ${clock(duration)}`;
  });
  range.addEventListener('pointerdown', () => { dragging = true; });
  range.addEventListener('pointerup', () => { dragging = false; });
  range.addEventListener('change', () => { dragging = false; });
  range.addEventListener('input', () => {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = (Number(range.value) / 1000) * audio.duration;
    range.style.setProperty('--pos', String(Number(range.value) / 10));
  });
  audio.addEventListener('ended', () => {
    if (current < tracks.length - 1) load(current + 1, true);
    else setIcon(false);
  });

  if (download) download.hidden = !tracks[0].download;
}

async function main() {
  try {
    const response = await fetch('artist.md');
    if (!response.ok) throw new Error('missing artist file');
    const { meta, body } = parseFrontmatter(await response.text());
    let media = { gallery: [], videos: [], tracks: [] };
    try {
      const mediaResponse = await fetch('media.json');
      if (mediaResponse.ok) media = { ...media, ...(await mediaResponse.json()) };
    } catch {
      media = { gallery: [], videos: [], tracks: [] };
    }
    media.gallery = media.gallery || [];
    media.videos = media.videos || [];
    media.tracks = media.tracks || [];
    renderPage(meta, sectionsFrom(body), media);
  } catch {
    root.innerHTML = '<main class="block"><div class="wrap"><h2>Press kit unavailable</h2></div></main>';
  }
}

main();
