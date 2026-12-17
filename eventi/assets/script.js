const toast = document.querySelector('.toast');
let toastTimer;
const sources = document.querySelector('.sources');
const pageCounter = document.querySelector('[data-page-counter]');

document.querySelectorAll('[data-menu-demo] details').forEach((details) => {
  details.open = false;
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    details.closest('[data-menu-demo]').querySelectorAll('details[open]').forEach((other) => {
      if (other !== details) other.open = false;
    });
  });
});

document.querySelectorAll('table').forEach((table) => {
  const headers = [...table.querySelectorAll('thead th')].map((cell) => cell.textContent.trim());
  const rows = [...table.querySelectorAll('tbody tr')];
  if (!headers.length || !rows.length) return;
  const mobile = document.createElement('div');
  mobile.className = 'mobile-table';
  mobile.setAttribute('aria-label', 'Tabella in formato mobile');
  rows.forEach((row, rowIndex) => {
    const cells = [...row.children];
    const details = document.createElement('details');
    details.open = rowIndex === 0;
    const summary = document.createElement('summary');
    summary.innerHTML = `<span>${cells[0]?.textContent.trim() || `Riga ${rowIndex + 1}`}</span><img src="https://api.iconify.design/lucide/chevron-down.svg?color=%23173e35" alt="">`;
    const body = document.createElement('div');
    body.className = 'mobile-table__body';
    cells.slice(1).forEach((cell, index) => {
      const label = document.createElement('strong');
      label.textContent = headers[index + 1] || `Dato ${index + 1}`;
      const value = document.createElement('p');
      value.innerHTML = cell.innerHTML;
      body.append(label, value);
    });
    details.append(summary, body);
    details.addEventListener('toggle', () => {
      if (!details.open) return;
      mobile.querySelectorAll('details[open]').forEach((other) => {
        if (other !== details) other.open = false;
      });
    });
    mobile.append(details);
  });
  table.closest('.table-wrap')?.insertAdjacentElement('afterend', mobile);
});
const backToTop = document.querySelector('[data-to-top]');

function updatePageCounter() {
  if (!pageCounter) return;
  const total = Math.max(1, Number(pageCounter.dataset.totalPages) || 1);
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  const current = Math.min(total, Math.floor(progress * total) + 1);
  pageCounter.textContent = `Pagina ${current} di ${total}`;
}
updatePageCounter();
window.addEventListener('scroll', updatePageCounter, { passive: true });
window.addEventListener('resize', updatePageCounter);

backToTop?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', link.getAttribute('href'));
    document.querySelectorAll('details.menu[open]').forEach((menu) => {
      menu.removeAttribute('open');
    });
  });
});

document.addEventListener('pointerdown', (event) => {
  document.querySelectorAll('details.menu[open]').forEach((menu) => {
    if (!menu.contains(event.target)) menu.removeAttribute('open');
  });
  if (
    searchPanel &&
    !searchPanel.hidden &&
    !searchPanel.contains(event.target) &&
    !searchToggle?.contains(event.target)
  ) {
    searchPanel.hidden = true;
    searchToggle?.setAttribute('aria-expanded', 'false');
    clearSearchHighlights();
    activeQuery = '';
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    document.querySelectorAll('details.menu[open]').forEach((menu) => {
      menu.removeAttribute('open');
    });
    const searchPanel = document.querySelector('#page-search');
    const searchToggle = document.querySelector('[data-search-toggle]');
    if (searchPanel && !searchPanel.hidden) {
      searchPanel.hidden = true;
      searchToggle?.setAttribute('aria-expanded', 'false');
      searchToggle?.focus();
      clearSearchHighlights();
      activeQuery = '';
    }
  }
});

const searchToggle = document.querySelector('[data-search-toggle]');
const searchPanel = document.querySelector('#page-search');
const searchInput = document.querySelector('#page-search-input');
const searchPrevious = document.querySelector('[data-search-prev]');
const searchNext = document.querySelector('[data-search-next]');
const searchStatus = document.querySelector('.page-search__status');
let searchMatches = [];
let searchIndex = -1;
let activeQuery = '';

function clearSearchHighlights() {
  const parents = new Set();
  document.querySelectorAll('mark.search-highlight').forEach((mark) => {
    parents.add(mark.parentNode);
    mark.replaceWith(document.createTextNode(mark.textContent || ''));
  });
  parents.forEach((parent) => parent?.normalize());
  searchMatches = [];
  searchIndex = -1;
}

function collectSearchResults({ keepCurrent = false } = {}) {
  const currentMatch = keepCurrent ? searchMatches[searchIndex] : null;
  const currentParent = currentMatch?.parentElement;
  const parentIndex = currentParent ? [...currentParent.querySelectorAll('mark.search-highlight')].indexOf(currentMatch) : -1;
  clearSearchHighlights();
  activeQuery = searchInput?.value.trim().toLocaleLowerCase('it') || '';
  if (activeQuery.length < 2) {
    if (searchPrevious) searchPrevious.disabled = true;
    if (searchNext) searchNext.disabled = true;
    if (searchStatus) searchStatus.textContent = 'Scrivi almeno due caratteri.';
    return;
  }

  const root = document.querySelector('#contenuto');
  if (!root) return;
  const excluded = 'script, style, noscript, input, textarea, select, option, button, svg, mark.search-highlight, [hidden], [aria-hidden="true"]';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      return parent && !parent.closest(excluded) && node.nodeValue.toLocaleLowerCase('it').includes(activeQuery)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    }
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  textNodes.forEach((node) => {
    const text = node.nodeValue;
    const normalized = text.toLocaleLowerCase('it');
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    let foundAt = normalized.indexOf(activeQuery, cursor);
    while (foundAt !== -1) {
      if (foundAt > cursor) fragment.append(document.createTextNode(text.slice(cursor, foundAt)));
      const highlight = document.createElement('mark');
      highlight.className = 'search-highlight';
      highlight.textContent = text.slice(foundAt, foundAt + activeQuery.length);
      fragment.append(highlight);
      cursor = foundAt + activeQuery.length;
      foundAt = normalized.indexOf(activeQuery, cursor);
    }
    if (cursor < text.length) fragment.append(document.createTextNode(text.slice(cursor)));
    node.replaceWith(fragment);
  });

  searchMatches = [...root.querySelectorAll('mark.search-highlight')];
  if (searchPrevious) searchPrevious.disabled = searchMatches.length === 0;
  if (searchNext) searchNext.disabled = searchMatches.length === 0;
  if (!searchStatus) return;
  if (!searchMatches.length) {
    searchStatus.textContent = 'Nessun risultato.';
    return;
  }
  const restoredMatch = currentParent?.querySelectorAll('mark.search-highlight')[parentIndex];
  searchIndex = Math.max(0, searchMatches.indexOf(restoredMatch));
  activateSearchResult(false);
}

