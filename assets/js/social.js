/* Keeps the four platform cards in sync with the current design + meta. */

const $ = (id) => document.getElementById(id);

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value;
}

export function updateSocial(s) {
  const img = s.image || '';
  const title = s.title || 'Your site';
  const desc = s.description || '';
  const domain = s.domain || 'example.com';
  const brand = s.brand || domain;
  const initials = s.initials || brand.slice(0, 2).toUpperCase();
  const handle = s.handle || '@yourhandle';

  ['x', 'slack', 'li'].forEach((p) => {
    const el = $(`${p}-img`);
    if (el && el.getAttribute('src') !== img) el.setAttribute('src', img);
    if (el) el.alt = `${title} — link preview`;
  });
  const k = $('kakao-img');
  if (k && k.getAttribute('src') !== img) k.setAttribute('src', img);

  setText('x-avatar', initials);
  setText('x-name', brand);
  setText('x-handle', handle);
  setText('x-title', title);
  setText('x-desc', desc);
  setText('x-domain', domain);

  setText('slack-avatar', initials);
  setText('slack-name', brand);
  setText('slack-domain', brand);
  setText('slack-title', title);
  setText('slack-desc', desc);

  setText('li-avatar', initials);
  setText('li-name', brand);
  setText('li-title', title);
  setText('li-desc', desc);
  setText('li-domain', domain);

  setText('kakao-title', title);
  setText('kakao-desc', desc);
  setText('kakao-domain', domain);
}

export function initSocialTabs() {
  const tabs = [...document.querySelectorAll('#social-tabs .tab')];
  const panels = [...document.querySelectorAll('.social-panel')];
  const activate = (platform) => {
    tabs.forEach((tab) => {
      const on = tab.dataset.platform === platform;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });
    panels.forEach((panel) => panel.classList.toggle('is-active', panel.dataset.panel === platform));
  };
  tabs.forEach((tab) => tab.addEventListener('click', () => activate(tab.dataset.platform)));
}
