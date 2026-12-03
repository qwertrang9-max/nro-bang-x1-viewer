(function () {
  'use strict';

  const els = {
    statsSummary: document.getElementById('stats-summary'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    variantFilter: document.getElementById('variant-filter'),
    sortSelect: document.getElementById('sort-select'),
    pageSizeSelect: document.getElementById('page-size-select'),
    viewGridBtn: document.getElementById('view-grid-btn'),
    viewTableBtn: document.getElementById('view-table-btn'),
    genTabs: document.getElementById('gen-tabs'),
    resultCount: document.getElementById('result-count'),
    paginationTop: document.getElementById('pagination-top'),
    paginationBottom: document.getElementById('pagination-bottom'),
    gridContainer: document.getElementById('grid-container'),
    tableContainer: document.getElementById('table-container'),
    tableBody: document.getElementById('table-body'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),

    modal: document.getElementById('inspector-modal'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalSub: document.getElementById('modal-sub'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    stageBox: document.getElementById('stage-box'),
    stageContent: document.getElementById('stage-content'),
    stageControls: document.getElementById('stage-controls'),
    pixelatedToggle: document.getElementById('pixelated-toggle'),
    outlineToggle: document.getElementById('outline-toggle'),
    playAnimBtn: document.getElementById('play-anim-btn'),
    metaList: document.getElementById('meta-list'),
    relatedBox: document.getElementById('related-box'),
    relatedTitle: document.getElementById('related-title'),
    relatedPills: document.getElementById('related-pills'),
    downloadBtn: document.getElementById('download-btn'),
    openRawBtn: document.getElementById('open-raw-btn'),
    copyPathBtn: document.getElementById('copy-path-btn'),
    copyLinkBtn: document.getElementById('copy-link-btn'),
    toast: document.getElementById('toast'),
  };

  const state = {
    catalog: null,
    items: [],
    filtered: [],
    byPath: new Map(),
    mobGroupMap: new Map(),
    effGroupMap: new Map(),
    byNameGroupMap: new Map(),

    category: 'all',
    variant: 'all',
    search: '',
    sort: 'default',
    viewMode: 'grid',
    pageSize: 120,
    page: 1,

    modalIndex: -1,
    modalBg: 'bg-checker',
    modalZoom: 'fit',
    pixelated: true,
    outlined: false,
    animTimer: null,
  };

  function encodePath(relPath) {
    return String(relPath)
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes)) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimeout = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2000);
  }

  function stopAnim() {
    if (state.animTimer) {
      clearInterval(state.animTimer);
      state.animTimer = null;
    }
    els.playAnimBtn.textContent = 'Chạy Frame';
  }

  function parseCatalog(data) {
    state.catalog = data;
    const cats = data.categories || [];
    state.items = (data.items || []).map((row, idx) => {
      const [catIdx, numId, name, relPath, bytes, width, height] = row;
      const cat = cats[catIdx] || { key: 'unknown', label: 'Unknown', kind: 'image' };
      const encoded = encodePath(relPath);
      const kind = relPath.toLowerCase().endsWith('.png') ? 'image' : cat.kind;
      const item = {
        idx,
        catKey: cat.key,
        catLabel: cat.label,
        kind,
        id: numId,
        name,
        path: relPath,
        url: encoded,
        bytes,
        width,
        height,
        maxDim: Math.max(width || 0, height || 0),
        pairedUrl: null,
        byNamePrefix: null,
        byNameFrame: null,
        searchBlob: `${cat.key} ${cat.label} ${numId !== null ? `${numId} #${numId}` : ''} ${name} ${relPath} ${width}x${height}`.toLowerCase(),
      };
      state.byPath.set(relPath, item);

      if ((cat.key === 'MonsterImage' || cat.key === 'MonsterData' || cat.key === 'MonsterFrame') && numId !== null) {
        if (!state.mobGroupMap.has(numId)) state.mobGroupMap.set(numId, []);
        state.mobGroupMap.get(numId).push(item);
      }

      if ((cat.key === 'EffectImage' || cat.key === 'EffectData') && numId !== null) {
        if (!state.effGroupMap.has(numId)) state.effGroupMap.set(numId, []);
        state.effGroupMap.get(numId).push(item);
      }

      if (cat.key === 'ImgByName') {
        const m = name.match(/^(.+)_(\d+)\.png$/i);
        if (m) {
          item.byNamePrefix = m[1];
          item.byNameFrame = Number.parseInt(m[2], 10);
          if (!state.byNameGroupMap.has(m[1])) state.byNameGroupMap.set(m[1], []);
          state.byNameGroupMap.get(m[1]).push(item);
        }
      }

      return item;
    });

    // Attach paired MonsterImage URLs onto MonsterData and MonsterFrame for thumbnail previews
    for (const group of state.mobGroupMap.values()) {
      const imgItem = group.find((it) => it.catKey === 'MonsterImage');
      if (imgItem) {
        for (const it of group) {
          if (it.kind !== 'image') it.pairedUrl = imgItem.url;
        }
      }
    }

    // Attach paired EffectImage URLs onto EffectData for thumbnail previews
    for (const group of state.effGroupMap.values()) {
      const imgItem = group.find((it) => it.catKey === 'EffectImage');
      if (imgItem) {
        for (const it of group) {
          if (it.kind !== 'image') it.pairedUrl = imgItem.url;
        }
      }
    }

    for (const frames of state.byNameGroupMap.values()) {
      frames.sort((a, b) => (a.byNameFrame ?? 0) - (b.byNameFrame ?? 0));
    }

    els.statsSummary.textContent = `${data.totalItems.toLocaleString('vi-VN')} tệp · ${formatBytes(data.totalBytes)} · Full Zoom x${data.zoom || 1} (Server + Client JAR)`;
  }

  function renderTabs() {
    const cats = state.catalog?.categories || [];
    const total = state.items.length;
    const html = [
      `<button type="button" class="tab-pill ${state.category === 'all' ? 'active' : ''}" data-cat="all">
        <span>Tất cả</span>
        <span class="tab-count">${total.toLocaleString('vi-VN')}</span>
      </button>`,
    ];

    for (const c of cats) {
      html.push(
        `<button type="button" class="tab-pill ${state.category === c.key ? 'active' : ''}" data-cat="${escapeHtml(c.key)}">
          <span>${escapeHtml(c.label)}</span>
          <span class="tab-count">${(c.count || 0).toLocaleString('vi-VN')}</span>
        </button>`
      );
    }

    els.genTabs.innerHTML = html.join('');
    for (const btn of els.genTabs.querySelectorAll('.tab-pill')) {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        state.page = 1;
        renderTabs();
        applyFilters();
      });
    }
  }

  function compareNatural(a, b) {
    return a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
  }

  function applyFilters() {
    const q = state.search.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const cat = state.category;
    const variant = state.variant;

    const list = state.items.filter((it) => {
      if (cat !== 'all' && it.catKey !== cat) return false;
      if (variant === 'png' && it.kind !== 'image') return false;
      if (variant === 'binary' && it.kind !== 'binary') return false;
      if (variant === 'large' && (it.kind !== 'image' || it.maxDim < 256)) return false;
      if (variant === 'medium' && (it.kind !== 'image' || it.maxDim < 65 || it.maxDim > 255)) return false;
      if (variant === 'small' && (it.kind !== 'image' || it.maxDim === 0 || it.maxDim > 64)) return false;
      for (const tok of tokens) {
        if (!it.searchBlob.includes(tok)) return false;
      }
      return true;
    });

    const sortMode = state.sort;
    if (sortMode === 'name-asc') {
      list.sort((a, b) => {
        if (a.id !== null && b.id !== null && a.id !== b.id) return a.id - b.id;
        return compareNatural(a.name, b.name);
      });
    } else if (sortMode === 'name-desc') {
      list.sort((a, b) => {
        if (a.id !== null && b.id !== null && a.id !== b.id) return b.id - a.id;
        return compareNatural(b.name, a.name);
      });
    } else if (sortMode === 'size-desc') {
      list.sort((a, b) => b.bytes - a.bytes || a.idx - b.idx);
    } else if (sortMode === 'size-asc') {
      list.sort((a, b) => a.bytes - b.bytes || a.idx - b.idx);
    } else if (sortMode === 'dim-desc') {
      list.sort((a, b) => b.width * b.height - a.width * a.height || b.bytes - a.bytes);
    }

    state.filtered = list;
    const totalPages = Math.max(1, Math.ceil(list.length / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    renderResults();
  }

  function buildPaginationHtml(page, totalPages, withJump) {
    if (totalPages <= 1) return '';
    const pages = [];
    const addPage = (p) => {
      if (!pages.includes(p)) pages.push(p);
    };
    addPage(1);
    for (let p = Math.max(2, page - 2); p <= Math.min(totalPages - 1, page + 2); p++) {
      addPage(p);
    }
    addPage(totalPages);

    const parts = [];
    parts.push(`<button class="page-btn" type="button" data-page="1" ${page === 1 ? 'disabled' : ''}>«</button>`);
    parts.push(`<button class="page-btn" type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>‹</button>`);

    let prev = 0;
    for (const p of pages) {
      if (prev && p - prev > 1) {
        parts.push('<span class="page-ellipsis">…</span>');
      }
      parts.push(`<button class="page-btn ${p === page ? 'active' : ''}" type="button" data-page="${p}">${p}</button>`);
      prev = p;
    }

    parts.push(`<button class="page-btn" type="button" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''}>›</button>`);
    parts.push(`<button class="page-btn" type="button" data-page="${totalPages}" ${page === totalPages ? 'disabled' : ''}>»</button>`);

    if (withJump) {
      parts.push(
        `<label class="page-jump">Trang <input type="number" min="1" max="${totalPages}" value="${page}" class="jump-input" /></label>`
      );
    }
    return parts.join('');
  }

  function wirePagination(container, totalPages) {
    for (const btn of container.querySelectorAll('.page-btn[data-page]')) {
      btn.addEventListener('click', () => {
        const target = Number.parseInt(btn.dataset.page, 10);
        if (target >= 1 && target <= totalPages && target !== state.page) {
          state.page = target;
          renderResults();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
    const jump = container.querySelector('.jump-input');
    if (jump) {
      jump.addEventListener('change', () => {
        const target = Math.min(totalPages, Math.max(1, Number.parseInt(jump.value, 10) || 1));
        state.page = target;
        renderResults();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function renderResults() {
    const list = state.filtered;
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    const start = (state.page - 1) * state.pageSize;
    const end = Math.min(total, start + state.pageSize);
    const slice = list.slice(start, end);

    const totalBytes = list.reduce((sum, it) => sum + it.bytes, 0);
    els.resultCount.innerHTML = total
      ? `Hiển thị <strong>${(start + 1).toLocaleString('vi-VN')}–${end.toLocaleString('vi-VN')}</strong> / <strong>${total.toLocaleString('vi-VN')}</strong> tệp (${formatBytes(totalBytes)})`
      : 'Không có kết quả nào (0 tệp)';

    els.paginationTop.innerHTML = buildPaginationHtml(state.page, totalPages, false);
    wirePagination(els.paginationTop, totalPages);

    if (totalPages > 1) {
      els.paginationBottom.classList.remove('hidden');
      els.paginationBottom.innerHTML = buildPaginationHtml(state.page, totalPages, true);
      wirePagination(els.paginationBottom, totalPages);
    } else {
      els.paginationBottom.classList.add('hidden');
      els.paginationBottom.innerHTML = '';
    }

    if (total === 0) {
      els.gridContainer.classList.add('hidden');
      els.tableContainer.classList.add('hidden');
      els.emptyState.classList.remove('hidden');
      return;
    }

    els.emptyState.classList.add('hidden');

    if (state.viewMode === 'grid') {
      els.tableContainer.classList.add('hidden');
      els.gridContainer.classList.remove('hidden');
      els.gridContainer.innerHTML = slice
        .map((it, offset) => {
          const absIdx = start + offset;
          const dimText = it.kind === 'image' ? (it.width ? `${it.width}×${it.height}` : 'PNG') : 'BIN';
          const binTag =
            it.catKey === 'MonsterFrame'
              ? 'FRAME'
              : it.catKey === 'EffectData'
                ? 'EFF DATA'
                : it.catKey === 'ClientData'
                  ? 'MAP/FONT'
                  : 'DATA';
          let mediaHtml;
          if (it.kind === 'image') {
            mediaHtml = `<img src="${it.url}" alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" />`;
          } else if (it.pairedUrl) {
            mediaHtml = `<img class="paired-dim" src="${it.pairedUrl}" alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" /><div class="bin-badge-center">${binTag}<br/><span>${formatBytes(it.bytes)}</span></div>`;
          } else {
            mediaHtml = `<div class="bin-badge-center">${binTag}<br/><span>${formatBytes(it.bytes)}</span></div>`;
          }
          const subText = it.id !== null ? `#${it.id} · ${formatBytes(it.bytes)}` : `${formatBytes(it.bytes)}`;
          return `
            <button type="button" class="card" data-idx="${absIdx}">
              <div class="thumb-box bg-checker">
                <div class="card-badges">
                  <span class="mini-pill cat">${escapeHtml(it.catLabel)}</span>
                  <span class="mini-pill">${escapeHtml(dimText)}</span>
                </div>
                ${mediaHtml}
              </div>
              <div class="card-meta">
                <div class="card-title" title="${escapeHtml(it.name)}">${escapeHtml(it.name)}</div>
                <div class="card-sub" title="${escapeHtml(it.path)}">${escapeHtml(subText)}</div>
              </div>
            </button>
          `;
        })
        .join('');

      for (const card of els.gridContainer.querySelectorAll('.card')) {
        card.addEventListener('click', () => {
          openModal(Number.parseInt(card.dataset.idx, 10));
        });
      }
    } else {
      els.gridContainer.classList.add('hidden');
      els.tableContainer.classList.remove('hidden');
      els.tableBody.innerHTML = slice
        .map((it, offset) => {
          const absIdx = start + offset;
          const dimText = it.kind === 'image' ? (it.width ? `${it.width} × ${it.height}` : 'PNG') : 'Binary';
          const thumbSrc = it.kind === 'image' ? it.url : it.pairedUrl;
          const thumbHtml = thumbSrc
            ? `<img src="${thumbSrc}" alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" />`
            : '<span class="mono">BIN</span>';
          return `
            <tr>
              <td>
                <div class="table-thumb bg-checker" data-idx="${absIdx}">${thumbHtml}</div>
              </td>
              <td><strong>${escapeHtml(it.name)}</strong></td>
              <td><span class="mini-pill cat">${escapeHtml(it.catLabel)}</span></td>
              <td class="mono">${escapeHtml(dimText)}</td>
              <td class="mono">${formatBytes(it.bytes)}</td>
              <td class="mono">${escapeHtml(it.path)}</td>
              <td>
                <button type="button" class="btn open-row-btn" data-idx="${absIdx}">Xem</button>
              </td>
            </tr>
          `;
        })
        .join('');

      for (const el of els.tableBody.querySelectorAll('[data-idx]')) {
        el.addEventListener('click', () => {
          openModal(Number.parseInt(el.dataset.idx, 10));
        });
      }
    }
  }

  function applyStageVisuals() {
    els.stageBox.classList.remove('bg-light', 'bg-checker', 'bg-dark');
    els.stageBox.classList.add(state.modalBg);
    for (const dot of els.stageBox.querySelectorAll('.bg-dot')) {
      dot.classList.toggle('active', dot.dataset.bg === state.modalBg);
    }

    const img = els.stageContent.querySelector('.stage-img');
    if (img) {
      img.classList.toggle('pixelated', state.pixelated);
      img.classList.toggle('outlined', state.outlined);
      if (state.modalZoom === 'fit') {
        img.style.width = '';
        img.style.height = '';
        img.style.maxWidth = '100%';
        img.style.maxHeight = '100%';
      } else {
        const scale = Number.parseFloat(state.modalZoom) || 1;
        const baseW = Number.parseInt(img.dataset.w, 10) || img.naturalWidth || 64;
        const baseH = Number.parseInt(img.dataset.h, 10) || img.naturalHeight || 64;
        img.style.maxWidth = 'none';
        img.style.maxHeight = 'none';
        img.style.width = `${Math.round(baseW * scale)}px`;
        img.style.height = `${Math.round(baseH * scale)}px`;
      }
    }

    for (const pill of els.stageControls.querySelectorAll('.zoom-pill')) {
      pill.classList.toggle('active', pill.dataset.zoom === state.modalZoom);
    }
  }

  function formatHexDump(buf, limit = 8192) {
    const view = new Uint8Array(buf);
    const shown = Math.min(view.length, limit);
    const lines = [];
    for (let i = 0; i < shown; i += 16) {
      const addr = i.toString(16).padStart(6, '0');
      let hex = '';
      let ascii = '';
      for (let j = 0; j < 16; j++) {
        if (i + j < shown) {
          const b = view[i + j];
          hex += b.toString(16).padStart(2, '0') + ' ';
          ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : '.';
        } else {
          hex += '   ';
          ascii += ' ';
        }
        if (j === 7) hex += ' ';
      }
      lines.push(`${addr}  ${hex} |${ascii}|`);
    }
    if (view.length > limit) {
      lines.push(`\n... (Đang hiển thị ${limit.toLocaleString('vi-VN')} / ${view.length.toLocaleString('vi-VN')} bytes đầu tiên)`);
    }
    return lines.join('\n');
  }

  async function renderBinaryStage(item) {
    els.stageContent.innerHTML = '<div class="hex-viewer">Đang tải dữ liệu nhị phân...</div>';
    try {
      const res = await fetch(item.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      const box = els.stageContent.querySelector('.hex-viewer');
      if (box) {
        box.textContent = formatHexDump(buf, 16384);
      }
    } catch (err) {
      els.stageContent.innerHTML = `<div class="hex-viewer">Không đọc được tệp: ${escapeHtml(err.message)}</div>`;
    }
  }

  function openModal(filteredIdx) {
    stopAnim();
    if (filteredIdx < 0 || filteredIdx >= state.filtered.length) return;
    state.modalIndex = filteredIdx;
    const item = state.filtered[filteredIdx];

    els.modalBadge.textContent = item.catLabel;
    els.modalTitle.textContent = item.name;
    els.modalSub.textContent = item.path;
    els.prevBtn.disabled = filteredIdx === 0;
    els.nextBtn.disabled = filteredIdx >= state.filtered.length - 1;

    els.downloadBtn.href = item.url;
    els.downloadBtn.download = item.name.replace(/\//g, '_');
    els.openRawBtn.href = item.url;

    const metaRows = [
      ['Danh mục', item.catLabel],
      ['ID / Số hiệu', item.id !== null ? `#${item.id}` : '—'],
      ['Tên tệp', item.name],
      ['Đường dẫn', item.path],
      ['Kích thước ảnh', item.kind === 'image' && item.width ? `${item.width} × ${item.height} px` : 'Dữ liệu nhị phân'],
      ['Dung lượng', `${formatBytes(item.bytes)} (${item.bytes.toLocaleString('vi-VN')} B)`],
      ['Mục trong bộ lọc', `${filteredIdx + 1} / ${state.filtered.length}`],
    ];
    els.metaList.innerHTML = metaRows
      .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`)
      .join('');

    // Stage content & animation
    els.playAnimBtn.classList.add('hidden');
    let related = [];
    if (item.byNamePrefix) {
      related = state.byNameGroupMap.get(item.byNamePrefix) || [];
    } else if (item.id !== null && (item.catKey === 'MonsterImage' || item.catKey === 'MonsterData' || item.catKey === 'MonsterFrame')) {
      related = state.mobGroupMap.get(item.id) || [];
    } else if (item.id !== null && (item.catKey === 'EffectImage' || item.catKey === 'EffectData')) {
      related = state.effGroupMap.get(item.id) || [];
    }

    if (item.kind === 'image') {
      els.stageControls.classList.remove('hidden');
      els.stageContent.innerHTML = `<img class="stage-img" src="${item.url}" data-w="${item.width}" data-h="${item.height}" alt="${escapeHtml(item.name)}" />`;
      applyStageVisuals();

      if (item.byNamePrefix && related.length > 1) {
        els.playAnimBtn.classList.remove('hidden');
        els.playAnimBtn.onclick = () => {
          if (state.animTimer) {
            stopAnim();
            const imgEl = els.stageContent.querySelector('.stage-img');
            if (imgEl) {
              imgEl.src = item.url;
              imgEl.dataset.w = String(item.width || 0);
              imgEl.dataset.h = String(item.height || 0);
              applyStageVisuals();
            }
            return;
          }
          let step = 0;
          els.playAnimBtn.textContent = 'Dừng Frame';
          state.animTimer = setInterval(() => {
            const imgEl = els.stageContent.querySelector('.stage-img');
            if (!imgEl) return stopAnim();
            const frameItem = related[step % related.length];
            imgEl.src = frameItem.url;
            imgEl.dataset.w = String(frameItem.width || item.width);
            imgEl.dataset.h = String(frameItem.height || item.height);
            applyStageVisuals();
            step++;
          }, 160);
        };
      }
    } else {
      els.stageControls.classList.add('hidden');
      renderBinaryStage(item);
    }

    if (related.length > 1 || (related.length === 1 && related[0].path !== item.path)) {
      els.relatedBox.classList.remove('hidden');
      els.relatedTitle.textContent = item.byNamePrefix
        ? `Các frame của "${item.byNamePrefix}" (${related.length})`
        : item.catKey === 'EffectImage' || item.catKey === 'EffectData'
          ? `Tài nguyên Effect #${item.id}`
          : `Tài nguyên Monster #${item.id}`;
      els.relatedPills.innerHTML = related
        .map((rel) => {
          const label = item.byNamePrefix ? `Frame ${rel.byNameFrame}` : rel.name;
          return `<button type="button" class="related-pill ${rel.path === item.path ? 'current' : ''}" data-path="${escapeHtml(rel.path)}">${escapeHtml(label)}</button>`;
        })
        .join('');

      for (const pill of els.relatedPills.querySelectorAll('.related-pill')) {
        pill.addEventListener('click', () => {
          const targetPath = pill.dataset.path;
          let targetIdx = state.filtered.findIndex((x) => x.path === targetPath);
          if (targetIdx === -1) {
            state.category = 'all';
            state.variant = 'all';
            state.search = '';
            els.searchInput.value = '';
            els.variantFilter.value = 'all';
            renderTabs();
            applyFilters();
            targetIdx = state.filtered.findIndex((x) => x.path === targetPath);
          }
          if (targetIdx !== -1) openModal(targetIdx);
        });
      }
    } else {
      els.relatedBox.classList.add('hidden');
      els.relatedPills.innerHTML = '';
    }

    const url = new URL(window.location.href);
    url.searchParams.set('open', item.path);
    window.history.replaceState(null, '', url.toString());

    els.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    stopAnim();
    els.modal.classList.add('hidden');
    document.body.style.overflow = '';
    state.modalIndex = -1;
    const url = new URL(window.location.href);
    url.searchParams.delete('open');
    window.history.replaceState(null, '', url.toString());
  }

  function bindEvents() {
    let searchDebounce = null;
    els.searchInput.addEventListener('input', () => {
      const val = els.searchInput.value;
      els.clearSearchBtn.classList.toggle('hidden', !val);
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.search = val;
        state.page = 1;
        applyFilters();
      }, 150);
    });

    els.clearSearchBtn.addEventListener('click', () => {
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      state.search = '';
      state.page = 1;
      applyFilters();
    });

    els.variantFilter.addEventListener('change', () => {
      state.variant = els.variantFilter.value;
      state.page = 1;
      applyFilters();
    });

    els.sortSelect.addEventListener('change', () => {
      state.sort = els.sortSelect.value;
      state.page = 1;
      applyFilters();
    });

    els.pageSizeSelect.addEventListener('change', () => {
      state.pageSize = Number.parseInt(els.pageSizeSelect.value, 10) || 120;
      state.page = 1;
      renderResults();
    });

    els.viewGridBtn.addEventListener('click', () => {
      state.viewMode = 'grid';
      els.viewGridBtn.classList.add('active');
      els.viewTableBtn.classList.remove('active');
      renderResults();
    });

    els.viewTableBtn.addEventListener('click', () => {
      state.viewMode = 'table';
      els.viewTableBtn.classList.add('active');
      els.viewGridBtn.classList.remove('active');
      renderResults();
    });

    els.resetFiltersBtn.addEventListener('click', () => {
      state.category = 'all';
      state.variant = 'all';
      state.search = '';
      state.sort = 'default';
      state.page = 1;
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      els.variantFilter.value = 'all';
      els.sortSelect.value = 'default';
      renderTabs();
      applyFilters();
    });

    els.closeModalBtn.addEventListener('click', closeModal);
    els.prevBtn.addEventListener('click', () => openModal(state.modalIndex - 1));
    els.nextBtn.addEventListener('click', () => openModal(state.modalIndex + 1));

    els.modal.addEventListener('click', (ev) => {
      if (ev.target === els.modal) closeModal();
    });

    for (const dot of els.stageBox.querySelectorAll('.bg-dot')) {
      dot.addEventListener('click', () => {
        state.modalBg = dot.dataset.bg;
        applyStageVisuals();
      });
    }

    for (const pill of els.stageControls.querySelectorAll('.zoom-pill')) {
      pill.addEventListener('click', () => {
        state.modalZoom = pill.dataset.zoom;
        applyStageVisuals();
      });
    }

    els.pixelatedToggle.addEventListener('change', () => {
      state.pixelated = els.pixelatedToggle.checked;
      applyStageVisuals();
    });

    els.outlineToggle.addEventListener('change', () => {
      state.outlined = els.outlineToggle.checked;
      applyStageVisuals();
    });

    els.copyPathBtn.addEventListener('click', async () => {
      const item = state.filtered[state.modalIndex];
      if (!item) return;
      try {
        await navigator.clipboard.writeText(item.path);
        showToast('Đã sao chép đường dẫn tệp');
      } catch {
        showToast(item.path);
      }
    });

    els.copyLinkBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast('Đã sao chép liên kết chia sẻ');
      } catch {
        showToast('Không thể truy cập clipboard');
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (els.modal.classList.contains('hidden')) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (ev.key === 'Escape') closeModal();
      else if (ev.key === 'ArrowLeft') openModal(state.modalIndex - 1);
      else if (ev.key === 'ArrowRight') openModal(state.modalIndex + 1);
    });
  }

  async function boot() {
    bindEvents();
    try {
      const res = await fetch('x1_catalog.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      parseCatalog(data);
      renderTabs();
      applyFilters();

      const openParam = new URLSearchParams(window.location.search).get('open');
      if (openParam) {
        const idx = state.filtered.findIndex((it) => it.path === openParam);
        if (idx !== -1) openModal(idx);
      }
    } catch (err) {
      els.statsSummary.textContent = 'Lỗi tải dữ liệu x1_catalog.json';
      els.resultCount.textContent = `Không thể tải danh mục: ${err.message}`;
    }
  }

  boot();
})();