function revealSearchResult(result) {
  let details = result.closest('details');
  while (details) {
    details.open = true;
    details = details.parentElement?.closest('details');
  }
}

function activateSearchResult(shouldScroll = true) {
  searchMatches.forEach((match, index) => {
    match.classList.toggle('search-highlight--active', index === searchIndex);
  });
  const result = searchMatches[searchIndex];
  if (!result) return;
  revealSearchResult(result);
  if (searchStatus) searchStatus.textContent = `Risultato ${searchIndex + 1} di ${searchMatches.length}.`;
  if (shouldScroll) {
    requestAnimationFrame(() => result.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }));
  }
}

function showSearchResult(direction, { closeKeyboard = false } = {}) {
  if ((searchInput?.value.trim().toLocaleLowerCase('it') || '') !== activeQuery) {
    collectSearchResults();
  }
  if (!searchMatches.length) return;
  if (closeKeyboard) searchInput?.blur();
  searchIndex = (searchIndex + direction + searchMatches.length) % searchMatches.length;
  activateSearchResult();
}

searchToggle?.addEventListener('click', () => {
  const willOpen = searchPanel.hidden;
  searchPanel.hidden = !willOpen;
  searchToggle.setAttribute('aria-expanded', String(willOpen));
  document.querySelectorAll('details.menu[open]').forEach((menu) => {
    menu.removeAttribute('open');
  });
  if (willOpen) {
    searchInput.focus();
  } else {
    clearSearchHighlights();
    activeQuery = '';
  }
});
searchInput?.addEventListener('input', collectSearchResults);
searchInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    showSearchResult(event.shiftKey ? -1 : 1);
  }
});
searchPrevious?.addEventListener('click', () => showSearchResult(-1, { closeKeyboard: true }));
searchNext?.addEventListener('click', () => showSearchResult(1, { closeKeyboard: true }));
document.addEventListener('giu:close-search', () => {
  if (searchPanel) searchPanel.hidden = true;
  searchToggle?.setAttribute('aria-expanded', 'false');
  clearSearchHighlights();
  activeQuery = '';
});

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

// Prova approvata: false ripristina la condivisione dei singoli eventi solo via link.
const EVENT_SHARE_WITH_TEXT = false;

function eventSharePayload(button, url) {
  const title = button.dataset.shareTitle?.trim();
  const description = button.dataset.shareText?.trim();
  if (!EVENT_SHARE_WITH_TEXT || !new URL(url).pathname.includes('/dettaglio/') || !title || !description) return { url };
  const [dateAndCity, ...body] = description.split(/\r?\n/);
  const text = [`*${title}*`, `*${dateAndCity}*`, '', body.join('\n')].join('\n').trim();
  return { text, url };
}

async function shareContent(button) {
  const configuredUrl = button.dataset.shareUrl;
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const url = configuredUrl ? new URL(configuredUrl, window.location.href).href : (canonical || window.location.href.split('#')[0]);
  const payload = eventSharePayload(button, url);
  try {
    window.EventCounts?.share(url);
    if (navigator.share) {
      await navigator.share(payload);
      return;
    }
    await navigator.clipboard.writeText(payload.text ? `${payload.text}\n\n${url}` : url);
    showToast(payload.text ? 'Testo e link copiati.' : 'Link copiato.');
  } catch (error) {
    if (error?.name !== 'AbortError') {
      showToast('Condivisione non disponibile.');
    }
  }
}

document.querySelectorAll('[data-share]').forEach((button) => {
  button.addEventListener('click', () => shareContent(button));
});

document.querySelectorAll('[data-toast]').forEach((button) => {
  button.addEventListener('click', () => {
    toast.textContent = button.dataset.toast;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
  });
});
document.querySelectorAll('[data-dialog]').forEach((button) => {
  button.addEventListener('click', () => document.getElementById(button.dataset.dialog).showModal());
});
document.querySelectorAll('.segmented button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelector('.segmented .is-selected')?.classList.remove('is-selected');
    button.classList.add('is-selected');
  });
});

const printButton = document.querySelector('[data-print]');
if (printButton) {
  printButton.addEventListener('click', () => {
    const details = [...document.querySelectorAll('details')];
    const previouslyOpen = new Set(details.filter((item) => item.open));
    details.forEach((item) => { item.open = true; });

    const restoreDetails = () => {
      details.forEach((item) => { item.open = previouslyOpen.has(item); });
      window.removeEventListener('afterprint', restoreDetails);
    };

    if (window.GiuPageNative && typeof window.GiuPageNative.print === 'function') {
      window.GiuPageNative.print();
      window.setTimeout(restoreDetails, 1500);
    } else {
      window.addEventListener('afterprint', restoreDetails);
      window.print();
    }
  });
}

