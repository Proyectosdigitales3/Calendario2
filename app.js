/* =====================================================================
       1. CONSTANTES Y DEFINICIÓN DE LAS 19 OPCIONES DEL CALENDARIO
       ===================================================================== */
    const STORAGE_KEY = 'adviento_amor_navidad_v1';

    const CONTENT_OPTIONS = [
      { id: 'photo_caption', label: 'Foto de pie', icon: '📸', desc: 'Sube una foto y escribe un pie de foto romántico.' },
      { id: 'gallery', label: 'Galería', icon: '🖼️', desc: 'Sube varias fotos y muéstralas en un carrusel.' },
      { id: 'video', label: 'Video', icon: '🎬', desc: 'Sube un video desde tu equipo y reprodúcelo aquí.' },
      { id: 'audio', label: 'Audio / Nota de voz', icon: '🎙️', desc: 'Sube un audio o nota de voz especial.' },
      { id: 'spotify', label: 'Spotify', icon: '🎵', desc: 'Pega una URL de Spotify para escucharla dentro.' },
      { id: 'apple_music', label: 'Apple Music', icon: '🎧', desc: 'Pega una URL de Apple Music embebida.' },
      { id: 'youtube', label: 'YouTube', icon: '▶️', desc: 'Pega un enlace de YouTube o Shorts.' },
      { id: 'tiktok', label: 'TikTok', icon: '📱', desc: 'Pega un video de TikTok en formato vertical.' },
      { id: 'letter', label: 'Carta', icon: '💌', desc: 'Carta romántica en papel crema con letra cursiva.' },
      { id: 'voucher', label: 'Vale canjeable', icon: '🎟️', desc: 'Cupón romántico canjeable con un clic.' },
      { id: 'quiz', label: 'Quiz de parejas', icon: '❓', desc: 'Juego interactivo "¿Cuánto me conoces?".' },
      { id: 'puzzle', label: 'Puzzle de fotos', icon: '🧩', desc: 'Rompecabezas interactivo de 3x3 con su foto.' },
      { id: 'map', label: 'Mapa de lugares', icon: '📍', desc: 'Busca un lugar especial y márcalo en el mapa.' },
      { id: 'reasons', label: 'Razones por qué te quiero', icon: '💖', desc: 'Lista visual y romántica de motivos de amor.' },
      { id: 'before_after', label: 'Antes y después', icon: '⏳', desc: 'Compara dos fotos (o una imagen) con historia.' },
      { id: 'open_when', label: 'Sobre «Ábrelo cuando…»', icon: '✉️', desc: 'Sobre lacrado con mensaje secreto al abrirlo.' },
      { id: 'countdown', label: 'Cuenta atrás', icon: '⏰', desc: 'Contador en tiempo real hasta una fecha especial.' },
      { id: 'gif', label: 'GIF', icon: '✨', desc: 'GIF animado con nota discreta de atribución.' },
      { id: 'link_card', label: 'Enlace con tarjeta', icon: '🔗', desc: 'Tarjeta visual enriquecida para cualquier URL.' }
    ];

    const TILE_DECORATIONS = ['❤️', '🎁', '🧦', '✉️'];

    /* =====================================================================
       2. ESTADO GLOBAL DE LA APLICACIÓN
       ===================================================================== */
    let appState = {
      girlName: '',
      boyName: '',
      totalDays: 24,
      mode: 'admin', // 'admin' | 'preview' | 'couple'
      simulatedDay: 1,
      days: {}, // { "1": { type, ... }, ... }
      openedDays: {} // { "1": true }
    };

    // Identifica cuando el calendario se abre mediante un enlace compartido.
    let isSharedView = false;

    // Variables temporales para edición y vistas interactivas
    let editingDayNumber = null;
    let selectedOptionType = 'photo_caption';
    let tempEditorData = {};
    let activeCountdownInterval = null;
    let activeLeafletMap = null;
    let galleryIndex = 0;

    /* =====================================================================
       3. INICIALIZACIÓN Y PERSISTENCIA (localStorage + Hash URL)
       ===================================================================== */
    function initApp() {
      initSnowCanvas();
      loadStateFromStorageOrUrl();
      lucide.createIcons();

      // Eventos de formularios principales
      document.getElementById('couple-form').addEventListener('submit', handleInitialCoupleSubmit);
      document.getElementById('edit-names-form').addEventListener('submit', handleEditNamesSubmit);
      document.getElementById('day-editor-form').addEventListener('submit', handleSaveDayContent);

      // Si ya existen nombres guardados o cargados desde URL, ir directo al calendario
      if (appState.girlName && appState.boyName) {
        showMainCalendar();
      } else {
        document.getElementById('welcome-screen').classList.remove('hidden');
        document.getElementById('main-app').classList.add('hidden');
      }
    }

    function loadStateFromStorageOrUrl() {
      // Cargar primero los datos locales.
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) appState = { ...appState, ...JSON.parse(saved) };
      } catch (e) {
        console.warn('No se pudo leer localStorage:', e);
      }

      // Los datos del enlace tienen prioridad solo para esta visita.
      // No se guardan sobre el almacenamiento local de quien recibe el enlace.
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const hash = window.location.hash;

        if (hash && hash.startsWith('#share=')) {
          const encoded = hash.substring('#share='.length);
          const jsonStr = decodeURIComponent(escape(atob(encoded)));
          const sharedData = JSON.parse(jsonStr);

          if (sharedData.girlName && sharedData.boyName) {
            appState.girlName = sharedData.girlName;
            appState.boyName = sharedData.boyName;
            appState.totalDays = sharedData.totalDays || 24;
            if (sharedData.days && Object.keys(sharedData.days).length) {
              appState.days = { ...appState.days, ...sharedData.days };
            }
            appState.mode = 'couple';
            isSharedView = true;
          }
        } else if (urlParams.get('mode') === 'couple') {
          if (urlParams.get('g')) appState.girlName = urlParams.get('g');
          if (urlParams.get('b')) appState.boyName = urlParams.get('b');
          appState.mode = 'couple';
          isSharedView = true;
        }
      } catch (e) {
        console.warn('Error al decodificar enlace compartido:', e);
      }

      appState.simulatedDay = getRealDecemberDay();
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      } catch (e) {
        if (e.name === 'QuotaExceededError' || e.code === 22) {
          showToast('⚠️ Almacenamiento lleno. Intenta usar imágenes más ligeras o enlaces URL.', 'error');
        } else {
          console.error('Error guardando estado:', e);
        }
      }
    }

    function handleInitialCoupleSubmit(e) {
      e.preventDefault();
      const girl = document.getElementById('girl-name-input').value.trim();
      const boy = document.getElementById('boy-name-input').value.trim();
      if (!girl || !boy) return;

      appState.girlName = girl;
      appState.boyName = boy;
      saveState();
      showMainCalendar();
      showToast(`¡Bienvenidos ${girl} y ${boy}! ✨`, 'success');
    }

    function openEditNamesModal() {
      document.getElementById('edit-girl-name').value = appState.girlName;
      document.getElementById('edit-boy-name').value = appState.boyName;
      document.getElementById('edit-names-modal').classList.remove('hidden');
    }

    function closeEditNamesModal() {
      document.getElementById('edit-names-modal').classList.add('hidden');
    }

    function handleEditNamesSubmit(e) {
      e.preventDefault();
      const girl = document.getElementById('edit-girl-name').value.trim();
      const boy = document.getElementById('edit-boy-name').value.trim();
      if (!girl || !boy) return;
      appState.girlName = girl;
      appState.boyName = boy;
      saveState();
      updateCouplePersonalization();
      renderCalendarGrid();
      closeEditNamesModal();
      showToast('Nombres actualizados con amor 💖', 'success');
    }

    /* =====================================================================
       4. PERSONALIZACIÓN, ROLES Y SIMULADOR DE DÍAS
       ===================================================================== */
    function showMainCalendar() {
      document.getElementById('welcome-screen').classList.add('hidden');
      document.getElementById('main-app').classList.remove('hidden');
      document.getElementById('total-days-select').value = String(appState.totalDays || 24);
      populateSimulatorSelect();
      updateCouplePersonalization();
      setAppMode(appState.mode || 'admin');
    }

    function updateCouplePersonalization() {
      const g = appState.girlName;
      const b = appState.boyName;
      const daysCount = appState.totalDays;

      document.getElementById('header-couple-badge').textContent = `${g} & ${b}`;
      document.getElementById('main-calendar-title').textContent = `Calendario de Adviento de ${g} & ${b}`;
      document.getElementById('hero-dedication').textContent = `${daysCount} días de amor y magia para ${g} y ${b}`;
      document.getElementById('main-calendar-subtitle').textContent =
        `Cada casilla guarda un recuerdo, una canción o un detalle pensado especialmente para ustedes, ${g} & ${b}.`;
      document.getElementById('footer-love-note').textContent =
        `Hecho con todo el amor del mundo para ${g} & ${b} • Feliz Navidad ✨❤️`;
    }

    function getRealDecemberDay() {
      const now = new Date();
      // Mes 11 en JS es Diciembre (0 = Enero ... 11 = Diciembre)
      if (now.getMonth() === 11) {
        return now.getDate();
      }
      // Si no es diciembre, por defecto retorna 1 para que el día 1 esté disponible
      return 1;
    }

    function getEffectiveUnlockedDay() {
      if (appState.mode === 'admin') {
        return appState.totalDays; // En editor todo es editable
      }
      if (appState.mode === 'preview') {
        return appState.simulatedDay;
      }
      // Modo pareja (bloqueo real según fecha)
      const now = new Date();
      if (now.getMonth() === 11) {
        return now.getDate();
      }
      // Si se abre fuera de diciembre, se desbloquea el Día 1 como muestra y se bloquean los demás
      return 1;
    }

    function setAppMode(mode) {
      appState.mode = mode;

      // No sobrescribir los datos locales del visitante con el calendario compartido.
      if (!isSharedView) saveState();

      const modes = ['admin', 'preview', 'couple'];
      modes.forEach(m => {
        const btn = document.getElementById(`btn-mode-${m}`);
        if (!btn) return;
        if (m === mode) {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#f5d061] text-[#070d1f] shadow-md transition flex items-center gap-1.5 cursor-pointer';
        } else {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 text-rose-100 transition flex items-center gap-1.5 cursor-pointer';
        }
      });

      // El enlace compartido muestra únicamente la experiencia de pareja.
      const adminControls = document.getElementById('admin-mode-controls');
      const editNamesButton = document.getElementById('btn-edit-names');
      if (adminControls) adminControls.classList.toggle('hidden', isSharedView);
      if (editNamesButton) editNamesButton.classList.toggle('hidden', isSharedView);

      document.getElementById('bar-admin').classList.toggle('hidden', mode !== 'admin');
      document.getElementById('bar-preview').classList.toggle('hidden', mode !== 'preview');
      document.getElementById('bar-couple').classList.toggle('hidden', mode !== 'couple');

      const subtitleMap = {
        admin: 'Modo Editor (Administrador)',
        preview: `Vista Previa Admin (Simulando Día ${appState.simulatedDay})`,
        couple: 'Modo Pareja (Bloqueo automático por fecha)'
      };
      document.getElementById('header-mode-subtitle').textContent = subtitleMap[mode];

      if (mode === 'preview') updateSimulatorUI();
      else if (mode === 'couple') updateCoupleDateBanner();

      renderCalendarGrid();
    }

    function populateSimulatorSelect() {
      const sel = document.getElementById('sim-day-select');
      sel.innerHTML = '';
      for (let d = 1; d <= appState.totalDays; d++) {
        const opt = document.createElement('option');
        opt.value = d;
        opt.textContent = `Ir al Día ${d}`;
        sel.appendChild(opt);
      }
      sel.value = appState.simulatedDay;
    }

    function setSimulatedDay(day) {
      const clamped = Math.max(1, Math.min(appState.totalDays, day));
      appState.simulatedDay = clamped;
      updateSimulatorUI();
      renderCalendarGrid();
      showToast(`Simulando hasta el Día ${clamped} (Días 1 al ${clamped} abiertos)`, 'info');
    }

    function advanceSimulatedDay() {
      if (appState.simulatedDay < appState.totalDays) {
        setSimulatedDay(appState.simulatedDay + 1);
      } else {
        showToast(`¡Ya llegaste al último día (${appState.totalDays})! 🎄`, 'info');
      }
    }

    function resetSimulatedDayToToday() {
      const realDay = Math.min(appState.totalDays, getRealDecemberDay());
      setSimulatedDay(realDay);
    }

    function updateSimulatorUI() {
      document.getElementById('sim-current-label').textContent = `Día ${appState.simulatedDay}`;
      document.getElementById('sim-range-label').textContent = `${appState.simulatedDay}`;
      document.getElementById('header-mode-subtitle').textContent = `Vista Previa Admin (Simulando Día ${appState.simulatedDay})`;
      const sel = document.getElementById('sim-day-select');
      if (sel) sel.value = appState.simulatedDay;
    }

    function updateCoupleDateBanner() {
      const now = new Date();
      const options = { day: 'numeric', month: 'long', year: 'numeric' };
      const formattedDate = now.toLocaleDateString('es-ES', options);
      const unlocked = getEffectiveUnlockedDay();
      document.getElementById('couple-date-status').innerHTML =
        `Hoy es <strong>${formattedDate}</strong> • Días desbloqueados: <strong>1 al ${unlocked}</strong>`;
    }

    function changeTotalDays(val) {
      appState.totalDays = Number(val);
      if (appState.simulatedDay > appState.totalDays) {
        appState.simulatedDay = appState.totalDays;
      }
      saveState();
      populateSimulatorSelect();
      updateCouplePersonalization();
      renderCalendarGrid();
      showToast(`Calendario ajustado a ${appState.totalDays} días`, 'info');
    }

    /* =====================================================================
       5. RENDERIZADO DE LA CUADRÍCULA DEL CALENDARIO
       ===================================================================== */
    function renderCalendarGrid() {
      const grid = document.getElementById('calendar-grid');
      grid.innerHTML = '';

      const effectiveDay = getEffectiveUnlockedDay();
      let configuredCount = 0;
      let openedCount = 0;

      for (let day = 1; day <= appState.totalDays; day++) {
        const dayData = appState.days[day];
        const hasContent = Boolean(dayData && dayData.type);
        if (hasContent) configuredCount++;
        if (appState.openedDays[day]) openedCount++;

        const isUnlocked = appState.mode === 'admin' ? true : day <= effectiveDay;
        const isOpened = Boolean(appState.openedDays[day]);
        const decoIcon = TILE_DECORATIONS[(day - 1) % TILE_DECORATIONS.length];
        const optionMeta = hasContent ? CONTENT_OPTIONS.find(o => o.id === dayData.type) : null;

        const card = document.createElement('button');
        card.type = 'button';

        // Clases según rol y estado
        let cardStateClass = '';
        if (appState.mode === 'admin') {
          cardStateClass = hasContent ? 'day-card-unlocked' : 'day-card-empty-admin';
        } else {
          if (!isUnlocked) {
            cardStateClass = 'day-card-locked';
          } else if (isOpened) {
            cardStateClass = 'day-card-opened';
          } else {
            cardStateClass = 'day-card-unlocked';
          }
        }

        card.className = `day-card ${cardStateClass} rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-between min-h-[145px] sm:min-h-[165px] text-center cursor-pointer group`;
        card.onclick = () => handleDayTileClick(day);

        // Etiqueta superior
        let topBadgeHtml = '';
        if (appState.mode === 'admin') {
          topBadgeHtml = hasContent
            ? `<span class="px-2 py-0.5 rounded-full bg-[#f5d061]/20 text-[#f5d061] text-[10px] font-semibold border border-[#f5d061]/30">${optionMeta ? optionMeta.label : 'Listo'}</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-white/5 text-rose-200/60 text-[10px]">+ Agregar</span>`;
        } else {
          if (!isUnlocked) {
            topBadgeHtml = `<span class="px-2 py-0.5 rounded-full bg-[#070d1f]/80 text-[#f5d061]/80 text-[10px] font-semibold border border-[#f5d061]/25 flex items-center gap-1">🔒 Bloqueado</span>`;
          } else if (isOpened) {
            topBadgeHtml = `<span class="px-2 py-0.5 rounded-full bg-[#f48fb1]/20 text-[#ffccd5] text-[10px] font-semibold border border-[#f48fb1]/30">✨ Abierto</span>`;
          } else {
            topBadgeHtml = `<span class="px-2 py-0.5 rounded-full bg-[#f5d061] text-[#070d1f] text-[10px] font-bold shadow">¡Disponible!</span>`;
          }
        }

        // Icono central
        const mainEmoji = !isUnlocked && appState.mode !== 'admin'
          ? '🔒'
          : (optionMeta ? optionMeta.icon : decoIcon);

        card.innerHTML = `
          <div class="w-full flex items-center justify-between">
            <span class="text-base sm:text-lg opacity-85">${decoIcon}</span>
            ${topBadgeHtml}
          </div>

          <div class="my-2">
            <span class="font-serif-luxury text-3xl sm:text-4xl font-bold ${!isUnlocked && appState.mode !== 'admin' ? 'text-rose-200/60' : 'text-white group-hover:text-[#f5d061]'} transition">
              ${day}
            </span>
          </div>

          <div class="w-full flex items-center justify-center gap-1.5 text-xs text-rose-100/80">
            <span class="text-lg">${mainEmoji}</span>
            <span class="truncate max-w-[110px] text-[11px]">
              ${appState.mode === 'admin'
                ? (hasContent ? 'Editar' : 'Configurar')
                : (!isUnlocked ? `${day} de Dic` : (hasContent ? 'Abrir sorpresa' : 'Detalle del día'))}
            </span>
          </div>
        `;

        grid.appendChild(card);
      }

      document.getElementById('stats-configured').textContent = `${configuredCount} de ${appState.totalDays} sorpresas listas`;
      document.getElementById('stats-opened').textContent = `${openedCount} días abiertos`;
    }

    function handleDayTileClick(day) {
      if (appState.mode === 'admin') {
        openEditorModal(day);
        return;
      }

      const effectiveDay = getEffectiveUnlockedDay();
      if (day > effectiveDay) {
        openLockedModal(day, effectiveDay);
        return;
      }

      // Día desbloqueado -> marcar como abierto y mostrar vista del día
      appState.openedDays[day] = true;
      saveState();
      renderCalendarGrid();
      openDayViewer(day);
    }

    /* =====================================================================
       6. MODAL DE DÍA BLOQUEADO (AVISO ROMÁNTICO Y NAVIDEÑO)
       ===================================================================== */
    function openLockedModal(targetDay, currentAllowedDay) {
      const diff = targetDay - currentAllowedDay;
      const g = appState.girlName;
      const b = appState.boyName;

      document.getElementById('locked-modal-title').textContent = `Paciencia, ${g} & ${b}...`;
      document.getElementById('locked-modal-message').innerHTML =
        `El <strong>Día ${targetDay}</strong> aún guarda su magia bajo llave navideña. Cada sorpresa tiene su momento perfecto para brillar.`;
      document.getElementById('locked-modal-date').textContent = `${targetDay} de Diciembre`;
      document.getElementById('locked-modal-countdown').textContent =
        diff === 1
          ? '¡Mañana mismo podrás abrir esta sorpresa! ✨'
          : `Faltan ${diff} días para descubrir lo que hay dentro 🎄❤️`;

      document.getElementById('locked-modal').classList.remove('hidden');
    }

    function closeLockedModal() {
      document.getElementById('locked-modal').classList.add('hidden');
    }

    /* =====================================================================
       7. MODAL EDITOR DE DÍA (LAS 19 OPCIONES)
       ===================================================================== */
    function openEditorModal(day) {
      editingDayNumber = day;
      document.getElementById('editor-modal-title').textContent = `Día ${day} • Sorpresa para ${appState.girlName} & ${appState.boyName}`;

      const existing = appState.days[day] ? JSON.parse(JSON.stringify(appState.days[day])) : null;
      selectedOptionType = existing ? existing.type : 'photo_caption';
      tempEditorData = existing || {};

      document.getElementById('btn-delete-day').classList.toggle('hidden', !existing);

      renderOptionTypeSelector();
      renderDynamicEditorFields();
      document.getElementById('editor-modal').classList.remove('hidden');
      lucide.createIcons();
    }

    function closeEditorModal() {
      document.getElementById('editor-modal').classList.add('hidden');
      editingDayNumber = null;
    }

    function renderOptionTypeSelector() {
      const container = document.getElementById('option-type-grid');
      container.innerHTML = '';

      CONTENT_OPTIONS.forEach((opt, idx) => {
        const isSelected = opt.id === selectedOptionType;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `p-2.5 rounded-xl text-left transition flex items-center gap-2 border cursor-pointer ${
          isSelected
            ? 'bg-gradient-to-r from-[#a82039] to-[#80182b] border-[#f5d061] text-white shadow-md'
            : 'bg-[#070d1f]/75 border-white/10 hover:border-[#f5d061]/40 text-rose-100/85'
        }`;
        btn.onclick = () => {
          selectedOptionType = opt.id;
          // Conservar datos previos si son del mismo tipo, si no iniciar limpio
          if (appState.days[editingDayNumber] && appState.days[editingDayNumber].type === opt.id) {
            tempEditorData = JSON.parse(JSON.stringify(appState.days[editingDayNumber]));
          } else {
            tempEditorData = { type: opt.id };
          }
          renderOptionTypeSelector();
          renderDynamicEditorFields();
        };
        btn.innerHTML = `
          <span class="text-base shrink-0">${opt.icon}</span>
          <span class="text-xs font-medium leading-tight">${idx + 1}. ${opt.label}</span>
        `;
        container.appendChild(btn);
      });
    }

    function renderDynamicEditorFields() {
      const box = document.getElementById('dynamic-editor-fields');
      const optMeta = CONTENT_OPTIONS.find(o => o.id === selectedOptionType);
      const d = tempEditorData;

      let headerHtml = `
        <div class="flex items-center gap-2.5 border-b border-white/10 pb-3 mb-2">
          <span class="text-2xl">${optMeta.icon}</span>
          <div>
            <h4 class="font-bold text-sm sm:text-base text-[#f5d061]">${optMeta.label}</h4>
            <p class="text-xs text-rose-200/75">${optMeta.desc}</p>
          </div>
        </div>
      `;

      let fieldsHtml = '';

      switch (selectedOptionType) {
        case 'photo_caption':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Sube una foto desde tu equipo:</label>
              <input type="file" accept="image/*" onchange="handleSingleImageUpload(event, 'imageData')" class="w-full text-xs text-rose-100 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] hover:file:brightness-110 cursor-pointer" />
              ${d.imageData ? `<img src="${d.imageData}" class="mt-3 max-h-44 rounded-xl border border-[#f5d061]/30 object-cover" />` : ''}
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Pie de foto:</label>
              <textarea id="field-caption" rows="2" placeholder="Escribe un recuerdo bonito sobre esta foto..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.caption || '')}</textarea>
            </div>
          `;
          break;

        case 'gallery':
          const imgs = d.images || [];
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Selecciona varias fotos desde tu equipo:</label>
              <input type="file" accept="image/*" multiple onchange="handleMultiImageUpload(event)" class="w-full text-xs text-rose-100 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] hover:file:brightness-110 cursor-pointer" />
              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
                ${imgs.map((src, i) => `
                  <div class="relative group">
                    <img src="${src}" class="w-full h-20 object-cover rounded-lg border border-white/20" />
                    <button type="button" onclick="removeGalleryImage(${i})" class="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">×</button>
                  </div>
                `).join('')}
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Título o dedicatoria de la galería:</label>
              <input type="text" id="field-gallery-title" value="${escapeHtml(d.title || '')}" placeholder="Nuestros momentos favoritos..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'video':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Sube un video desde tu equipo (MP4/WebM ligero):</label>
              <input type="file" accept="video/*" onchange="handleMediaFileUpload(event, 'videoData', 4)" class="w-full text-xs text-rose-100 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] cursor-pointer" />
              <p class="text-[11px] text-rose-200/60 mt-1">Recomendado: videos cortos (&lt; 4 MB) para guardarlo en el navegador.</p>
              ${d.videoData ? `<video src="${d.videoData}" controls class="mt-3 w-full max-h-48 rounded-xl border border-white/20"></video>` : ''}
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Mensaje para acompañar el video:</label>
              <input type="text" id="field-video-caption" value="${escapeHtml(d.caption || '')}" placeholder="Mira este recuerdo juntos..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'audio':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Sube un audio o nota de voz (MP3, M4A, OGG, WAV):</label>
              <input type="file" accept="audio/*" onchange="handleMediaFileUpload(event, 'audioData', 4)" class="w-full text-xs text-rose-100 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] cursor-pointer" />
              ${d.audioData ? `<audio src="${d.audioData}" controls class="mt-3 w-full"></audio>` : ''}
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Título de la nota de voz:</label>
              <input type="text" id="field-audio-title" value="${escapeHtml(d.title || '')}" placeholder="Un mensaje grabado solo para ti..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'spotify':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL de Spotify (canción, álbum, playlist o episodio):</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://open.spotify.com/track/..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
              <p class="text-[11px] text-rose-200/70 mt-1">Se convertirá automáticamente al reproductor embebido dentro de la tarjeta del día.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Dedicatoria musical (opcional):</label>
              <input type="text" id="field-note" value="${escapeHtml(d.note || '')}" placeholder="Esta canción siempre me recuerda a ti..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'apple_music':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL de Apple Music (canción, álbum o playlist):</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://music.apple.com/es/album/..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
              <p class="text-[11px] text-rose-200/70 mt-1">Se convertirá a <code>embed.music.apple.com</code> para escucharlo aquí mismo.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Dedicatoria (opcional):</label>
              <input type="text" id="field-note" value="${escapeHtml(d.note || '')}" placeholder="Dale play y cierra los ojos..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'youtube':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL de YouTube (watch, youtu.be, shorts o music.youtube):</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
              <p class="text-[11px] text-rose-200/70 mt-1">Extraemos el ID del video y lo reproducimos en 16:9 dentro de la app.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Nota sobre el video (opcional):</label>
              <input type="text" id="field-note" value="${escapeHtml(d.note || '')}" placeholder="Quería compartir este video contigo..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'tiktok':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL del video de TikTok:</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://www.tiktok.com/@usuario/video/7123456789012345678" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
              <p class="text-[11px] text-rose-200/70 mt-1">Usa el enlace completo (<code>tiktok.com/@usuario/video/ID</code>) para incrustar el reproductor vertical 9:16.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Comentario (opcional):</label>
              <input type="text" id="field-note" value="${escapeHtml(d.note || '')}" placeholder="¡Vi esto y pensé inmediatamente en nosotros!" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'letter':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Encabezado de la carta:</label>
              <input type="text" id="field-letter-title" value="${escapeHtml(d.title || `Para el amor de mi vida`)}" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Contenido de la carta (papel crema y tipografía cursiva):</label>
              <textarea id="field-letter-body" rows="6" required placeholder="Escribe aquí todo lo que siente tu corazón..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.body || '')}</textarea>
            </div>
          `;
          break;

        case 'voucher':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Título del Vale Canjeable:</label>
              <input type="text" id="field-voucher-title" required value="${escapeHtml(d.title || '')}" placeholder="Ej. Vale por una cena romántica a la luz de las velas" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Condiciones o detalles del regalo:</label>
              <textarea id="field-voucher-desc" rows="3" placeholder="Válido cualquier día del año, incluye abrazos ilimitados..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.desc || '')}</textarea>
            </div>
          `;
          break;

        case 'quiz':
          const questions = d.questions && d.questions.length ? d.questions : [
            { q: '¿Dónde fue nuestra primera cita?', options: ['En el cine', 'En un café', 'En el parque'], correct: 1 }
          ];
          tempEditorData.questions = questions;
          fieldsHtml = `
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[#ffccd5]">Preguntas de "¿Cuánto me conoces?":</span>
              <button type="button" onclick="addQuizQuestion()" class="px-3 py-1 rounded-lg bg-[#f5d061]/20 text-[#f5d061] text-xs font-semibold border border-[#f5d061]/40 cursor-pointer">+ Añadir pregunta</button>
            </div>
            <div id="quiz-questions-editor" class="space-y-3 max-h-64 overflow-y-auto pr-1">
              ${questions.map((item, qIdx) => `
                <div class="p-3 rounded-xl bg-[#0b132b] border border-white/15 space-y-2">
                  <div class="flex justify-between items-center gap-2">
                    <span class="text-xs font-bold text-[#f5d061]">Pregunta ${qIdx + 1}</span>
                    ${questions.length > 1 ? `<button type="button" onclick="removeQuizQuestion(${qIdx})" class="text-xs text-red-400 hover:underline">Eliminar</button>` : ''}
                  </div>
                  <input type="text" value="${escapeHtml(item.q)}" onchange="updateQuizField(${qIdx}, 'q', this.value)" placeholder="Escribe la pregunta..." class="w-full px-3 py-1.5 rounded-lg bg-[#070d1f] border border-white/15 text-xs text-white" />
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    ${[0, 1, 2].map(oIdx => `
                      <div class="flex items-center gap-1.5">
                        <input type="radio" name="correct-${qIdx}" ${item.correct === oIdx ? 'checked' : ''} onchange="updateQuizField(${qIdx}, 'correct', ${oIdx})" title="Marcar como correcta" />
                        <input type="text" value="${escapeHtml(item.options[oIdx] || '')}" onchange="updateQuizOption(${qIdx}, ${oIdx}, this.value)" placeholder="Opción ${oIdx + 1}" class="w-full px-2.5 py-1 rounded-lg bg-[#070d1f] border border-white/15 text-xs text-white" />
                      </div>
                    `).join('')}
                  </div>
                  <p class="text-[10px] text-rose-200/60">Marca el círculo de la respuesta correcta.</p>
                </div>
              `).join('')}
            </div>
          `;
          break;

        case 'puzzle':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Sube una foto cuadrada o vertical/horizontal (se dividirá en 3x3 piezas):</label>
              <input type="file" accept="image/*" onchange="handleSingleImageUpload(event, 'puzzleImage')" class="w-full text-xs text-rose-100 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] cursor-pointer" />
              ${d.puzzleImage ? `<img src="${d.puzzleImage}" class="mt-3 w-36 h-36 object-cover rounded-xl border border-[#f5d061]/40" />` : ''}
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Mensaje al completar el rompecabezas:</label>
              <input type="text" id="field-puzzle-msg" value="${escapeHtml(d.winMessage || '¡Armaste nuestro recuerdo! Te amo infinitamente ❤️')}" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'map':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Buscar lugar en OpenStreetMap (ej. "Real Plaza de Piura"):</label>
              <div class="flex gap-2">
                <input type="text" id="field-map-query" value="${escapeHtml(d.placeName || '')}" placeholder="Escribe el nombre del lugar..." class="flex-1 px-3.5 py-2 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
                <button type="button" onclick="searchOsmPlace()" class="px-4 py-2 rounded-xl bg-[#f5d061] text-[#070d1f] font-bold text-xs hover:brightness-110 cursor-pointer">
                  Buscar
                </button>
              </div>
              <div id="osm-results-list" class="mt-2 space-y-1.5"></div>
            </div>
            ${d.lat && d.lon ? `
              <div class="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-200">
                <strong>Lugar seleccionado:</strong> ${escapeHtml(d.displayName || d.placeName)}<br/>
                <span class="opacity-75">Coordenadas: ${Number(d.lat).toFixed(5)}, ${Number(d.lon).toFixed(5)}</span>
              </div>
            ` : ''}
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Nota romántica sobre este lugar:</label>
              <textarea id="field-map-note" rows="2" placeholder="Aquí nos dimos nuestro primer beso..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.note || '')}</textarea>
            </div>
          `;
          break;

        case 'reasons':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Título:</label>
              <input type="text" id="field-reasons-title" value="${escapeHtml(d.title || 'Razones por las que te amo')}" class="w-full px-3.5 py-2 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Escribe cada razón en una línea nueva:</label>
              <textarea id="field-reasons-list" rows="6" required placeholder="Por tu sonrisa que ilumina mis días&#10;Por cómo me abrazas cuando hace frío&#10;Porque contigo todo es mejor..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml((d.reasons || []).join('\n'))}</textarea>
            </div>
          `;
          break;

        case 'before_after':
          fieldsHtml = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Imagen 1 (Antes):</label>
                <input type="file" accept="image/*" onchange="handleSingleImageUpload(event, 'beforeImg')" class="w-full text-xs text-rose-100 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] cursor-pointer" />
                ${d.beforeImg ? `<img src="${d.beforeImg}" class="mt-2 h-32 w-full object-cover rounded-xl border border-white/20" />` : ''}
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Imagen 2 (Después - opcional):</label>
                <input type="file" accept="image/*" onchange="handleSingleImageUpload(event, 'afterImg')" class="w-full text-xs text-rose-100 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#f5d061] file:text-[#070d1f] cursor-pointer" />
                ${d.afterImg ? `<img src="${d.afterImg}" class="mt-2 h-32 w-full object-cover rounded-xl border border-white/20" />` : ''}
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Descripción debajo de la imagen:</label>
              <textarea id="field-ba-desc" rows="2" placeholder="Cómo empezamos vs. lo felices que somos hoy..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.desc || '')}</textarea>
            </div>
          `;
          break;

        case 'open_when':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Completa la frase: «Ábrelo cuando…»</label>
              <input type="text" id="field-openwhen-condition" required value="${escapeHtml(d.condition || '')}" placeholder="...me eches mucho de menos o necesites un abrazo" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Mensaje secreto dentro del sobre:</label>
              <textarea id="field-openwhen-secret" rows="5" required placeholder="Escribe la carta secreta que aparecerá al romper el sello lacrado..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none">${escapeHtml(d.secret || '')}</textarea>
            </div>
          `;
          break;

        case 'countdown':
          const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
          const selDay = d.targetDay || 25;
          const selMonth = d.targetMonth !== undefined ? d.targetMonth : 11;
          const selYear = d.targetYear || new Date().getFullYear();

          let dayOpts = '';
          for (let i = 1; i <= 31; i++) {
            dayOpts += `<option value="${i}" ${i === Number(selDay) ? 'selected' : ''}>${i}</option>`;
          }
          let monthOpts = months.map((m, idx) => `<option value="${idx}" ${idx === Number(selMonth) ? 'selected' : ''}>${m}</option>`).join('');
          let yearOpts = '';
          const baseYear = new Date().getFullYear();
          for (let y = baseYear; y <= baseYear + 5; y++) {
            yearOpts += `<option value="${y}" ${y === Number(selYear) ? 'selected' : ''}>${y}</option>`;
          }

          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Faltan para… [texto]:</label>
              <input type="text" id="field-cd-label" required value="${escapeHtml(d.label || '')}" placeholder="Nuestro próximo aniversario / Nuestro viaje juntos" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Fecha objetivo (Día, Mes y Año):</label>
              <div class="grid grid-cols-3 gap-2">
                <select id="field-cd-day" class="px-3 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white">${dayOpts}</select>
                <select id="field-cd-month" class="px-3 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white">${monthOpts}</select>
                <select id="field-cd-year" class="px-3 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white">${yearOpts}</select>
              </div>
            </div>
          `;
          break;

        case 'gif':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL directa del GIF (.gif):</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://media.giphy.com/media/.../giphy.gif" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Nota discreta de copyright / atribución:</label>
              <input type="text" id="field-gif-credit" value="${escapeHtml(d.credit || 'GIF vía Giphy / Derechos de su respectivo autor')}" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;

        case 'link_card':
          fieldsHtml = `
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">URL de destino:</label>
              <input type="url" id="field-url" required value="${escapeHtml(d.url || '')}" placeholder="https://..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Título de la tarjeta:</label>
              <input type="text" id="field-link-title" value="${escapeHtml(d.title || '')}" placeholder="Ej. Nuestra lista de deseos / Reserva especial" class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#ffccd5] mb-1.5">Descripción breve (opcional):</label>
              <input type="text" id="field-link-desc" value="${escapeHtml(d.desc || '')}" placeholder="Haz clic en la tarjeta para descubrir esta sorpresa..." class="w-full px-3.5 py-2.5 rounded-xl bg-[#0b132b] border border-white/15 text-sm text-white focus:border-[#f5d061] focus:outline-none" />
            </div>
          `;
          break;
      }

      box.innerHTML = headerHtml + fieldsHtml;
    }

    /* --- Helpers de carga de archivos y compresión Canvas --- */
    function compressImageToDataUrl(file, maxDim = 800, quality = 0.72) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.onerror = reject;
          img.src = ev.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    async function handleSingleImageUpload(event, targetProp) {
      const file = event.target.files[0];
      if (!file) return;
      try {
        const compressed = await compressImageToDataUrl(file);
        tempEditorData[targetProp] = compressed;
        renderDynamicEditorFields();
        showToast('Imagen cargada y optimizada ✨', 'success');
      } catch (err) {
        showToast('No se pudo procesar la imagen', 'error');
      }
    }

    async function handleMultiImageUpload(event) {
      const files = Array.from(event.target.files || []);
      if (!files.length) return;
      if (!tempEditorData.images) tempEditorData.images = [];
      for (const f of files.slice(0, 8)) {
        try {
          const compressed = await compressImageToDataUrl(f, 750, 0.7);
          tempEditorData.images.push(compressed);
        } catch (e) {
          console.warn(e);
        }
      }
      renderDynamicEditorFields();
      showToast(`${files.length} foto(s) agregadas a la galería 🖼️`, 'success');
    }

    function removeGalleryImage(idx) {
      if (tempEditorData.images) {
        tempEditorData.images.splice(idx, 1);
        renderDynamicEditorFields();
      }
    }

    function handleMediaFileUpload(event, targetProp, maxMB) {
      const file = event.target.files[0];
      if (!file) return;
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > maxMB) {
        showToast(`El archivo pesa ${sizeMB.toFixed(1)}MB. Se cargará en esta sesión (puede exceder localStorage si es muy grande).`, 'info');
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        tempEditorData[targetProp] = e.target.result;
        renderDynamicEditorFields();
        showToast('Archivo multimedia listo ✅', 'success');
      };
      reader.readAsDataURL(file);
    }

    /* --- Helpers de Quiz en Editor --- */
    function addQuizQuestion() {
      if (!tempEditorData.questions) tempEditorData.questions = [];
      tempEditorData.questions.push({ q: '', options: ['', '', ''], correct: 0 });
      renderDynamicEditorFields();
    }

    function removeQuizQuestion(idx) {
      tempEditorData.questions.splice(idx, 1);
      renderDynamicEditorFields();
    }

    function updateQuizField(qIdx, key, val) {
      tempEditorData.questions[qIdx][key] = val;
    }

    function updateQuizOption(qIdx, oIdx, val) {
      tempEditorData.questions[qIdx].options[oIdx] = val;
    }

    /* --- Helper Buscador OpenStreetMap Nominatim --- */
    async function searchOsmPlace() {
      const query = document.getElementById('field-map-query').value.trim();
      if (!query) {
        showToast('Escribe el nombre de un lugar primero', 'info');
        return;
      }
      const resultsDiv = document.getElementById('osm-results-list');
      resultsDiv.innerHTML = `<p class="text-xs text-[#f5d061]">Buscando en OpenStreetMap...</p>`;

      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, { headers: { 'Accept-Language': 'es' } });
        const data = await res.json();

        if (!data || data.length === 0) {
          resultsDiv.innerHTML = `<p class="text-xs text-rose-300">No se encontraron resultados. Intenta con ciudad o país.</p>`;
          return;
        }

        resultsDiv.innerHTML = data.map((place, idx) => `
          <button type="button" onclick='selectOsmPlace(${JSON.stringify({
            placeName: query,
            displayName: place.display_name,
            lat: place.lat,
            lon: place.lon
          }).replace(/'/g, "&apos;")})' class="w-full text-left p-2.5 rounded-xl bg-[#070d1f] hover:bg-[#a82039]/40 border border-white/15 text-xs text-rose-100 transition flex items-start gap-2 cursor-pointer">
            <span>📍</span>
            <span>${escapeHtml(place.display_name)}</span>
          </button>
        `).join('');
      } catch (err) {
        resultsDiv.innerHTML = `<p class="text-xs text-red-300">Error al consultar OpenStreetMap.</p>`;
      }
    }

    function selectOsmPlace(placeObj) {
      tempEditorData.placeName = placeObj.placeName;
      tempEditorData.displayName = placeObj.displayName;
      tempEditorData.lat = placeObj.lat;
      tempEditorData.lon = placeObj.lon;
      renderDynamicEditorFields();
      showToast('Ubicación fijada en el mapa 📍', 'success');
    }

    /* --- Guardar contenido del Día --- */
    function handleSaveDayContent(e) {
      e.preventDefault();
      if (!editingDayNumber) return;

      const payload = { ...tempEditorData, type: selectedOptionType };

      switch (selectedOptionType) {
        case 'photo_caption':
          if (!payload.imageData) {
            showToast('Por favor sube una imagen', 'error');
            return;
          }
          payload.caption = document.getElementById('field-caption').value.trim();
          break;

        case 'gallery':
          if (!payload.images || payload.images.length === 0) {
            showToast('Sube al menos una foto para la galería', 'error');
            return;
          }
          payload.title = document.getElementById('field-gallery-title').value.trim();
          break;

        case 'video':
          if (!payload.videoData) {
            showToast('Por favor selecciona un video desde tu equipo', 'error');
            return;
          }
          payload.caption = document.getElementById('field-video-caption').value.trim();
          break;

        case 'audio':
          if (!payload.audioData) {
            showToast('Por favor sube un archivo de audio', 'error');
            return;
          }
          payload.title = document.getElementById('field-audio-title').value.trim();
          break;

        case 'spotify':
        case 'apple_music':
        case 'youtube':
        case 'tiktok':
          payload.url = document.getElementById('field-url').value.trim();
          payload.note = document.getElementById('field-note').value.trim();
          break;

        case 'letter':
          payload.title = document.getElementById('field-letter-title').value.trim();
          payload.body = document.getElementById('field-letter-body').value.trim();
          break;

        case 'voucher':
          payload.title = document.getElementById('field-voucher-title').value.trim();
          payload.desc = document.getElementById('field-voucher-desc').value.trim();
          payload.redeemed = payload.redeemed || false;
          break;

        case 'quiz':
          if (!payload.questions || payload.questions.some(q => !q.q.trim())) {
            showToast('Completa el texto de todas las preguntas', 'error');
            return;
          }
          break;

        case 'puzzle':
          if (!payload.puzzleImage) {
            showToast('Sube una imagen para crear el puzzle 3x3', 'error');
            return;
          }
          payload.winMessage = document.getElementById('field-puzzle-msg').value.trim();
          break;

        case 'map':
          if (!payload.lat || !payload.lon) {
            showToast('Busca y selecciona un lugar en la lista de resultados', 'error');
            return;
          }
          payload.note = document.getElementById('field-map-note').value.trim();
          break;

        case 'reasons':
          payload.title = document.getElementById('field-reasons-title').value.trim();
          const lines = document.getElementById('field-reasons-list').value
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean);
          if (!lines.length) {
            showToast('Escribe al menos una razón', 'error');
            return;
          }
          payload.reasons = lines;
          break;

        case 'before_after':
          if (!payload.beforeImg) {
            showToast('Sube al menos la primera imagen', 'error');
            return;
          }
          payload.desc = document.getElementById('field-ba-desc').value.trim();
          break;

        case 'open_when':
          payload.condition = document.getElementById('field-openwhen-condition').value.trim();
          payload.secret = document.getElementById('field-openwhen-secret').value.trim();
          break;

        case 'countdown':
          payload.label = document.getElementById('field-cd-label').value.trim();
          payload.targetDay = Number(document.getElementById('field-cd-day').value);
          payload.targetMonth = Number(document.getElementById('field-cd-month').value);
          payload.targetYear = Number(document.getElementById('field-cd-year').value);
          break;

        case 'gif':
          payload.url = document.getElementById('field-url').value.trim();
          payload.credit = document.getElementById('field-gif-credit').value.trim();
          break;

        case 'link_card':
          payload.url = document.getElementById('field-url').value.trim();
          payload.title = document.getElementById('field-link-title').value.trim();
          payload.desc = document.getElementById('field-link-desc').value.trim();
          break;
      }

      appState.days[editingDayNumber] = payload;
      saveState();
      renderCalendarGrid();
      closeEditorModal();
      showToast(`¡Sorpresa del Día ${editingDayNumber} guardada! 🎁`, 'success');
    }

    function deleteCurrentDayContent() {
      if (!editingDayNumber) return;
      delete appState.days[editingDayNumber];
      saveState();
      renderCalendarGrid();
      closeEditorModal();
      showToast(`Contenido del Día ${editingDayNumber} eliminado`, 'info');
    }

    /* =====================================================================
       8. CONVERSORES ESTRICTOS DE URLs PARA EMBEBIDOS DENTRO DE LA APP
       ===================================================================== */
    function parseYouTubeEmbedUrl(rawUrl) {
      try {
        const u = new URL(rawUrl.trim());
        let videoId = '';
        if (u.hostname.includes('youtu.be')) {
          videoId = u.pathname.replace('/', '').split('/')[0];
        } else if (u.pathname.includes('/shorts/')) {
          videoId = u.pathname.split('/shorts/')[1].split('/')[0];
        } else if (u.pathname.includes('/embed/')) {
          videoId = u.pathname.split('/embed/')[1].split('/')[0];
        } else {
          videoId = u.searchParams.get('v') || '';
        }
        videoId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');
        return videoId ? `https://www.youtube.com/embed/${videoId}?rel=0` : null;
      } catch (e) {
        return null;
      }
    }

    function parseSpotifyEmbedUrl(rawUrl) {
      try {
        const u = new URL(rawUrl.trim());
        if (!u.hostname.includes('spotify.com')) return null;
        // Limpiar prefijos regionales como /intl-es/
        let path = u.pathname.replace(/^\/intl-[a-z-]+/i, '');
        if (!path.startsWith('/embed/')) {
          path = '/embed' + (path.startsWith('/') ? path : '/' + path);
        }
        return `https://open.spotify.com${path}`;
      } catch (e) {
        return null;
      }
    }

    function parseAppleMusicEmbedUrl(rawUrl) {
      try {
        const u = new URL(rawUrl.trim());
        if (!u.hostname.includes('music.apple.com')) return null;
        return `https://embed.music.apple.com${u.pathname}${u.search}`;
      } catch (e) {
        return null;
      }
    }

    function parseTikTokVideoId(rawUrl) {
      try {
        const clean = rawUrl.trim();
        // Patrón estándar: /video/1234567890123456789 o /v/1234567890123456789
        const match = clean.match(/(?:\/video\/|\/v\/)(\d{8,25})/);
        if (match && match[1]) {
          return match[1];
        }
        return null;
      } catch (e) {
        return null;
      }
    }

    /* =====================================================================
       9. VISTA DEL DÍA (RENDERIZADO DE LAS 19 OPCIONES EN TARJETA CENTRADA)
       ===================================================================== */
    function openDayViewer(day) {
      // Limpiar intervalos o mapas previos si existían
      if (activeCountdownInterval) {
        clearInterval(activeCountdownInterval);
        activeCountdownInterval = null;
      }
      if (activeLeafletMap) {
        activeLeafletMap.remove();
        activeLeafletMap = null;
      }

      const data = appState.days[day];
      const optMeta = data ? CONTENT_OPTIONS.find(o => o.id === data.type) : null;

      document.getElementById('viewer-day-title').textContent = `Día ${day}`;
      document.getElementById('viewer-day-badge').textContent = optMeta ? optMeta.label : `Para ${appState.girlName} & ${appState.boyName}`;
      document.getElementById('viewer-day-icon').textContent = optMeta ? optMeta.icon : '💝';

      const body = document.getElementById('viewer-content-body');
      body.innerHTML = '';

      if (!data || !data.type) {
        body.innerHTML = `
          <div class="text-center py-8 px-4 space-y-3">
            <div class="text-4xl">✨🎄✨</div>
            <h3 class="font-romantic text-3xl text-[#f5d061]">Un abrazo navideño para ${escapeHtml(appState.girlName)} & ${escapeHtml(appState.boyName)}</h3>
            <p class="text-sm text-rose-100/80 max-w-md mx-auto">
              Aún no se ha configurado una sorpresa específica para el Día ${day}, pero cada día juntos ya es el mejor regalo.
            </p>
          </div>
        `;
        document.getElementById('day-viewer-modal').classList.remove('hidden');
        return;
      }

      switch (data.type) {
        /* 1. FOTO DE PIE */
        case 'photo_caption':
          body.innerHTML = `
            <div class="bg-[#070d1f]/75 p-4 rounded-2xl border border-[#f5d061]/30 space-y-4">
              <img src="${data.imageData}" alt="Recuerdo del día ${day}" class="w-full max-h-[60vh] object-contain rounded-xl mx-auto shadow-lg" />
              ${data.caption ? `<p class="font-handwriting text-2xl sm:text-3xl text-center text-[#ffccd5] px-2 pt-1">${escapeHtml(data.caption)}</p>` : ''}
            </div>
          `;
          break;

        /* 2. GALERÍA */
        case 'gallery':
          galleryIndex = 0;
          const imgs = data.images || [];
          body.innerHTML = `
            <div class="space-y-4">
              ${data.title ? `<h3 class="font-serif-luxury text-xl text-center text-[#f5d061]">${escapeHtml(data.title)}</h3>` : ''}
              <div class="relative bg-[#070d1f]/80 rounded-2xl border border-[#f5d061]/30 overflow-hidden p-2">
                <img id="gallery-main-img" src="${imgs[0]}" class="w-full h-72 sm:h-96 object-contain rounded-xl mx-auto transition" />
                ${imgs.length > 1 ? `
                  <button onclick="changeGallerySlide(-1, ${day})" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070d1f]/80 hover:bg-[#f5d061] hover:text-[#070d1f] text-white border border-[#f5d061]/40 flex items-center justify-center shadow-lg cursor-pointer">‹</button>
                  <button onclick="changeGallerySlide(1, ${day})" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070d1f]/80 hover:bg-[#f5d061] hover:text-[#070d1f] text-white border border-[#f5d061]/40 flex items-center justify-center shadow-lg cursor-pointer">›</button>
                ` : ''}
              </div>
              <div class="flex justify-center gap-2 overflow-x-auto py-1">
                ${imgs.map((src, idx) => `
                  <img src="${src}" onclick="setGallerySlide(${idx}, ${day})" class="gallery-thumb w-14 h-14 object-cover rounded-lg cursor-pointer border-2 ${idx === 0 ? 'border-[#f5d061]' : 'border-transparent opacity-60'}" />
                `).join('')}
              </div>
            </div>
          `;
          break;

        /* 3. VIDEO */
        case 'video':
          body.innerHTML = `
            <div class="space-y-4">
              <div class="rounded-2xl overflow-hidden border border-[#f5d061]/35 bg-black shadow-xl">
                <video src="${data.videoData}" controls class="w-full max-h-[60vh] mx-auto"></video>
              </div>
              ${data.caption ? `<p class="text-center text-sm sm:text-base text-rose-100">${escapeHtml(data.caption)}</p>` : ''}
            </div>
          `;
          break;

        /* 4. AUDIO O NOTA DE VOZ */
        case 'audio':
          body.innerHTML = `
            <div class="bg-gradient-to-br from-[#80182b]/50 to-[#111c3a] p-6 rounded-2xl border border-[#f5d061]/40 text-center space-y-4">
              <div class="w-16 h-16 mx-auto rounded-full bg-[#f5d061]/20 border border-[#f5d061] flex items-center justify-center text-3xl animate-pulse">
                🎙️
              </div>
              <h3 class="font-serif-luxury text-xl text-[#f5d061]">${escapeHtml(data.title || 'Nota de voz especial')}</h3>
              <audio src="${data.audioData}" controls class="w-full"></audio>
            </div>
          `;
          break;

        /* 5. SPOTIFY (EMBEBIDO DENTRO DE LA TARJETA) */
        case 'spotify': {
          const embedUrl = parseSpotifyEmbedUrl(data.url);
          body.innerHTML = `
            <div class="space-y-4">
              ${data.note ? `<p class="text-center text-sm sm:text-base text-[#ffccd5] italic">"${escapeHtml(data.note)}"</p>` : ''}
              ${embedUrl ? `
                <div class="rounded-2xl overflow-hidden border border-[#f5d061]/30 shadow-xl bg-[#070d1f]">
                  <iframe
                    src="${embedUrl}"
                    width="100%"
                    height="352"
                    frameborder="0"
                    allowfullscreen=""
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  ></iframe>
                </div>
              ` : `
                <div class="p-4 rounded-xl bg-red-950/50 border border-red-400/30 text-center text-sm text-rose-100">
                  No se pudo reconocer el enlace de Spotify. Asegúrate de usar un enlace válido de <code>open.spotify.com</code>.
                </div>
              `}
            </div>
          `;
          break;
        }

        /* 6. APPLE MUSIC (EMBEBIDO DENTRO DE LA TARJETA) */
        case 'apple_music': {
          const embedUrl = parseAppleMusicEmbedUrl(data.url);
          body.innerHTML = `
            <div class="space-y-4">
              ${data.note ? `<p class="text-center text-sm sm:text-base text-[#ffccd5] italic">"${escapeHtml(data.note)}"</p>` : ''}
              ${embedUrl ? `
                <div class="rounded-2xl overflow-hidden border border-[#f5d061]/30 shadow-xl bg-[#070d1f]">
                  <iframe
                    allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                    frameborder="0"
                    height="350"
                    style="width:100%;overflow:hidden;border-radius:12px;"
                    sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                    src="${embedUrl}"
                  ></iframe>
                </div>
              ` : `
                <div class="p-4 rounded-xl bg-red-950/50 border border-red-400/30 text-center text-sm text-rose-100">
                  Enlace de Apple Music no válido. Debe comenzar con <code>https://music.apple.com/...</code>
                </div>
              `}
            </div>
          `;
          break;
        }

        /* 7. YOUTUBE (EMBEBIDO 16:9 DENTRO DE LA TARJETA) */
        case 'youtube': {
          const embedUrl = parseYouTubeEmbedUrl(data.url);
          body.innerHTML = `
            <div class="space-y-4">
              ${data.note ? `<p class="text-center text-sm sm:text-base text-[#ffccd5] italic">"${escapeHtml(data.note)}"</p>` : ''}
              ${embedUrl ? `
                <div class="relative w-full aspect-video rounded-2xl overflow-hidden border border-[#f5d061]/35 shadow-xl bg-black">
                  <iframe
                    src="${embedUrl}"
                    class="absolute inset-0 w-full h-full"
                    title="Reproductor de YouTube"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowfullscreen
                  ></iframe>
                </div>
              ` : `
                <div class="p-4 rounded-xl bg-red-950/50 border border-red-400/30 text-center text-sm text-rose-100">
                  No se pudo extraer el ID del video de YouTube. Verifica el enlace ingresado.
                </div>
              `}
            </div>
          `;
          break;
        }

        /* 8. TIKTOK (EMBEBIDO VERTICAL 9:16 DENTRO DE LA TARJETA) */
        case 'tiktok': {
          const videoId = parseTikTokVideoId(data.url);
          body.innerHTML = `
            <div class="space-y-4 flex flex-col items-center">
              ${data.note ? `<p class="text-center text-sm sm:text-base text-[#ffccd5] italic">"${escapeHtml(data.note)}"</p>` : ''}
              ${videoId ? `
                <div class="w-full max-w-[330px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-[#f5d061]/40 shadow-2xl bg-black">
                  <iframe
                    src="https://www.tiktok.com/embed/v2/${videoId}"
                    class="w-full h-full"
                    frameborder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowfullscreen
                  ></iframe>
                </div>
              ` : `
                <div class="w-full max-w-[320px] aspect-[9/16] rounded-2xl bg-gradient-to-b from-[#162447] to-[#070d1f] border-2 border-[#f5d061]/40 p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-xl">
                  <div class="text-5xl">📱</div>
                  <h4 class="font-serif-luxury text-lg text-[#f5d061]">Video de TikTok</h4>
                  <p class="text-xs text-rose-100/80 leading-relaxed">
                    Este es un enlace acortado de TikTok (<code>vm.tiktok.com</code>) que no contiene el ID numérico directo en la URL. Puedes abrirlo directamente aquí:
                  </p>
                  <a href="${escapeHtml(data.url)}" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#a82039] to-[#80182b] text-white font-semibold text-xs border border-[#f5d061]/50 hover:brightness-110 transition">
                    Ver video en TikTok ↗
                  </a>
                </div>
              `}
            </div>
          `;
          break;
        }

        /* 9. CARTA (PAPEL CREMA CON TIPOGRAFÍA CURSIVA Y SCROLL) */
        case 'letter':
          body.innerHTML = `
            <div class="cream-letter rounded-2xl p-6 sm:p-9 max-h-[62vh] overflow-y-auto">
              <div class="text-right text-xs text-[#80182b]/70 font-serif-luxury italic mb-2">
                Diciembre • Para ${escapeHtml(appState.girlName)} & ${escapeHtml(appState.boyName)}
              </div>
              <h3 class="font-romantic text-3xl sm:text-4xl text-[#80182b] mb-4">
                ${escapeHtml(data.title || 'Mi carta para ti')}
              </h3>
              <div class="font-handwriting text-2xl sm:text-[26px] leading-relaxed whitespace-pre-line text-[#2d161b]">
                ${escapeHtml(data.body)}
              </div>
              <div class="mt-6 pt-4 border-t border-[#d4af37]/40 text-right font-romantic text-2xl text-[#80182b]">
                Con todo mi amor ❤️
              </div>
            </div>
          `;
          break;

        /* 10. VALE CANJEABLE */
        case 'voucher':
          body.innerHTML = `
            <div class="coupon-ticket rounded-3xl p-6 sm:p-8 text-center space-y-4">
              <div class="inline-block px-3 py-1 rounded-full bg-[#f5d061]/20 border border-[#f5d061] text-[11px] uppercase tracking-widest text-[#f5d061] font-bold">
                🎟️ Vale Oficial de Amor
              </div>
              <h3 class="font-serif-luxury text-2xl sm:text-3xl font-bold text-white">
                ${escapeHtml(data.title)}
              </h3>
              <p class="text-sm text-rose-100/90 max-w-md mx-auto leading-relaxed">
                ${escapeHtml(data.desc || 'Válido para ser canjeado cuando tú lo desees.')}
              </p>
              <div class="pt-3">
                ${data.redeemed ? `
                  <div class="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-950/80 border border-emerald-400 text-emerald-200 font-bold text-sm">
                    <span>✅ ¡Vale canjeado con éxito!</span>
                  </div>
                ` : `
                  <button onclick="redeemDayVoucher(${day})" class="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#f5d061] to-[#d4af37] hover:brightness-110 text-[#070d1f] font-bold text-sm shadow-lg transition cursor-pointer">
                    ✨ ¡Canjear este vale ahora!
                  </button>
                `}
              </div>
            </div>
          `;
          break;

        /* 11. QUIZ DE PAREJAS */
        case 'quiz':
          renderInteractiveQuiz(day, data.questions || []);
          break;

        /* 12. PUZZLE DE NUESTRAS FOTOS (3x3 = 9 PIEZAS INTERACTIVAS) */
        case 'puzzle':
          renderInteractivePuzzle(data.puzzleImage, data.winMessage);
          break;

        /* 13. MAPA DE NUESTROS LUGARES (LEAFLET + OPENSTREETMAP) */
        case 'map':
          body.innerHTML = `
            <div class="space-y-4">
              <div class="bg-[#070d1f]/80 p-3.5 rounded-2xl border border-[#f5d061]/30 flex items-start gap-2.5">
                <span class="text-xl">📍</span>
                <div>
                  <h4 class="font-bold text-sm text-[#f5d061]">${escapeHtml(data.placeName || 'Nuestro lugar especial')}</h4>
                  <p class="text-xs text-rose-200/75">${escapeHtml(data.displayName || '')}</p>
                </div>
              </div>
              <div id="day-leaflet-map" class="w-full h-72 sm:h-80 rounded-2xl border border-[#f5d061]/35 shadow-xl"></div>
              ${data.note ? `
                <div class="p-4 rounded-2xl bg-[#80182b]/30 border border-[#ffccd5]/25 text-center font-handwriting text-2xl text-[#ffccd5]">
                  "${escapeHtml(data.note)}"
                </div>
              ` : ''}
            </div>
          `;
          setTimeout(() => initDayLeafletMap(Number(data.lat), Number(data.lon), data.placeName, data.note), 80);
          break;

        /* 14. RAZONES POR QUÉ TE QUIERO */
        case 'reasons':
          body.innerHTML = `
            <div class="space-y-4">
              <h3 class="font-romantic text-3xl sm:text-4xl text-center text-[#f5d061]">
                ${escapeHtml(data.title || 'Razones por las que te quiero')}
              </h3>
              <div class="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
                ${(data.reasons || []).map((r, i) => `
                  <div class="p-3.5 rounded-2xl bg-gradient-to-r from-[#80182b]/45 to-[#111c3a] border border-[#f5d061]/25 flex items-center gap-3">
                    <span class="w-8 h-8 rounded-full bg-[#f5d061] text-[#070d1f] font-bold text-xs flex items-center justify-center shrink-0">
                      ${i + 1}
                    </span>
                    <p class="text-sm sm:text-base text-rose-50">${escapeHtml(r)}</p>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          break;

        /* 15. ANTES Y DESPUÉS */
        case 'before_after':
          body.innerHTML = `
            <div class="space-y-4">
              <div class="grid grid-cols-1 ${data.afterImg ? 'sm:grid-cols-2' : ''} gap-3">
                <div class="bg-[#070d1f]/80 p-2.5 rounded-2xl border border-[#f5d061]/30">
                  <span class="block text-center text-xs font-bold uppercase tracking-wider text-[#f5d061] mb-2">Antes ✨</span>
                  <img src="${data.beforeImg}" class="w-full h-60 object-cover rounded-xl" />
                </div>
                ${data.afterImg ? `
                  <div class="bg-[#070d1f]/80 p-2.5 rounded-2xl border border-[#ffccd5]/40">
                    <span class="block text-center text-xs font-bold uppercase tracking-wider text-[#ffccd5] mb-2">Después ❤️</span>
                    <img src="${data.afterImg}" class="w-full h-60 object-cover rounded-xl" />
                  </div>
                ` : ''}
              </div>
              ${data.desc ? `
                <p class="text-center font-handwriting text-2xl sm:text-3xl text-[#ffccd5] px-2">
                  ${escapeHtml(data.desc)}
                </p>
              ` : ''}
            </div>
          `;
          break;

        /* 16. SOBRE «ÁBRELO CUANDO…» */
        case 'open_when':
          body.innerHTML = `
            <div id="open-when-stage" class="py-3">
              <div onclick="revealOpenWhenSecret()" class="envelope-box rounded-3xl p-8 sm:p-10 text-center cursor-pointer space-y-5">
                <p class="text-xs uppercase tracking-[0.25em] text-[#f5d061] font-bold">
                  Sobre Secreto
                </p>
                <h3 class="font-romantic text-4xl sm:text-5xl text-white">
                  Ábrelo cuando…
                </h3>
                <p class="font-serif-luxury italic text-lg sm:text-xl text-[#ffccd5]">
                  "${escapeHtml(data.condition)}"
                </p>
                <div class="pt-2">
                  <div class="wax-seal w-16 h-16 mx-auto rounded-full flex items-center justify-center text-2xl text-[#4a0b17] font-bold">
                    ❤️
                  </div>
                  <p class="text-xs text-[#f5d061] mt-3 font-semibold animate-pulse">
                    Toca el sello dorado para abrir el sobre
                  </p>
                </div>
              </div>
              <div id="open-when-letter-reveal" class="hidden cream-letter rounded-2xl p-6 sm:p-8 animate-pop">
                <p class="text-xs uppercase tracking-widest text-[#80182b] font-bold mb-2">
                  Ábrelo cuando ${escapeHtml(data.condition)}
                </p>
                <div class="font-handwriting text-2xl sm:text-[26px] leading-relaxed whitespace-pre-line text-[#2d161b]">
                  ${escapeHtml(data.secret)}
                </div>
              </div>
            </div>
          `;
          break;

        /* 17. CUENTA ATRÁS EN TIEMPO REAL */
        case 'countdown':
          body.innerHTML = `
            <div class="bg-gradient-to-b from-[#80182b]/40 to-[#070d1f]/90 p-6 sm:p-8 rounded-3xl border border-[#f5d061]/35 text-center space-y-5">
              <p class="text-xs uppercase tracking-[0.25em] text-[#f5d061] font-semibold">
                Contador Especial
              </p>
              <h3 class="font-serif-luxury text-2xl sm:text-3xl font-bold text-white">
                Faltan para… <span class="text-[#ffccd5]">${escapeHtml(data.label)}</span>
              </h3>
              <div id="realtime-countdown-boxes" class="grid grid-cols-4 gap-2 sm:gap-4 max-w-md mx-auto">
                <!-- Días, Horas, Minutos, Segundos -->
              </div>
              <p id="realtime-countdown-target-text" class="text-xs text-rose-200/75"></p>
            </div>
          `;
          startLiveCountdown(data.targetYear, data.targetMonth, data.targetDay);
          break;

        /* 18. GIF */
        case 'gif':
          body.innerHTML = `
            <div class="space-y-3 text-center">
              <div class="bg-[#070d1f]/80 p-3 rounded-2xl border border-[#f5d061]/30 inline-block max-w-full">
                <img
                  src="${escapeHtml(data.url)}"
                  alt="GIF animado"
                  onerror="this.onerror=null;this.src='https://placehold.co/480x320/111c3a/f5d061?text=No+se+pudo+cargar+el+GIF';"
                  class="max-h-[55vh] rounded-xl mx-auto"
                />
              </div>
              ${data.credit ? `<p class="text-[11px] text-rose-200/55 italic">${escapeHtml(data.credit)}</p>` : ''}
            </div>
          `;
          break;

        /* 19. ENLACE CON TARJETA */
        case 'link_card': {
          let domain = data.url;
          try {
            domain = new URL(data.url).hostname.replace(/^www\./, '');
          } catch (e) {}
          const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
          body.innerHTML = `
            <div class="bg-gradient-to-br from-[#162447] to-[#0b132b] rounded-3xl p-6 border-2 border-[#f5d061]/40 shadow-xl space-y-4">
              <div class="flex items-center gap-3.5">
                <img src="${faviconUrl}" onerror="this.style.display='none'" class="w-12 h-12 rounded-2xl bg-white/10 p-2 border border-white/15 shrink-0" />
                <div class="min-w-0">
                  <span class="text-xs uppercase tracking-wider text-[#f5d061] font-semibold block truncate">${escapeHtml(domain)}</span>
                  <h3 class="font-serif-luxury text-xl font-bold text-white truncate">
                    ${escapeHtml(data.title || 'Sorpresa enlazada para ti')}
                  </h3>
                </div>
              </div>
              ${data.desc ? `<p class="text-sm text-rose-100/85 leading-relaxed">${escapeHtml(data.desc)}</p>` : ''}
              <div class="pt-2">
                <a
                  href="${escapeHtml(data.url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#f5d061] to-[#d4af37] hover:brightness-110 text-[#070d1f] font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition"
                >
                  <span>Abrir enlace especial</span>
                  <span>↗</span>
                </a>
              </div>
            </div>
          `;
          break;
        }
      }

      document.getElementById('day-viewer-modal').classList.remove('hidden');
      lucide.createIcons();
    }

    function closeDayViewer() {
      if (activeCountdownInterval) {
        clearInterval(activeCountdownInterval);
        activeCountdownInterval = null;
      }
      if (activeLeafletMap) {
        activeLeafletMap.remove();
        activeLeafletMap = null;
      }
      document.getElementById('day-viewer-modal').classList.add('hidden');
    }

    /* --- Lógica Interactiva de Carrusel Galería --- */
    function changeGallerySlide(delta, day) {
      const imgs = (appState.days[day] && appState.days[day].images) || [];
      if (!imgs.length) return;
      galleryIndex = (galleryIndex + delta + imgs.length) % imgs.length;
      updateGalleryDisplay(imgs);
    }

    function setGallerySlide(idx, day) {
      const imgs = (appState.days[day] && appState.days[day].images) || [];
      galleryIndex = idx;
      updateGalleryDisplay(imgs);
    }

    function updateGalleryDisplay(imgs) {
      const mainImg = document.getElementById('gallery-main-img');
      if (mainImg) mainImg.src = imgs[galleryIndex];
      document.querySelectorAll('.gallery-thumb').forEach((el, i) => {
        el.className = `gallery-thumb w-14 h-14 object-cover rounded-lg cursor-pointer border-2 ${
          i === galleryIndex ? 'border-[#f5d061]' : 'border-transparent opacity-60'
        }`;
      });
    }

    /* --- Lógica Interactiva de Vale Canjeable --- */
    function redeemDayVoucher(day) {
      if (appState.days[day]) {
        appState.days[day].redeemed = true;
        saveState();
        openDayViewer(day);
        showToast('¡Vale canjeado! Disfruten su regalo juntos ❤️', 'success');
      }
    }

    /* --- Lógica Interactiva de Sobre «Ábrelo cuando…» --- */
    function revealOpenWhenSecret() {
      const box = document.querySelector('#open-when-stage .envelope-box');
      const reveal = document.getElementById('open-when-letter-reveal');
      if (box && reveal) {
        box.classList.add('hidden');
        reveal.classList.remove('hidden');
      }
    }

    /* --- Lógica Interactiva de Quiz de Parejas --- */
    function renderInteractiveQuiz(day, questions) {
      const body = document.getElementById('viewer-content-body');
      if (!questions.length) return;

      let currentQ = 0;
      let score = 0;

      function showQuestion() {
        const qObj = questions[currentQ];
        body.innerHTML = `
          <div class="bg-[#070d1f]/80 p-6 rounded-3xl border border-[#f5d061]/35 space-y-5">
            <div class="flex items-center justify-between text-xs text-[#f5d061] font-semibold">
              <span>¿Cuánto me conoces?</span>
              <span>Pregunta ${currentQ + 1} de ${questions.length}</span>
            </div>
            <h3 class="font-serif-luxury text-xl sm:text-2xl text-white font-bold">
              ${escapeHtml(qObj.q)}
            </h3>
            <div class="space-y-2.5">
              ${qObj.options.map((optText, idx) => optText ? `
                <button
                  type="button"
                  onclick="window._answerQuiz(${idx})"
                  class="w-full text-left p-3.5 rounded-2xl bg-white/5 hover:bg-[#a82039]/60 border border-white/15 hover:border-[#f5d061] text-sm text-rose-50 transition flex items-center gap-3 cursor-pointer"
                >
                  <span class="w-7 h-7 rounded-full bg-[#f5d061]/20 text-[#f5d061] font-bold text-xs flex items-center justify-center shrink-0">
                    ${String.fromCharCode(65 + idx)}
                  </span>
                  <span>${escapeHtml(optText)}</span>
                </button>
              ` : '').join('')}
            </div>
          </div>
        `;
      }

      window._answerQuiz = (chosenIdx) => {
        if (chosenIdx === questions[currentQ].correct) {
          score++;
        }
        currentQ++;
        if (currentQ < questions.length) {
          showQuestion();
        } else {
          const pct = Math.round((score / questions.length) * 100);
          body.innerHTML = `
            <div class="bg-gradient-to-br from-[#80182b]/50 to-[#070d1f] p-7 rounded-3xl border border-[#f5d061]/45 text-center space-y-4 animate-pop">
              <div class="text-5xl">${pct >= 70 ? '🏆❤️' : '🥰✨'}</div>
              <h3 class="font-romantic text-4xl text-[#f5d061]">¡Quiz Completado!</h3>
              <p class="text-lg font-bold text-white">
                Acertaste ${score} de ${questions.length} (${pct}%)
              </p>
              <p class="text-sm text-rose-100/85 max-w-md mx-auto">
                ${pct === 100
                  ? `¡Increíble! Se nota que se conocen con el alma, ${appState.girlName} & ${appState.boyName}.`
                  : 'Cada día seguimos descubriendo cosas maravillosas el uno del otro ❤️'}
              </p>
              <button onclick="openDayViewer(${day})" class="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer">
                Volver a jugar
              </button>
            </div>
          `;
        }
      };

      showQuestion();
    }

    /* --- Lógica Interactiva de Puzzle 3x3 (9 Piezas) --- */
    function renderInteractivePuzzle(imageSrc, winMessage) {
      const body = document.getElementById('viewer-content-body');
      // Estado inicial mezclado de índices [0..8]
      let order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      do {
        order.sort(() => Math.random() - 0.5);
      } while (order.every((v, i) => v === i));

      let selectedSlot = null;

      function drawBoard() {
        const isSolved = order.every((v, i) => v === i);
        body.innerHTML = `
          <div class="space-y-4 text-center">
            <p class="text-xs sm:text-sm text-rose-100/85">
              ${isSolved
                ? '🎉 ¡Rompecabezas completado!'
                : 'Toca dos piezas para intercambiarlas y reconstruir nuestra foto (3x3)'}
            </p>

            <div class="w-full max-w-[340px] aspect-square mx-auto grid grid-cols-3 gap-1 p-1.5 rounded-2xl bg-[#070d1f] border-2 border-[#f5d061]/45 shadow-2xl">
              ${order.map((pieceIdx, slotIdx) => {
                const row = Math.floor(pieceIdx / 3);
                const col = pieceIdx % 3;
                const posX = col * 50;
                const posY = row * 50;
                return `
                  <div
                    onclick="window._clickPuzzleTile(${slotIdx})"
                    class="puzzle-tile rounded-lg ${selectedSlot === slotIdx ? 'puzzle-tile-selected' : ''}"
                    style="
                      background-image: url('${imageSrc}');
                      background-size: 300% 300%;
                      background-position: ${posX}% ${posY}%;
                    "
                  ></div>
                `;
              }).join('')}
            </div>

            ${isSolved ? `
              <div class="p-4 rounded-2xl bg-gradient-to-r from-[#80182b]/60 to-[#111c3a] border border-[#f5d061] animate-pop">
                <p class="font-handwriting text-2xl sm:text-3xl text-[#f5d061]">
                  ${escapeHtml(winMessage || '¡Armaste nuestro recuerdo! Te amo ❤️')}
                </p>
              </div>
            ` : ''}
          </div>
        `;
      }

      window._clickPuzzleTile = (slotIdx) => {
        if (selectedSlot === null) {
          selectedSlot = slotIdx;
          drawBoard();
        } else if (selectedSlot === slotIdx) {
          selectedSlot = null;
          drawBoard();
        } else {
          const temp = order[selectedSlot];
          order[selectedSlot] = order[slotIdx];
          order[slotIdx] = temp;
          selectedSlot = null;
          drawBoard();
        }
      };

      drawBoard();
    }

    /* --- Lógica de Mapa Leaflet (OpenStreetMap) --- */
    function initDayLeafletMap(lat, lon, title, note) {
      const container = document.getElementById('day-leaflet-map');
      if (!container || typeof L === 'undefined') return;

      activeLeafletMap = L.map('day-leaflet-map').setView([lat, lon], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(activeLeafletMap);

      const marker = L.marker([lat, lon]).addTo(activeLeafletMap);
      marker.bindPopup(`<strong>${escapeHtml(title || 'Nuestro lugar')}</strong>${note ? `<br/>${escapeHtml(note)}` : ''}`).openPopup();
    }

    /* --- Lógica de Cuenta Atrás en Tiempo Real --- */
    function startLiveCountdown(year, month, day) {
      const targetDate = new Date(year, month, day, 0, 0, 0);
      const boxesEl = document.getElementById('realtime-countdown-boxes');
      const targetTextEl = document.getElementById('realtime-countdown-target-text');

      if (targetTextEl) {
        targetTextEl.textContent = `Fecha marcada: ${targetDate.toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        })}`;
      }

      function tick() {
        if (!boxesEl) return;
        const now = new Date();
        let diffMs = targetDate.getTime() - now.getTime();

        if (diffMs <= 0) {
          boxesEl.innerHTML = `
            <div class="col-span-4 py-4 px-3 rounded-2xl bg-[#f5d061]/20 border border-[#f5d061] text-[#f5d061] font-bold text-lg">
              🎉 ¡El gran día ha llegado! ❤️
            </div>
          `;
          return;
        }

        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
        const mins = Math.floor((diffMs / 1000 / 60) % 60);
        const secs = Math.floor((diffMs / 1000) % 60);

        const units = [
          { label: 'Días', val: days },
          { label: 'Horas', val: String(hours).padStart(2, '0') },
          { label: 'Min', val: String(mins).padStart(2, '0') },
          { label: 'Seg', val: String(secs).padStart(2, '0') }
        ];

        boxesEl.innerHTML = units.map(u => `
          <div class="bg-[#070d1f] border border-[#f5d061]/35 rounded-2xl p-3">
            <span class="block font-serif-luxury text-2xl sm:text-3xl font-bold text-[#f5d061]">${u.val}</span>
            <span class="text-[11px] uppercase tracking-wider text-rose-200/75">${u.label}</span>
          </div>
        `).join('');
      }

      tick();
      activeCountdownInterval = setInterval(tick, 1000);
    }

    /* =====================================================================
       10. COMPARTIR CON MI PAREJA (GENERACIÓN DE ENLACE Y COPIADO)
       ===================================================================== */
    function openShareModal() {
      document.getElementById('share-names-label').textContent = `${appState.girlName} & ${appState.boyName}`;

      // Filtrar días ligeros (sin base64 pesados de imágenes/videos locales) para que la URL sea compartible
      const lightDays = {};
      Object.entries(appState.days).forEach(([k, v]) => {
        const clone = { ...v };
        delete clone.imageData;
        delete clone.images;
        delete clone.videoData;
        delete clone.audioData;
        delete clone.puzzleImage;
        delete clone.beforeImg;
        delete clone.afterImg;
        lightDays[k] = clone;
      });

      const sharePayload = {
        girlName: appState.girlName,
        boyName: appState.boyName,
        totalDays: appState.totalDays,
        days: lightDays
      };

      const baseUrl = window.location.href.split('#')[0].split('?')[0];
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(sharePayload))));
      const finalUrl = `${baseUrl}?mode=couple#share=${encoded}`;

      document.getElementById('share-url-input').value = finalUrl;
      document.getElementById('share-modal').classList.remove('hidden');
      lucide.createIcons();
    }

    function closeShareModal() {
      document.getElementById('share-modal').classList.add('hidden');
    }

    function copyShareUrl() {
      const input = document.getElementById('share-url-input');
      input.select();
      input.setSelectionRange(0, 99999);
      try {
        document.execCommand('copy');
        showToast('¡Enlace copiado! Listo para enviárselo a tu pareja 💌', 'success');
      } catch (e) {
        showToast('Selecciona el enlace y cópialo manualmente', 'info');
      }
    }

    /* =====================================================================
       11. CARGAR EJEMPLOS MÁGICOS (PARA PROBAR RÁPIDO)
       ===================================================================== */
    function loadSampleContent() {
      const g = appState.girlName || 'Ella';
      const b = appState.boyName || 'Él';

      appState.days[1] = {
        type: 'letter',
        title: `Bienvenida a nuestro Adviento, ${g} & ${b}`,
        body: `Mi amor,\n\nHe preparado este calendario con muchísima ilusión para que cada día de diciembre tengas un pedacito de mi corazón.\n\nGracias por cada risa, cada abrazo y por hacer que mi vida brille más bonito que las luces de Navidad.\n\nTe amo hoy y siempre.`
      };

      appState.days[2] = {
        type: 'spotify',
        url: 'https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v',
        note: 'Dale play a nuestra canción favorita mientras piensas en mí 🎶❤️'
      };

      appState.days[3] = {
        type: 'voucher',
        title: 'Vale por una Noche de Películas, Manta y Chocolate Caliente',
        desc: `Canjeable por ${g} o ${b} en cualquier noche de diciembre. Incluye masajes y postres favoritos.`,
        redeemed: false
      };

      appState.days[4] = {
        type: 'open_when',
        condition: 'necesites recordar cuánto te amo',
        secret: `Respira hondo y sonríe: eres la persona más especial de mi universo. Nunca olvides que estoy contigo en cada paso, ${g} & ${b} por siempre. ❤️✨`
      };

      appState.days[5] = {
        type: 'reasons',
        title: '5 Razones por las que te elijo cada día',
        reasons: [
          'Por la paz que siento cuando tomo tu mano.',
          'Por tu forma única de hacerme reír incluso en días difíciles.',
          'Porque contigo cualquier lugar se convierte en mi hogar.',
          'Por cómo me miras con tanto cariño y complicidad.',
          'Porque eres mi mejor regalo de esta y todas las Navidades.'
        ]
      };

      appState.days[6] = {
        type: 'youtube',
        url: 'https://www.youtube.com/watch?v=aAkMkVFwAoo',
        note: '¡Espíritu navideño y mucho amor para este día!'
      };

      appState.days[7] = {
        type: 'countdown',
        label: 'Navidad juntos bajo las estrellas',
        targetDay: 25,
        targetMonth: 11,
        targetYear: new Date().getFullYear()
      };

      appState.days[8] = {
        type: 'quiz',
        questions: [
          {
            q: '¿Qué es lo que más me gusta de pasar tiempo contigo?',
            options: ['Platicar por horas de todo', 'Ver películas abrazados', '¡Todo lo anterior!'],
            correct: 2
          },
          {
            q: '¿Cuál es nuestro mejor plan navideño?',
            options: ['Estar juntos sin importar el lugar', 'Dormir todo el día', 'Ir de compras solos'],
            correct: 0
          }
        ]
      };

      saveState();
      renderCalendarGrid();
      showToast('¡8 sorpresas de ejemplo cargadas! Prueba ahora en "Vista previa" ✨', 'success');
    }

    /* =====================================================================
       12. UTILIDADES UI Y CANVAS DE NIEVE / DESTELLOS DORADOS
       ===================================================================== */
    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      const colors = {
        success: 'bg-[#12263a] border-[#f5d061] text-white',
        error: 'bg-red-950 border-red-400 text-red-100',
        info: 'bg-[#162447] border-[#ffccd5]/50 text-rose-50'
      };
      toast.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-medium animate-pop ${colors[type] || colors.info}`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.35s ease';
        setTimeout(() => toast.remove(), 350);
      }, 3400);
    }

    function initSnowCanvas() {
      const canvas = document.getElementById('snow-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let width = (canvas.width = window.innerWidth);
      let height = (canvas.height = window.innerHeight);

      window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      });

      const particles = Array.from({ length: 65 }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.4 + 0.8,
        speedY: Math.random() * 0.65 + 0.25,
        speedX: (Math.random() - 0.5) * 0.35,
        isGold: i % 4 === 0,
        alpha: Math.random() * 0.55 + 0.25
      }));

      function animateSnow() {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          p.y += p.speedY;
          p.x += p.speedX;
          if (p.y > height) {
            p.y = -5;
            p.x = Math.random() * width;
          }
          if (p.x > width) p.x = 0;
          if (p.x < 0) p.x = width;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.isGold
            ? `rgba(245, 208, 97, ${p.alpha})`
            : `rgba(255, 240, 245, ${p.alpha * 0.75})`;
          ctx.fill();
        }
        requestAnimationFrame(animateSnow);
      }

      animateSnow();
    }

    // Arrancar aplicación al cargar el DOM
    window.addEventListener('DOMContentLoaded', initApp);
