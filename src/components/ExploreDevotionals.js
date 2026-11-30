// ExploreDevotionals Component — biblioteca de los 365 devocionales
import { devotionalService } from '../services/devotionalService.js';
import { icons } from './icons.js';
import { esc } from './escape.js';

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const PAGE_SIZE = 40;

export function renderExploreDevotionals(container, { onSelectDevotional }) {
  let allDevotionals = [];
  let monthFilter = new Date().getMonth() + 1; // mes actual por defecto
  let searchQuery = '';
  let scrolledToToday = false;

  const now = new Date();
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();
  const isToday = (d) => d.month === todayMonth && d.day === todayDay;

  // Minúsculas y sin acentos, para que "corazon" encuentre "corazón"
  const normalize = (text) => String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const isSearching = () => searchQuery.trim() !== '';

  function getFiltered() {
    const q = normalize(searchQuery).trim();
    return allDevotionals.filter((d) => {
      // Al buscar se recorren los 365 devocionales, no solo el mes elegido.
      // No se busca en d.theme: es el tema de todo el mes y haría que, por
      // ejemplo, "luz" devolviera los 31 días de octubre.
      if (q) {
        return [d.title, d.passage, d.verse].some((field) => normalize(field).includes(q));
      }
      return monthFilter === 0 || d.month === monthFilter;
    });
  }

  function render({ focusSearch = false } = {}) {
    const list = getFiltered();

    container.innerHTML = `
      <div class="stack-14 view-enter">
        <div class="screen-head">
          <h2 class="screen-title">365 devocionales</h2>
          <p class="section-subtitle">Un año completo de Relación, Amor y Petición.</p>
        </div>

        <div class="search-box">
          ${icons.search}
          <input
            type="text"
            id="explore-search-input"
            placeholder="Buscar por tema o versículo"
            value="${esc(searchQuery)}"
          />
        </div>

        <div class="month-pills">
          <button class="month-pill ${monthFilter === 0 || isSearching() ? 'active' : ''}" data-month="0">Todos</button>
          ${MONTHS_SHORT.map((m, i) => `
            <button class="month-pill ${monthFilter === i + 1 && !isSearching() ? 'active' : ''}" data-month="${i + 1}">${m}</button>
          `).join('')}
        </div>

        ${list.length === 0 ? `
          <div class="empty-state">
            <p>Sin resultados.</p>
            <p>Prueba con otro tema, libro o versículo.</p>
          </div>
        ` : list.slice(0, PAGE_SIZE).map((d) => `
          <button class="devotional-row${isToday(d) ? ' is-today' : ''}" data-dev-id="${d.id}"${isToday(d) ? ' aria-current="date"' : ''}>
            <div class="devotional-row-date">
              <div class="devotional-row-day">${d.day}</div>
              <div class="devotional-row-month">${MONTHS_SHORT[d.month - 1]}</div>
            </div>
            <div style="flex: 1; min-width: 0;">
              ${isToday(d) ? '<span class="today-badge">Hoy</span>' : ''}
              <div class="devotional-row-title">${esc(d.title)}</div>
              <div class="devotional-row-passage">${esc(d.passage)}${d.pending ? ' · <span class="row-pending">en espera</span>' : ''}</div>
            </div>
          </button>
        `).join('')}

        ${list.length > PAGE_SIZE ? `
          <p class="list-hint">Mostrando ${PAGE_SIZE} de ${list.length}. Afina la búsqueda para ver más.</p>
        ` : ''}
      </div>
    `;

    const searchInput = container.querySelector('#explore-search-input');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render({ focusSearch: true });
    });

    if (focusSearch && searchInput) {
      searchInput.focus();
      searchInput.setSelectionRange(searchQuery.length, searchQuery.length);
    }

    container.querySelector('.month-pill.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });

    // Al abrir la sección, llevar la vista al devocional de hoy (solo la
    // primera vez, para no mover la pantalla mientras se escribe o filtra)
    const todayRow = container.querySelector('.devotional-row.is-today');
    if (!scrolledToToday && todayRow) {
      scrolledToToday = true;
      todayRow.scrollIntoView({ block: 'center' });
    }

    container.querySelectorAll('.month-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        monthFilter = parseInt(pill.getAttribute('data-month'));
        searchQuery = ''; // elegir un mes vuelve a la vista por mes
        render();
      });
    });

    container.querySelectorAll('[data-dev-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = parseInt(row.getAttribute('data-dev-id'));
        const found = allDevotionals.find((d) => d.id === id);
        if (found) onSelectDevotional(found);
      });
    });
  }

  (async () => {
    allDevotionals = await devotionalService.loadAllDevotionals();
    render();
  })();
}