const eventList = document.querySelector('[data-events-list]');
const eventCount = document.querySelector('[data-results-count]');
const eventEmpty = document.querySelector('[data-empty-state]');
const eventLoader = document.querySelector('[data-events-loader]');
let allEvents = [];
let textTerms = [];
let visibleLimit = 24;
let filteredEvents = [];
let autoLoadScheduled = false;
const searchCache = new WeakMap();
function plainSearch(value){return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it');}
function setTextFilter(value){textTerms=[...new Set(plainSearch(value).split(/[\s,;]+/).filter(Boolean))];}
function matchesText(item){
 if(!textTerms.length)return true;
 let haystack=searchCache.get(item);
 if(haystack===undefined){haystack=plainSearch([item.title,eventCardDescription(item)].filter(Boolean).join(' '));searchCache.set(item,haystack);}
 return textTerms.every(word=>haystack.includes(word));
}
document.querySelector('#event-text-filter')?.addEventListener('input',e=>{setTextFilter(e.target.value);visibleLimit=24;renderEvents();});
document.querySelector('#clear-event-text')?.addEventListener('click',()=>{const field=document.querySelector('#event-text-filter');field.value='';setTextFilter('');visibleLimit=24;renderEvents();field.focus();});

const baseCategoryNames=['Cinema','Convegni','Danza','Enogastronomia','Feste tradizionali','Festival','Fiere e mercatini','Interesse locale','Laboratori didattici','Manifestazioni sportive','Manifestazioni veliche','Mostre','Musica','Rievocazioni','Spettacoli teatrali','Sostenibile','Storia','Strada del vino e dei sapori','Motoraduni','Altri eventi'];
const categoryNames=[...baseCategoryNames];
const selectedCategories=new Set(categoryNames);
const favoriteCategories=new Set();
function eventCategories(item){const categories=(item.categories||[]).filter(c=>categoryNames.includes(c));return categories.length?categories:['Altri eventi'];}
function matchesCategory(item){return eventCategories(item).some(c=>selectedCategories.has(c));}
// Reuse the favorite heart shape from My Emby's FavoriteHeartView (read-only).
const categoryHeart='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21C10 19 2 13 2 7.5C2 1.8 8.5 .5 12 5.5C15.5 .5 22 1.8 22 7.5C22 13 14 19 12 21Z"/></svg>';
function currentFavoriteCategories(){return categoryNames.filter(c=>favoriteCategories.has(c));}
function refreshFavoriteControls(){
  const favorites=currentFavoriteCategories();
  const selected=favorites.filter(c=>selectedCategories.has(c)).length;
  const group=document.querySelector('#category-favorites');
  if(group){
    group.disabled=!favorites.length;
    // Checked means ONLY favorites, not "favorites included among all".
    group.checked=!!favorites.length&&selected===favorites.length&&selectedCategories.size===favorites.length;
    group.indeterminate=selected>0&&!group.checked&&selectedCategories.size<categoryNames.length;
  }
  document.querySelectorAll('[data-category-favorite]').forEach(button=>{
    const category=categoryNames[Number(button.dataset.categoryFavorite)];
    const favorite=favoriteCategories.has(category);
    button.setAttribute('aria-pressed',String(favorite));
    button.setAttribute('aria-label',`${favorite?'Rimuovi':'Aggiungi'} ${category} ${favorite?'dai':'ai'} preferiti`);
  });
}
function refreshCategories(){
  const eligible=allEvents.filter(matchesText).filter(e=>eventMatchesArea(e,activeArea)&&eventOccursInPeriod(e,activePeriod));
  document.querySelector('#category-selection').textContent=selectedCategories.size===categoryNames.length?'Tutte le categorie':selectedCategories.size===0?'Nessuna categoria':selectedCategories.size===1?[...selectedCategories][0]:`${selectedCategories.size} categorie selezionate`;
  document.querySelector('#category-total').textContent=eligible.filter(matchesCategory).length;
  const all=document.querySelector('#category-all');
  all.checked=selectedCategories.size===categoryNames.length;
  all.indeterminate=selectedCategories.size>0&&selectedCategories.size<categoryNames.length;
  document.querySelector('#category-options').innerHTML=categoryNames.map((c,i)=>`<div class="category-option"><label><input type="checkbox" data-category="${i}" ${selectedCategories.has(c)?'checked':''}><span>${escapeHtml(c)}</span></label><button type="button" class="category-favorite" data-category-favorite="${i}" aria-pressed="false" aria-label="Aggiungi ${escapeHtml(c)} ai preferiti">${categoryHeart}</button><span class="category-badge">${eligible.filter(e=>eventCategories(e).includes(c)).length}</span></div>`).join('');
  refreshFavoriteControls();
}
document.querySelector('#category-all')?.addEventListener('change',e=>{selectedCategories.clear();if(e.target.checked)categoryNames.forEach(c=>selectedCategories.add(c));saveEventFilters();renderEvents();});
document.querySelector('#category-options')?.addEventListener('change',e=>{const c=categoryNames[Number(e.target.dataset.category)];if(!c)return;if(e.target.checked)selectedCategories.add(c);else selectedCategories.delete(c);saveEventFilters();renderEvents();});
document.querySelector('#category-options')?.addEventListener('click',e=>{
  const button=e.target.closest('[data-category-favorite]');
  if(!button)return;
  const c=categoryNames[Number(button.dataset.categoryFavorite)];
  if(!c)return;
  if(favoriteCategories.has(c))favoriteCategories.delete(c);else favoriteCategories.add(c);
  saveEventFilters();
  // A heart changes the preference only: retain rows, focus and event cards.
  refreshFavoriteControls();
});
document.querySelector('#category-favorites')?.addEventListener('change',e=>{
  selectedCategories.clear();
  categoryNames.filter(c=>favoriteCategories.has(c)===e.target.checked).forEach(c=>selectedCategories.add(c));
  saveEventFilters();renderEvents();
});

let activeArea = 'all';
let activePeriod = 'all';
const filterStorageKey = 'giu-page:eventi:filters:v1';
let filtersRestored = false;
let categoryAliases = window.EVENTS_DATA?.categoryAliases || {};

function canonicalCategory(value) {
  const label = String(value).trim().replace(/\s+/g, ' ');
  return categoryAliases[label.toLowerCase()] || label;
}

function readEventFilters() {
  try {
    const saved = JSON.parse(localStorage.getItem(filterStorageKey));
    if (saved?.version !== 1) return null;
    if (saved.area === 'mare') saved.area = 'veneto';
    if (!['all', 'friuli', 'veneto', 'austria'].includes(saved.area)) return null;
    if (saved.categories !== null && (!Array.isArray(saved.categories) || !saved.categories.every(c=>typeof c === 'string'))) return null;
    if (saved.favoriteCategories !== undefined && (!Array.isArray(saved.favoriteCategories) || !saved.favoriteCategories.every(c=>typeof c === 'string'))) return null;
    if (saved.period !== null && (!Array.isArray(saved.period) || saved.period.length !== 2 || !saved.period.every(d=>typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))) return null;
    return saved;
  } catch (_) { return null; }
}

function currentEventFilters() {
  return {
    version: 1,
    area: activeArea,
    // Store dates, not weekday1/weekend1: their meaning changes every week.
    period: activePeriod === 'all' ? null : eventPeriods[activePeriod] || null,
    categories: selectedCategories.size === categoryNames.length ? null : [...selectedCategories],
    favoriteCategories: [...favoriteCategories]
  };
}

function restoreEventFilters(saved) {
  if (!saved) return;
  activeArea = saved.area;
  activePeriod = saved.period === null ? 'all' : Object.keys(eventPeriods).find(id=>
    eventPeriods[id][0] === saved.period[0] && eventPeriods[id][1] === saved.period[1]) || 'all';
  selectedCategories.clear();
  const categories = saved.categories === null ? categoryNames : saved.categories.map(canonicalCategory);
  categories.filter(c=>categoryNames.includes(c)).forEach(c=>selectedCategories.add(c));
  favoriteCategories.clear();
  // Keep temporarily absent categories so their hearts return in a later catalogue.
  (saved.favoriteCategories || []).map(canonicalCategory).forEach(c=>favoriteCategories.add(c));
}

function saveEventFilters() {
  if (!eventList) return;
  try { localStorage.setItem(filterStorageKey, JSON.stringify(currentEventFilters())); }
  catch (_) { /* Storage disabled/full: filters still work in this page. */ }
}

const eventsServiceBase = 'https://giu-page-eventi-update.docile-aspen-8173.chatgpt.site';
let eventPeriods = {
  weekday1: ['2026-08-31', '2026-09-04'],
  sat1: ['2026-09-05', '2026-09-05'],
  sun1: ['2026-09-06', '2026-09-06'],
  weekday2: ['2026-09-07', '2026-09-11'],
  sat2: ['2026-09-12', '2026-09-12'],
  sun2: ['2026-09-13', '2026-09-13']
};

function configureEventPeriods(data) {
  if (!Array.isArray(data?.periods) || !data.periods.length) return;
  const periods = data.periods.filter(p=>!p.id.startsWith('sun')).map(p=>{
    if(!p.id.startsWith('sat')) return p;
    const end = data.periods.find(s=>s.id===p.id.replace('sat','sun'))?.to || p.to;
    const startDate=new Date(p.from+'T12:00:00'),endDate=new Date(end+'T12:00:00');
    const month=d=>d.toLocaleDateString('it-IT',{month:'short'});
    const label=startDate.getMonth()===endDate.getMonth()?`${startDate.getDate()}–${endDate.getDate()} ${month(endDate)}`:`${startDate.getDate()} ${month(startDate)}–${endDate.getDate()} ${month(endDate)}`;
    return {...p,id:p.id.replace('sat','weekend'),to:end,label};
  });
  eventPeriods = Object.fromEntries(periods.map((period) => [period.id, [period.from, period.to]]));
  const row = document.querySelector('[data-day-filters]');
  if (!row) return;
  row.innerHTML = '<button class="filter-button is-selected" type="button" data-period="all">Tutti</button>' + periods
    .map((period) => `<button class="filter-button filter-button--${period.id.startsWith('weekday')?'austria':'friuli'}" type="button" data-period="${escapeHtml(period.id)}">${escapeHtml(period.label)}</button>`)
    .join('');
  bindEventFilters('[data-day-filters] [data-period]', 'period', (value) => { activePeriod = value; });
}

function configureFreshness(data) {
  const title = document.querySelector('#titolo-pagina');
  const meta = document.querySelector('[data-event-meta]');
  if (title && data?.range) {
    title.textContent = `Eventi dal ${longDate(data.range.from)} a ${longDate(data.range.to)}`;
    document.title = `${title.textContent} | Giu Page`;
  }
  if (meta) {
    const checked = data?.generatedAt ? new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(data.generatedAt)) : 'non indicato';
    const coverage = data?.friuliPartial ? ' · aggiornamento parziale per il Friuli' : '';
    meta.textContent = `${data?.events?.length || 0} eventi · ultimo controllo ${checked}${coverage}`;
  }
}

const nativeRefresh = document.querySelector('[data-native-refresh]');
const nativeRefreshButton = document.querySelector('[data-native-refresh-button]');
if (window.GiuPageNative && typeof window.GiuPageNative.requestEventRefresh === 'function') {
  if (nativeRefresh) nativeRefresh.hidden = false;
  nativeRefreshButton?.addEventListener('click', () => {
    nativeRefreshButton.disabled = true;
    nativeRefreshButton.textContent = 'Aggiornamento richiesto…';
    try {
      window.GiuPageNative.requestEventRefresh();
      showToast('Richiesta inviata. Riapri Eventi tra qualche minuto.');
    } catch (_) {
      showToast('Impossibile avviare l’aggiornamento.');
    }
    window.setTimeout(() => {
      nativeRefreshButton.disabled = false;
      nativeRefreshButton.textContent = 'Aggiorna eventi';
    }, 15000);
  });
}

function eventTimeLabel(value) {
  if (!value || !value.includes('T')) return '';
  return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

function shortDate(value) {
  const date = new Date(`${value}T12:00:00+02:00`);
  return new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
    .format(date).replace('.', '');
}

function longDate(value) {
  const date = new Date(`${value}T12:00:00+02:00`);
  return new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

function eventDateLabel(item) {
  if (item.dateLabel) return item.dateLabel;
  const start = item.startDate?.slice(0, 10);
  const end = item.endDate?.slice(0, 10) || start;
  if (!start) return '';
  return start === end ? shortDate(start) : `da ${shortDate(start)} a ${shortDate(end)}`;
}

function eventOccursInPeriod(item, period) {
  if (period === 'all') return true;
  const [rangeStart, rangeEnd] = eventPeriods[period];
  const occurrences = item.occurrenceDates || [];
  if (occurrences.length) return occurrences.some((date) => date >= rangeStart && date <= rangeEnd);
  const start = item.startDate?.slice(0, 10);
  const end = item.endDate?.slice(0, 10) || start;
  return Boolean(start && start <= rangeEnd && end >= rangeStart);
}

function eventMatchesArea(item, area) {
  return area === 'all' || (item.zones || [item.zone]).includes(area);
}

function normalizeSearch(value) {
  const key = String(value || '');
  if (normalizedSearchCache.has(key)) return normalizedSearchCache.get(key);
  const result = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('it');
  if (normalizedSearchCache.size >= 5000) normalizedSearchCache.clear();
  normalizedSearchCache.set(key, result);
  return result;
}
const normalizedSearchCache = new Map();

function normalizedEventTitle(value) {
  return normalizeSearch(value).replace(/[^a-z0-9]+/g, ' ').trim();
}

function normalizedEventTitleBase(value) {
  const base = String(value || '').split(/\s[-–—]\s|:\s|\.\s/)[0];
  return normalizedEventTitle(base);
}

function eventSourceHost(item) {
  try {
    return new URL(item.sourceUrl).hostname.replace(/^www\./, '');
  } catch (_) {
    return '';
  }
}

function eventLocationsAreCompatible(first, second) {
  const firstCity = normalizeSearch(first.city).trim();
  const secondCity = normalizeSearch(second.city).trim();
  if (!firstCity || !secondCity) return false;
  if (firstCity === secondCity) return true;

  const genericCity = 'friuli venezia giulia';
  const genericItem = firstCity === genericCity ? first : secondCity === genericCity ? second : null;
  const specificCity = firstCity === genericCity ? secondCity : secondCity === genericCity ? firstCity : '';
  if (!genericItem || !specificCity) return false;
  const placeName = specificCity.split(' ')[0];
  const genericText = normalizeSearch([
    genericItem.title, genericItem.locationLabel, genericItem.venue, genericItem.description,
    ...(genericItem.detailParagraphs || [])
  ].join(' '));
  return placeName.length >= 4 && genericText.includes(placeName);
}

function eventDates(item) {
  const occurrences = item.occurrenceDates || [];
  if (occurrences.length) return occurrences;
  const start = item.startDate?.slice(0, 10);
  const end = item.endDate?.slice(0, 10) || start;
  return start ? [start, end] : [];
}

function eventDateRangesOverlap(first, second) {
  const firstDates = eventDates(first);
  const secondDates = eventDates(second);
  if (!firstDates.length || !secondDates.length) return false;
  if (first.occurrenceDates?.length && second.occurrenceDates?.length) {
    const secondDateSet = new Set(secondDates);
    return firstDates.some((date) => secondDateSet.has(date));
  }
  const firstStart = firstDates[0];
  const firstEnd = firstDates[firstDates.length - 1];
  const secondStart = secondDates[0];
  const secondEnd = secondDates[secondDates.length - 1];
  return firstStart <= secondEnd && secondStart <= firstEnd;
}

function isGenericImportedEvent(item) {
  return /^(evento pubblicato da|evento in austria\b)/i.test(String(item.description || '').trim());
}

function areDuplicateEvents(first, second) {
  if (!eventLocationsAreCompatible(first, second) || !eventDateRangesOverlap(first, second)) return false;

  const firstTitle = normalizedEventTitle(first.title);
  const secondTitle = normalizedEventTitle(second.title);
  if (!firstTitle || !secondTitle) return false;
  if (firstTitle === secondTitle) return true;

  const titleContainsOther = firstTitle.includes(secondTitle) || secondTitle.includes(firstTitle);
  if (titleContainsOther && isGenericImportedEvent(first) !== isGenericImportedEvent(second)) return true;

  const firstBase = normalizedEventTitleBase(first.title);
  const secondBase = normalizedEventTitleBase(second.title);
  const matchingBase = firstBase.length >= 10 && secondBase.length >= 10
    && (firstBase.includes(secondBase) || secondBase.includes(firstBase));
  const firstHost = eventSourceHost(first);
  const secondHost = eventSourceHost(second);
  return matchingBase && firstHost && secondHost && firstHost !== secondHost;
}

function eventQualityScore(item) {
  const programItems = (item.program || []).reduce((total, group) => total + (group.items || []).length, 0);
  return (item.image || item.imageRemoteUrl || item.imageServiceUrl ? 5 : 0)
    + Math.min((item.sources || []).length, 4)
    + Math.min((item.detailParagraphs || []).length, 6)
    + Math.min(programItems, 5)
    + (isGenericImportedEvent(item) ? 0 : 4);
}

function mergeDuplicateEvents(first, second) {
  const primary = eventQualityScore(first) >= eventQualityScore(second) ? first : second;
  const secondary = primary === first ? second : first;
  const sourcesByUrl = new Map([...(primary.sources || []), ...(secondary.sources || [])]
    .filter((source) => source?.url)
    .map((source) => [source.url, source]));
  return {
    ...primary,
    occurrenceDates: [...new Set([...eventDates(first), ...eventDates(second)])].sort(),
    zones: [...new Set([...(primary.zones || [primary.zone]), ...(secondary.zones || [secondary.zone])].filter(Boolean))],
    sources: [...sourcesByUrl.values()]
  };
}

function deduplicateEvents(events) {
  const unique = [];
  const byCity = new Map();
  const cityOf = item => normalizeSearch(item.city).trim();
  const generic = 'friuli venezia giulia';
  function add(city, index) {
    if (!byCity.has(city)) byCity.set(city, new Set());
    byCity.get(city).add(index);
  }
  for (const item of events) {
    const city = cityOf(item);
    // Generic regional entries may match any town; preserve original match order.
    const candidates = city === generic ? unique.map((_, index) => index)
      : [...new Set([...(byCity.get(city) || []), ...(byCity.get(generic) || [])])].sort((a,b)=>a-b);
    const index = candidates.find(index => areDuplicateEvents(unique[index], item));
    if (index === undefined) { add(city, unique.length); unique.push(item); }
    else {
      const previousCity = cityOf(unique[index]);
      unique[index] = mergeDuplicateEvents(unique[index], item);
      const nextCity = cityOf(unique[index]);
      if (previousCity !== nextCity) { byCity.get(previousCity)?.delete(index); add(nextCity, index); }
    }
  }
  return unique;
}

function updateFilterCounts() {
  document.querySelectorAll('[data-area-filters] [data-area], [data-day-filters] [data-period]').forEach((button) => {
    const area = button.dataset.area;
    const count = allEvents.filter(matchesText).filter(matchesCategory).filter((item) => area
      ? eventMatchesArea(item, area) && eventOccursInPeriod(item, activePeriod)
      : eventMatchesArea(item, activeArea) && eventOccursInPeriod(item, button.dataset.period)
    ).length;
    button.dataset.label ||= button.textContent.trim();
    button.innerHTML = `${escapeHtml(button.dataset.label)} <span class="filter-count" data-count="${count}" aria-hidden="true">${count}</span>`;
    button.setAttribute('aria-label', `${button.dataset.label}, ${count} ${count === 1 ? 'evento' : 'eventi'}`);
    button.setAttribute('aria-pressed', String(area ? area === activeArea : button.dataset.period === activePeriod));
    button.classList.toggle('is-selected', area ? area === activeArea : button.dataset.period === activePeriod);
  });
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function combinedCostAndBooking(item) {
  const cost = item.admission?.label || 'Costo non indicato';
  const booking = item.booking?.label || 'Prenotazione non indicata';
  return `${cost} · ${booking}`;
}

function eventNotes(item) {
  if (item.notesSummary) return item.notesSummary;
  if (item.cardNote) return item.cardNote;
  if (item.practicalNotes?.length) return item.practicalNotes[0];
  return 'Nessuna nota aggiuntiva pubblicata.';
}

function eventRating(item) {
  const value = Number(item.rating?.value);
  const count = Number(item.rating?.count);
  if (!(value >= 1 && value <= 5 && count > 0)) return '';
  const stars = Array.from({ length: 5 }, (_, index) => index + 1 <= Math.round(value) ? '★' : '☆').join('');
  return `<p class="event-rating" aria-label="Valutazione ${value.toFixed(1)} su 5, ${count} recensioni"><span>${stars}</span><b>${value.toFixed(1)}</b><small>${count} recensioni</small></p>`;
}

function eventDetailPath(item) {
  return `dettaglio/${encodeURIComponent(item.slug)}/index.html`;
}

function eventMapsUrl(item) {
  const raw = item.mapsUrl || '';
  try {
    const url = new URL(raw);
    const destination = url.searchParams.get('destination') || url.searchParams.get('query');
    if (!destination) return raw;
    const directions = new URL('https://www.google.com/maps/dir/');
    directions.searchParams.set('api', '1');
    directions.searchParams.set('destination', destination);
    directions.searchParams.set('travelmode', 'driving');
    return directions.href;
  } catch (_) {
    return raw;
  }
}

function androidMapsIntentUrl(webUrl) {
  try {
    const url = new URL(webUrl);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('google.com')) return webUrl;
    return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
  } catch (_) {
    return webUrl;
  }
}

function androidGeoUrl(webUrl) {
  try {
    const destination = new URL(webUrl).searchParams.get('destination');
    return destination ? `geo:0,0?q=${encodeURIComponent(destination)}` : webUrl;
  } catch (_) {
    return webUrl;
  }
}

function applyAndroidMapLinks() {
  if (!/Android/i.test(navigator.userAgent)) return;
  const inGiuPageApp = Boolean(window.GiuPageNative);
  document.querySelectorAll('a[data-map-link]').forEach((link) => {
    const webUrl = link.dataset.webMapsUrl || eventMapsUrl({ mapsUrl: link.href });
    link.dataset.webMapsUrl = webUrl;
    link.href = inGiuPageApp ? androidGeoUrl(webUrl) : androidMapsIntentUrl(webUrl);
    link.removeAttribute('target');
  });
}

const cardDescriptionCache = new WeakMap();
function eventCardDescription(item) {
  if (!cardDescriptionCache.has(item)) cardDescriptionCache.set(item, buildEventCardDescription(item));
  return cardDescriptionCache.get(item);
}

function buildEventCardDescription(item) {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const original = clean(item.description);
  if (!original) return '';
  const places = [...new Set([item.locationLabel, item.venue, item.address, item.city])]
    .filter(value => typeof value === 'string' && value.trim().length > 2)
    .map(clean).sort((a, b) => b.length - a.length);
  // Most summaries are already prose: avoid compiling location patterns for
  // every event during the first text search over the full catalogue.
  const beginsWithDate = /^(?:(?:dal?|il|i)\s+)?(?:(?:lun(?:ed[iì])?|mar(?:ted[iì])?|mer(?:coled[iì])?|gio(?:ved[iì])?|ven(?:erd[iì])?|sab(?:ato)?|dom(?:enica)?)[.,]?\s*)?\d{1,2}\b/i.test(original);
  const locationStart = original.replace(/^(?:a|presso)\s+/i, '').toLowerCase();
  if (!beginsWithDate && !places.some(place => locationStart.startsWith(place.toLowerCase()))) return original;
  const months = 'gen(?:naio)?|feb(?:braio)?|mar(?:zo)?|apr(?:ile)?|mag(?:gio)?|giu(?:gno)?|lug(?:lio)?|ago(?:sto)?|set(?:tembre)?|ott(?:obre)?|nov(?:embre)?|dic(?:embre)?';
  const weekday = '(?:lun(?:ed[iì])?|mar(?:ted[iì])?|mer(?:coled[iì])?|gio(?:ved[iì])?|ven(?:erd[iì])?|sab(?:ato)?|dom(?:enica)?)';
  const day = `(?:${weekday}[.,]?\\s*)?\\d{1,2}[°º]?`;
  const date = `(?:${day}(?:\\s*(?:[-–—]|al|e|,)\\s*${day})*\\s*(?:di\\s+)?(?:${months})\\b\\.?(?:\\s+\\d{4})?|${day}[/.]\\d{1,2}[/.]\\d{2,4}\\b)`;
  const dateIntro = new RegExp(`^(?:(?:dal?|il|i)\\s+)?${date}(?:\\s*(?:[-–—]|al|e)\\s*${date})?`, 'i');
  const separators = /^[\s,;:.·|–—-]+/;
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function placePrefix(text) {
    const start = text.replace(/^(?:a|presso)\s+/i, '').toLowerCase();
    for (const place of places) {
      if (!start.startsWith(place.toLowerCase())) continue;
      const pattern = new RegExp(`^(?:(?:a|presso)\\s+)?${escape(place).replace(/\s+/g, '\\s+')}($|[\\s,;:.·|–—-])`, 'i');
      const match = text.match(pattern);
      if (!match) continue;
      const remainder = text.slice(match[0].length).replace(separators, '');
      // A standalone heading may be dropped; a subject such as "Udine ospita"
      // belongs to the sentence and must keep its place name.
      if (!remainder || /[,;:.·|–—-]/.test(match[1]) || /^[A-ZÀ-Ý«“"']/.test(remainder)) {
        return { length: match[0].length, remainder };
      }
    }
    return null;
  }
  function datePrefix(text) {
    const match = text.match(dateIntro);
    if (!match) return null;
    const years = match[0].match(/\b\d{4}\b/g) || [];
    const first = Number(String(item.startDate || '').slice(0, 4));
    const last = Number(String(item.endDate || item.startDate || '').slice(0, 4));
    if (years.some(year => first && (Number(year) < first || Number(year) > last))) return null;
    const remainder = text.slice(match[0].length).replace(separators, '');
    // Do not cut a date list halfway through (e.g. 18 e 25 marzo, 15 e 22 aprile).
    const incomplete = /^(?:\d|(?:e|al)\s+\d)/i.test(remainder) && !/^\d{1,2}[.:]\d{2}\b/.test(remainder);
    return { length: match[0].length, remainder, incomplete };
  }
  const introductoryDate = datePrefix(original);
  const introductoryPlace = introductoryDate ? null : placePrefix(original);
  if (!introductoryDate && !introductoryPlace) return original;
  const metadataLine = /^(?:(?:alle|dalle|ore|h\.?|programma|info(?:rmazioni)?|contatti|ingresso|prenotazioni|biglietti|presentazione)\b|\d{1,2}[.:]\d{2}\b)/i;
  const weekdayDate = new RegExp(`^(?:(?:dal?|il)\\s+)?${weekday}[.,]?\\s*\\d{1,2}\\b`, 'i');
  // Prefer real descriptive prose already extracted from the same source.
  // No generic replacement summary, generated text or changes to the catalogue.
  const parts = [];
  let length = 0;
  for (const value of item.detailParagraphs || []) {
    const text = clean(value);
    if (datePrefix(text) || weekdayDate.test(text) || placePrefix(text) || metadataLine.test(text)) {
      if (parts.length) break;
      continue;
    }
    if (text.length < 30 || (text.length < 60 && !/[.!?…]$/.test(text))) continue;
    parts.push(text);
    length += text.length;
    if (length >= 280) break;
  }
  const prose = parts.join(' ');
  if (!prose && introductoryDate?.incomplete) return original;
  let description = prose || (introductoryDate || introductoryPlace).remainder;
  if (!prose) {
    description = description.replace(/^(?:(?:alle|dalle)(?:\s+ore)?|ore|h\.?)\s*\d{1,2}(?:[.:]\d{2})?(?:\s*(?:alle(?:\s+ore)?|al|[-–—])\s*(?:\d{1,2}(?:[.:]\d{2})?|tramonto))?\b[\s,;:.–—-]*/i, '');
    for (let i = 0; i < 3; i++) {
      const place = placePrefix(description);
      if (!place) break;
      description = place.remainder;
    }
  }
  description = clean(description);
  if (!description || description.length < 20) return original;
  description = description[0].toLocaleUpperCase('it') + description.slice(1);
  if (description.length <= 280) return description;
  const cut = description.slice(0, 277).replace(/\s+\S*$/, '').replace(/[\s,;:–—-]+$/, '');
  return `${cut}…`;
}

function eventCardsMarkup(items, offset = 0) {
  return items.map((item, index) => {
    index += offset;
    const days = eventDateLabel(item);
    const startTime = eventTimeLabel(item.startDate);
    const zone = item.zone || 'friuli';
    const information = [
      ['Costi e prenotazioni', combinedCostAndBooking(item)],
      ['Programma', item.programStatus?.label || 'Da verificare'],
      ['In caso di maltempo', item.weatherPlan || 'Nessuna indicazione specifica pubblicata.'],
      ['Note', eventNotes(item)]
    ].map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');
    const imageCandidates = eventImageCandidates(item);
    const imageUrl = imageCandidates.shift();
    const detailPath = eventDetailPath(item);
    const mapsUrl = eventMapsUrl(item);
    const image = imageUrl ? `<a class="event-card__media" href="${escapeHtml(detailPath)}" aria-label="Apri pagina: ${escapeHtml(item.title)}">
      <img src="${escapeHtml(imageUrl)}" data-image-fallbacks="${encodeURIComponent(JSON.stringify(imageCandidates))}" alt="${escapeHtml(item.imageAlt || item.title)}" width="640" height="360" loading="${index === 0 ? 'eager' : 'lazy'}" fetchpriority="${index === 0 ? 'high' : 'low'}" decoding="async">
    </a>` : '';
    return `<article class="event-card event-card--${escapeHtml(zone)}" data-searchable>
      <h3><a href="${escapeHtml(detailPath)}">${escapeHtml(item.title)}</a></h3>
      ${image}
      <div class="event-card__date"><img src="assets/icons/calendar-days.svg" alt=""><span>${days}${startTime ? ` · dalle ${startTime}` : ''}</span></div>
      <a class="event-card__location" href="${escapeHtml(mapsUrl)}" data-map-link target="_blank" rel="noopener" aria-label="Apri su Google Maps: ${escapeHtml(item.locationLabel)}">
        <img src="assets/icons/map-pin.svg" alt="">
        <span>${escapeHtml(item.locationLabel)}</span>
        <b>Apri Maps</b>
      </a>
      <div class="event-card__body">
        <details class="event-card__expand">
          <summary><span class="event-card__expand-label">Espandi</span><span class="event-card__collapse-label">Riduci</span><img src="assets/icons/chevron-down.svg" alt=""></summary>
          <div class="event-card__remainder">
        ${eventRating(item)}
        <p class="event-card__description">${escapeHtml(eventCardDescription(item))}</p>
        <dl class="event-card__info">${information}</dl>
<details class="event-categories"><summary>Categorie <span class="category-badge">${eventCategories(item).length}</span><span class="category-chevron" aria-hidden="true">⌄</span></summary><ul>${eventCategories(item).map(c=>`<li>${escapeHtml(c)}</li>`).join('')}</ul></details>
        <div class="event-card__actions">
          <a class="event-card__button event-card__button--primary" href="${escapeHtml(detailPath)}"><img src="assets/icons/file-text.svg" alt="">Apri pagina</a>
          <button class="event-card__button event-card__button--share" type="button" data-share-event data-share-url="${escapeHtml(item.shareUrl || detailPath)}" data-share-title="${escapeHtml(item.title)}" data-share-text="${escapeHtml(item.shareDescription || item.description)}"><img src="assets/icons/share-2.svg" alt="">Condividi</button>
        </div>
        ${window.EventCounts?.markup(item.slug) || ''}
          </div>
        </details>
      </div>
    </article>`;
  }).join('');
}

function updateEventLoader() {
  if (!eventLoader) return;
  eventLoader.hidden = visibleLimit >= filteredEvents.length;
  scheduleAutoEvents();
}

function appendEventBatch() {
  if (!eventList || visibleLimit >= filteredEvents.length) return;
  const start = visibleLimit;
  const end = Math.min(start + 24, filteredEvents.length);
  // Append below the existing cards: preserve nodes, open categories and focus.
  eventList.insertAdjacentHTML('beforeend', eventCardsMarkup(filteredEvents.slice(start, end), start));
  visibleLimit = end;
  updateEventLoader();
  applyAndroidMapLinks();
  window.EventCounts?.refresh();
  if (activeQuery.length >= 2 && searchInput) {
    collectSearchResults({ keepCurrent: true });
  }
}

function scheduleAutoEvents() {
  if (autoLoadScheduled || !eventLoader || eventLoader.hidden) return;
  autoLoadScheduled = true;
  requestAnimationFrame(() => {
    autoLoadScheduled = false;
    if (eventLoader.hidden) return;
    if (eventLoader.getBoundingClientRect().top <= window.innerHeight + 800) appendEventBatch();
  });
}

if (eventLoader) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) scheduleAutoEvents();
    }, { rootMargin: '0px 0px 800px 0px' });
    observer.observe(eventLoader);
  } else {
    window.addEventListener('scroll', scheduleAutoEvents, { passive: true });
  }
  window.addEventListener('resize', scheduleAutoEvents, { passive: true });
}

function renderEvents() {
  if (!eventList) return;
  filteredEvents = allEvents.filter(matchesText).filter((item) =>
    eventMatchesArea(item, activeArea) && eventOccursInPeriod(item, activePeriod) && matchesCategory(item)
  ).sort((a, b) => (a.distanceFromTarcentoKm ?? 9999) - (b.distanceFromTarcentoKm ?? 9999));
  eventList.innerHTML = eventCardsMarkup(filteredEvents.slice(0, visibleLimit));
  updateEventLoader();
  applyAndroidMapLinks();
  window.EventCounts?.refresh();
  if (eventCount) eventCount.textContent = `${filteredEvents.length} ${filteredEvents.length === 1 ? 'evento mostrato' : 'eventi mostrati'}`;
  updateFilterCounts();
  refreshCategories();
  if (eventEmpty) {
    eventEmpty.hidden = filteredEvents.length !== 0;
    if (!filteredEvents.length) {
      const areaLabel = { all: 'le zone selezionate', friuli: 'il Friuli', veneto: 'il Veneto', mare: 'il Mare', austria: 'l’Austria' }[activeArea];
      eventEmpty.textContent = `Nessun evento trovato per testo, zona, periodo e categorie selezionati. Prova a cambiare un filtro.`;
    }
  }
  if (activeQuery.length >= 2 && searchInput) collectSearchResults();


}

function bindEventFilters(selector, dataName, onChange) {
  document.querySelectorAll(selector).forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll(selector).forEach((item) => item.classList.toggle('is-selected', item === button));
      onChange(button.dataset[dataName]);
      saveEventFilters();
      visibleLimit=24;
      renderEvents();
    });
  });
}

bindEventFilters('[data-area-filters] [data-area]', 'area', (value) => { activeArea = value; });
bindEventFilters('[data-day-filters] [data-period]', 'period', (value) => { activePeriod = value; });

eventList?.addEventListener('click', (event) => {
  const shareButton = event.target.closest('[data-share-event]');
  if (shareButton) shareContent(shareButton);
});
eventList?.addEventListener('error', (event) => {
  if (!event.target.matches('.event-card__media img')) return;
  const image = event.target;
  let candidates = [];
  try { candidates = JSON.parse(decodeURIComponent(image.dataset.imageFallbacks || '[]')); } catch (_) {}
  const next = candidates.shift();
  if (next) {
    image.dataset.imageFallbacks = encodeURIComponent(JSON.stringify(candidates));
    image.src = next;
  } else image.closest('.event-card__media')?.remove();
}, true);

let activeEventsDataSignature = '';
let activeEventsDataTimestamp = 0;

function eventsDataSignature(data) {
  const events = data?.events || [];
  return [data?.generatedAt || '', events.length, events[0]?.slug || '', events[events.length - 1]?.slug || ''].join('|');
}

function eventsDataTimestamp(data) {
  const timestamp = Date.parse(data?.generatedAt || '');
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function catalogueIsPublished(data, metadata) {
  return Boolean(data?.generatedAt && data.generatedAt === metadata?.eventsGeneratedAt
    && data.events?.length === metadata.eventCount);
}

function eventHasEnded(item, now = new Date()) {
  const rawEnd = item.endDate || item.startDate;
  if (!rawEnd) return false;
  const hasExplicitEndTime = Boolean(item.endDate && item.endDate.length > 10);
  const end = new Date(hasExplicitEndTime ? rawEnd : `${rawEnd.slice(0, 10)}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end < now;
}

function eventImageCandidates(item) {
  return [...new Set([item.thumbnail, item.image, item.imageServiceUrl, item.imageRemoteUrl].filter(Boolean))];
}

function applyEventsData(data) {
  if (!data?.events) throw new Error('Dati non disponibili');
  const saved = filtersRestored ? currentEventFilters() : readEventFilters();
  categoryAliases = { ...categoryAliases, ...data.categoryAliases };

  allEvents = deduplicateEvents(data.events).filter((item) => !eventHasEnded(item)).map(item=>({
    ...item, categories: [...new Set((item.categories || []).map(canonicalCategory))]
  }));

  // Rebuild from each catalogue so obsolete foreign labels cannot linger at zero.
  categoryNames.splice(0, categoryNames.length, ...baseCategoryNames);
  selectedCategories.clear();
  categoryNames.forEach(c=>selectedCategories.add(c));
  for (const item of allEvents) for (const c of item.categories || []) { if (!categoryNames.includes(c)) { categoryNames.push(c); selectedCategories.add(c); } }
  categoryNames.sort((a,b)=>a.localeCompare(b, "it"));
  activeEventsDataSignature = eventsDataSignature(data);
  activeEventsDataTimestamp = eventsDataTimestamp(data);
  configureEventPeriods(data);
  restoreEventFilters(saved);
  filtersRestored = true;
  configureFreshness({ ...data, events: allEvents });
  renderEvents();
}

if (eventList) {
  if (window.EVENTS_DATA?.events) applyEventsData(window.EVENTS_DATA);

  // Ask for the small revision response before downloading the full catalogue.
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),10000);
  fetch(`${eventsServiceBase}/api/events-status?after=${encodeURIComponent(window.EVENTS_DATA?.generatedAt || '')}`,{cache:'no-store',signal:controller.signal})
    .then(response=>{if(!response.ok)throw new Error('Stato non disponibile');return response.json();})
    .then(async status=>{
      if(allEvents.length && !status.updated)return;
      const response=await fetch(`${eventsServiceBase}/api/events-data`,{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw new Error('Dati non disponibili');
      const data=await response.json();
      if(eventsDataSignature(data)!==activeEventsDataSignature && eventsDataTimestamp(data)>activeEventsDataTimestamp){
        const publication=await fetch('page.json',{cache:'no-store',signal:controller.signal});
        if(!publication.ok)throw new Error('Pubblicazione non verificabile');
        const metadata=await publication.json();
        if(catalogueIsPublished(data,metadata))applyEventsData(data);
        else {
          const meta=document.querySelector('[data-event-meta]');
          if(meta)meta.textContent+=' · Nuovi dati raccolti, pagine in attesa di pubblicazione.';
        }
      }
    }).catch(()=>{}).finally(()=>clearTimeout(timeout));

}

applyAndroidMapLinks();
