/* ============================================================
   暗区摸金王 · 抽卡模拟器
   所有卡牌、分类、标题和规则都来自 js/config.js。
   ============================================================ */

(() => {
  'use strict';

  const config = window.GACHA_CONFIG;

  if (!config) {
    console.error('[GACHA] 没有找到 window.GACHA_CONFIG，请检查 js/config.js。');
    return;
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const numberFormat = new Intl.NumberFormat('zh-CN');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowLayout = window.matchMedia('(max-width: 980px)');
  const LOCK_MARKUP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v2"/></svg>';
  const SAFE_SEARCH_IMAGE = 'assets/ui/safe-search.png';
  const SAFE_SEARCH_IMAGE_WIDTH = 362;
  const SAFE_SEARCH_IMAGE_HEIGHT = 202;
  const SAFE_OPENING_MS = 2000;

  /* ---------- 整理配置 ---------- */

  const site = Object.assign(
    {
      brand: 'ZF电竞',
      brandSub: 'GACHA SIMULATOR',
      title: '暗区摸金王',
      eyebrow: 'ZF电竞 · GACHA',
      tagline: '在万千星芒之间，与命中注定的一张相遇。',
      footerNote: '数据仅保存在当前浏览器'
    },
    config.site || {}
  );

  const currency = Object.assign(
    { name: '星钻', symbol: '✦', initial: 6400 },
    config.currency || {}
  );
  currency.initial = Math.max(0, Math.floor(Number(currency.initial) || 0));

  const security = Object.assign({ actionPassword: '', roomPassword: '' }, config.security || {});
  const actionPassword = String(security.actionPassword || '');
  const roomPassword = String(security.roomPassword || actionPassword);

  const drawConfig = config.draw || {};
  const multiConfig = Object.assign(
    { count: 10, cost: 1600, label: '十连开锁' },
    drawConfig.multi || {}
  );
  const singleCost = Math.max(0, Number(drawConfig.singleCost) || 0);
  const multiCost = Math.max(0, Number(multiConfig.cost) || 0);
  const multiCount = Math.max(1, Math.floor(Number(multiConfig.count) || 10));
  const multiLabel = String(multiConfig.label || '十连开锁');
  const keyBonus = Math.max(0, Math.floor(Number(drawConfig.keyBonus ?? multiCost) || 0));

  const drawRules = Object.assign(
    { tenPullKeyNoRepeat: true, jimiMaxOneIn: 2000 },
    drawConfig.rules || {}
  );
  const keyNoRepeatEnabled = Boolean(drawRules.tenPullKeyNoRepeat);
  const jimiLimitWindow = Math.max(0, Math.floor(Number(drawRules.jimiMaxOneIn) || 0));

  const rawCategories = Array.isArray(config.categories) ? config.categories : [];
  const categoryMap = new Map();
  const categories = [];
  rawCategories.forEach((raw) => {
    if (!raw || !raw.id || !raw.name) return;
    const id = String(raw.id);
    if (categoryMap.has(id)) return;
    const category = {
      id,
      name: String(raw.name),
      color: String(raw.color || '#e2c290'),
      valuePrefix: raw.valuePrefix ? String(raw.valuePrefix) : '',
      weight: Math.max(0, Number(raw.weight) || 0)
    };
    categoryMap.set(id, category);
    categories.push(category);
  });

  const rawCards = Array.isArray(config.cards) ? config.cards : [];
  const seenCardIds = new Set();
  const cards = [];
  rawCards.forEach((raw) => {
    if (!raw || !raw.id || !raw.name) return;
    const categoryId = String(raw.category || '');
    if (!categoryMap.has(categoryId) || seenCardIds.has(String(raw.id))) return;
    seenCardIds.add(String(raw.id));

    let value = null;
    if (raw.value !== null && raw.value !== undefined && raw.value !== '') {
      const numericValue = Number(raw.value);
      if (Number.isFinite(numericValue)) value = numericValue;
    }

    cards.push({
      id: String(raw.id),
      name: String(raw.name),
      value,
      note: raw.note ? String(raw.note) : '',
      category: categoryId,
      image: raw.image ? String(raw.image) : ''
    });
  });

  const cardsByCategory = new Map(categories.map((category) => [category.id, []]));
  const cardById = new Map();
  cards.forEach((card) => {
    cardsByCategory.get(card.category).push(card);
    cardById.set(card.id, card);
  });

  const activeCategories = categories.filter((category) => cardsByCategory.get(category.id).length > 0);
  const canRun = categories.length > 0 && cards.length > 0;

  const BASE_STORAGE_KEY = String(config.storageKey || 'anqu-gacha-v1');
  const editionConfig = config.editions || {};
  const rawEditions = Array.isArray(editionConfig.list) ? editionConfig.list : [];
  const editions = [];
  const editionMap = new Map();
  rawEditions.forEach((raw) => {
    if (!raw || !raw.id || !raw.name) return;
    const id = String(raw.id);
    if (editionMap.has(id)) return;

    const rawInitial = Number(raw.initial);
    const weightOverrides = {};
    if (raw.weightOverrides && typeof raw.weightOverrides === 'object') {
      Object.entries(raw.weightOverrides).forEach(([categoryId, weight]) => {
        const numericWeight = Number(weight);
        if (categoryMap.has(String(categoryId)) && Number.isFinite(numericWeight) && numericWeight >= 0) {
          weightOverrides[String(categoryId)] = numericWeight;
        }
      });
    }

    const flipRoom = {};
    if (raw.flipRoom && typeof raw.flipRoom === 'object' && !Array.isArray(raw.flipRoom)) {
      Object.entries(raw.flipRoom).forEach(([categoryId, count]) => {
        const numericCount = Math.floor(Number(count));
        if (categoryMap.has(String(categoryId)) && Number.isFinite(numericCount) && numericCount > 0) {
          flipRoom[String(categoryId)] = numericCount;
        }
      });
    }

    const edition = {
      id,
      name: String(raw.name),
      initial: Number.isFinite(rawInitial) && rawInitial >= 0 ? Math.floor(rawInitial) : currency.initial,
      storageKey: String(raw.storageKey || `${BASE_STORAGE_KEY}:${id}`),
      weightOverrides,
      flipRoom
    };
    editionMap.set(id, edition);
    editions.push(edition);
  });

  if (!editions.length) {
    editions.push({
      id: 'advanced',
      name: '高级版',
      initial: currency.initial,
      storageKey: BASE_STORAGE_KEY,
      weightOverrides: {},
      flipRoom: { lixiangguo: 2, dajin: 1 }
    });
    editionMap.set('advanced', editions[0]);
  }

  const defaultEditionId = editionMap.has(String(editionConfig.defaultId))
    ? String(editionConfig.defaultId)
    : editions[0].id;
  const editionActiveStorageKey = String(
    editionConfig.activeStorageKey || `${BASE_STORAGE_KEY}-active-edition`
  );
  const editionSwitchPassword = String(editionConfig.switchPassword || '');

  function readActiveEditionId() {
    try {
      const saved = localStorage.getItem(editionActiveStorageKey);
      if (saved && editionMap.has(saved)) return saved;
    } catch (error) {
      // localStorage 不可用时回退到默认版本。
    }
    return defaultEditionId;
  }

  let activeEdition = editionMap.get(readActiveEditionId()) || editions[0];

  function buildEditionWeights(edition) {
    const weights = new Map();
    categories.forEach((category) => {
      const override = edition.weightOverrides ? edition.weightOverrides[category.id] : undefined;
      weights.set(category.id, Number.isFinite(override) ? override : category.weight);
    });
    return weights;
  }

  let activeWeights = buildEditionWeights(activeEdition);

  const HISTORY_LIMIT = Math.max(300, jimiLimitWindow + 100);
  const HISTORY_VIEW_LIMIT = 120;
  const ROOM_HISTORY_LIMIT = 600;
  const ROOM_HISTORY_VIEW_LIMIT = 120;

  let state = null;
  let viewMode = 'gacha';
  let busy = false;
  let busyTimer = 0;
  let toastTimer = 0;
  let liveTimer = 0;
  let bonusAutoTimer = 0;
  let bonusHideTimer = 0;
  let safeOpening = null;
  let pendingKeyBonus = null;
  let pendingCurrencyValue = null;
  let currencyPromptOpen = false;
  let collectionFilter = 'all';

  /* ---------- 小工具 ---------- */

  function createElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setText(selector, text) {
    const node = $(selector);
    if (node) node.textContent = text;
  }

  function formatNumber(value) {
    return numberFormat.format(Math.max(0, Math.round(Number(value) || 0)));
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function batchNoun(count) {
    if (count === 1) return '单开';
    if (count === 10) return '十连';
    return `${count}连`;
  }

  function getOwnedUniqueCount() {
    return cards.reduce((total, card) => total + (state.owned[card.id] ? 1 : 0), 0);
  }

  function floatAt(value, digits = 2) {
    return value.toFixed(digits);
  }

  function getCategory(card) {
    return categoryMap.get(card.category) || categories[0] || {
      id: 'unknown',
      name: '未分类',
      color: '#eaddce',
      valuePrefix: ''
    };
  }

  function getPriceText(card) {
    if (card.value !== null) {
      const category = getCategory(card);
      return `${category.valuePrefix}${formatNumber(card.value)}`;
    }
    return card.note || '';
  }

  function getCardValue(card) {
    return card.value === null ? 0 : card.value;
  }

  function getHistoryValueText(card) {
    if (card.value === null) return `${formatNumber(keyBonus)} 星钻`;
    const category = getCategory(card);
    return `${category.valuePrefix}${formatNumber(card.value)}`;
  }

  /* ---------- 静态文字与界面 ---------- */

  function hydrateStaticUI() {
    document.title = `${site.title} · 抽卡模拟器`;

    const brandLink = $('.brand');
    if (brandLink) {
      brandLink.setAttribute('aria-label', `${site.brand} 抽卡模拟器`);
    }
    const brandName = $('#brand-name');
    if (brandName) {
      const logo = brandName.querySelector('img');
      if (logo) logo.alt = site.brand;
      else brandName.textContent = site.brand;
    }

    setText('#brand-sub', site.brandSub);
    setText('#site-eyebrow', site.eyebrow);
    setText('#site-tagline', site.tagline);
    setText('#footer-title', `${site.title} · 抽卡模拟器`);
    setText('#footer-note', site.footerNote);
    setText('#currency-label', `${currency.name}余额`);

    const title = $('#site-title');
    if (title) {
      title.textContent = site.title;
      const titleLength = Array.from(String(site.title).replace(/\s+/g, '')).length;
      title.classList.toggle('is-long', titleLength >= 6);
      title.classList.toggle('is-xlong', titleLength >= 9);
    }

    setText('#multi-label', multiLabel);
    setText('#single-cost', formatNumber(singleCost));
    setText('#multi-cost', formatNumber(multiCost));
    $$('.cost-mark').forEach((mark) => {
      mark.textContent = currency.symbol;
    });

    const currencyInput = $('#currency-input');
    if (currencyInput) {
      currencyInput.setAttribute('aria-label', `${currency.name}余额，可直接输入修改，按回车确认`);
      currencyInput.title = `点击输入新的${currency.name}余额，按回车确认`;
    }

    setText('#collection-progress-label', '图鉴收集进度');
    setText('#progress-total', String(cards.length));
    setText('#progress-now', '0');
    const progress = $('#collection-progress');
    if (progress) {
      progress.setAttribute('aria-valuemin', '0');
      progress.setAttribute('aria-valuemax', String(cards.length));
      progress.setAttribute('aria-valuenow', '0');
    }

    const heroCategories = $('#hero-categories');
    if (heroCategories) {
      heroCategories.replaceChildren();
      const labels = [];
      activeCategories.forEach((category) => {
        const count = cardsByCategory.get(category.id).length;
        const item = createElement('span', 'rate');
        item.style.setProperty('--rate-color', category.color);
        item.append(
          createElement('b', '', category.name),
          document.createTextNode(` ${count}`)
        );
        heroCategories.append(item);
        labels.push(`${category.name} ${count} 张`);
      });
      heroCategories.hidden = heroCategories.children.length === 0;
      heroCategories.setAttribute('aria-label', `卡池分类：${labels.join('，')}`);
    }

    updateEditionUI();
  }

  function getNextEdition() {
    if (editions.length < 2) return editions[0] || null;
    const index = editions.findIndex((edition) => edition.id === activeEdition.id);
    return editions[(index + 1) % editions.length];
  }

  function updateEditionUI() {
    const button = $('#edition-switch');
    if (!button) return;
    if (editions.length < 2) {
      button.hidden = true;
      return;
    }

    const name = $('#edition-name');
    if (name) name.textContent = activeEdition.name;
    button.hidden = false;
    button.classList.toggle('is-super', activeEdition.id === 'super');

    const nextEdition = getNextEdition();
    if (nextEdition && nextEdition.id !== activeEdition.id) {
      const label = `当前${activeEdition.name}，点击切换到${nextEdition.name}`;
      button.title = label;
      button.setAttribute('aria-label', label);
    } else {
      button.title = activeEdition.name;
      button.setAttribute('aria-label', activeEdition.name);
    }
  }

  function initSky() {
    const sky = $('#sky');
    if (!sky) return;
    const count = window.innerWidth < 700 ? 44 : 70;
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < count; index += 1) {
      const star = document.createElement('span');
      star.className = Math.random() < 0.16 ? 'star star--gold' : 'star';
      star.style.left = `${floatAt(Math.random() * 100)}%`;
      star.style.top = `${floatAt(Math.random() * 100)}%`;
      star.style.setProperty('--size', `${floatAt(0.5 + Math.random() * 1.8)}px`);
      star.style.setProperty('--opacity', floatAt(0.2 + Math.random() * 0.58));
      star.style.setProperty('--duration', `${floatAt(4 + Math.random() * 6)}s`);
      star.style.setProperty('--delay', `${floatAt(-Math.random() * 12)}s`);
      fragment.append(star);
    }

    sky.append(fragment);
  }

  /* ---------- 存档 ---------- */

  function freshState(edition = activeEdition) {
    return {
      currency: edition.initial,
      totalPulls: 0,
      totalValue: 0,
      owned: {},
      history: [],
      lastTenHadKey: false,
      jimiCooldown: 0,
      room: null
    };
  }

  function cleanHistoryEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const card = cardById.get(String(entry.id));
    const time = Number(entry.time);
    if (!card || !Number.isFinite(time)) return null;
    return {
      time,
      id: card.id,
      fresh: Boolean(entry.fresh),
      batch: Math.max(1, Math.floor(Number(entry.batch) || 1))
    };
  }

  function getRoomDeckSize(edition = activeEdition) {
    if (!edition || !edition.flipRoom) return 0;
    return Object.values(edition.flipRoom).reduce((total, count) => total + count, 0);
  }

  function cleanFlipEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const card = cardById.get(String(entry.id));
    const time = Number(entry.time);
    if (!card || !Number.isFinite(time)) return null;
    return {
      time,
      id: card.id,
      position: Math.max(1, Math.floor(Number(entry.position) || 1)),
      round: Math.max(1, Math.floor(Number(entry.round) || 1))
    };
  }

  function loadState(edition = activeEdition) {
    const fresh = freshState(edition);
    let raw;

    try {
      raw = localStorage.getItem(edition.storageKey);
    } catch (error) {
      return fresh;
    }

    if (!raw) return fresh;

    try {
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return fresh;

      const currencyValue = Number(saved.currency);
      if (Number.isFinite(currencyValue)) {
        fresh.currency = Math.max(0, Math.floor(currencyValue));
      }

      const pullsValue = Number(saved.totalPulls);
      if (Number.isFinite(pullsValue)) {
        fresh.totalPulls = Math.max(0, Math.floor(pullsValue));
      }

      fresh.lastTenHadKey = saved.lastTenHadKey === true;

      const cooldownValue = Number(saved.jimiCooldown);
      if (Number.isFinite(cooldownValue) && jimiLimitWindow > 1) {
        fresh.jimiCooldown = Math.min(
          Math.max(0, Math.floor(cooldownValue)),
          jimiLimitWindow - 1
        );
      }

      if (saved.owned && typeof saved.owned === 'object') {
        Object.entries(saved.owned).forEach(([id, count]) => {
          const ownedCount = Math.floor(Number(count));
          if (cardById.has(id) && ownedCount > 0) {
            fresh.owned[id] = ownedCount;
          }
        });
      }

      if (Array.isArray(saved.history)) {
        fresh.history = saved.history
          .map(cleanHistoryEntry)
          .filter(Boolean)
          .slice(-HISTORY_LIMIT);
      }

      const expectedRoomSize = getRoomDeckSize(edition);
      if (saved.room && typeof saved.room === 'object' && expectedRoomSize > 0) {
        const rawDeck = Array.isArray(saved.room.deck)
          ? saved.room.deck.map((id) => cardById.get(String(id))).filter(Boolean)
          : [];
        if (rawDeck.length === expectedRoomSize) {
          const roomCounts = {};
          rawDeck.forEach((card) => {
            roomCounts[card.category] = (roomCounts[card.category] || 0) + 1;
          });
          const expectedCategories = Object.keys(edition.flipRoom);
          const actualCategories = Object.keys(roomCounts);
          const compositionValid = expectedCategories.length === actualCategories.length
            && expectedCategories.every((categoryId) => roomCounts[categoryId] === edition.flipRoom[categoryId]);
          if (compositionValid) {
            const rawFaceUp = Array.isArray(saved.room.faceUp) ? saved.room.faceUp : [];
            const rawRound = Math.floor(Number(saved.room.round));
            fresh.room = {
              deck: rawDeck.map((card) => card.id),
              faceUp: rawDeck.map((card, index) => Boolean(rawFaceUp[index])),
              round: Number.isFinite(rawRound) && rawRound >= 1 ? rawRound : 1,
              history: Array.isArray(saved.room.history)
                ? saved.room.history.map(cleanFlipEntry).filter(Boolean).slice(-ROOM_HISTORY_LIMIT)
                : []
            };
          }
        }
      }

      const savedTotalValue = Number(saved.totalValue);
      if (Number.isFinite(savedTotalValue)) {
        fresh.totalValue = Math.max(0, Math.round(savedTotalValue));
      } else {
        fresh.totalValue = fresh.history.reduce((sum, entry) => {
          const card = cardById.get(entry.id);
          return sum + (card ? getCardValue(card) : 0);
        }, 0);
      }

      // 规则窗口可能被调整过（例如 20 -> 2000）。优先用历史记录重新计算
      // 距离最近一次机密的间隔，避免沿用旧窗口留下的冷却值。
      if (jimiLimitWindow > 1) {
        let lastJimiIndex = -1;
        for (let index = fresh.history.length - 1; index >= 0; index -= 1) {
          const card = cardById.get(fresh.history[index].id);
          if (card && card.category === 'jimi') {
            lastJimiIndex = index;
            break;
          }
        }
        if (lastJimiIndex >= 0) {
          const drawsAfter = fresh.history.length - 1 - lastJimiIndex;
          fresh.jimiCooldown = Math.max(0, jimiLimitWindow - 1 - drawsAfter);
        } else if (!Number.isFinite(cooldownValue)) {
          fresh.jimiCooldown = 0;
        }
      }

      return fresh;
    } catch (error) {
      return fresh;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(activeEdition.storageKey, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---------- 主客房翻牌 ---------- */

  function createRoomDeck(edition = activeEdition) {
    const deck = [];
    Object.entries(edition.flipRoom || {}).forEach(([categoryId, count]) => {
      const pool = cardsByCategory.get(categoryId) || [];
      if (!pool.length) return;
      for (let index = 0; index < count; index += 1) {
        const card = pool[Math.floor(Math.random() * pool.length)];
        deck.push(card.id);
      }
    });

    for (let index = deck.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
    }
    return deck;
  }

  function ensureRoomState() {
    if (!state) return null;
    const expectedSize = getRoomDeckSize(activeEdition);
    if (expectedSize <= 0) return null;

    if (state.room && Array.isArray(state.room.deck) && state.room.deck.length === expectedSize) {
      const room = state.room;
      room.faceUp = room.deck.map((id, index) => Boolean(room.faceUp && room.faceUp[index]));
      if (!Array.isArray(room.history)) room.history = [];
      const roundValue = Math.floor(Number(room.round));
      room.round = Number.isFinite(roundValue) && roundValue >= 1 ? roundValue : 1;
      return room;
    }

    const previousHistory = state.room && Array.isArray(state.room.history)
      ? state.room.history.slice(-ROOM_HISTORY_LIMIT)
      : [];
    const deck = createRoomDeck(activeEdition);
    state.room = {
      deck,
      faceUp: deck.map(() => false),
      round: 1,
      history: previousHistory
    };
    saveState();
    return state.room;
  }

  function redealRoomState() {
    if (!state) return null;
    const current = ensureRoomState();
    if (!current) return null;
    const round = Math.max(1, Math.floor(Number(current.round) || 1)) + 1;
    const deck = createRoomDeck(activeEdition);
    state.room = {
      deck,
      faceUp: deck.map(() => false),
      round,
      history: current.history.slice(-ROOM_HISTORY_LIMIT)
    };
    saveState();
    return state.room;
  }

  /* ---------- 抽卡逻辑 ---------- */

  function pickWeightedCategory(options = {}) {
    const excludeKey = Boolean(options.excludeKey);
    const excludeJimi = Boolean(options.excludeJimi);
    const pool = categories.filter(
      (category) =>
        (activeWeights.get(category.id) || 0) > 0 &&
        cardsByCategory.get(category.id).length > 0 &&
        (!excludeKey || category.id !== 'yaoshi') &&
        (!excludeJimi || category.id !== 'jimi')
    );

    if (!pool.length) return null;

    const total = pool.reduce((sum, category) => sum + (activeWeights.get(category.id) || 0), 0);
    let roll = Math.random() * total;
    for (const category of pool) {
      roll -= activeWeights.get(category.id) || 0;
      if (roll < 0) return category;
    }
    return pool[pool.length - 1];
  }

  function drawBatch(count, cost, isMulti = false) {
    if (busy || !state || viewMode === 'room') return;

    if (state.currency < cost) {
      showToast(`${currency.name}不足，请点击星钻余额修改`);
      announce(`${currency.name}不足`);
      return;
    }

    hideKeyBonus();
    state.currency -= cost;
    state.totalPulls += count;

    const drawn = [];
    const forceNoKey = isMulti && keyNoRepeatEnabled && state.lastTenHadKey;

    for (let index = 0; index < count; index += 1) {
      const excludeJimi = jimiLimitWindow > 1 && state.jimiCooldown > 0;
      let category = pickWeightedCategory({
        excludeKey: forceNoKey,
        excludeJimi
      });

      if (!category) category = pickWeightedCategory({}) || activeCategories[0];

      const pool = cardsByCategory.get(category.id);
      const card = pool[Math.floor(Math.random() * pool.length)];
      const wasOwned = (state.owned[card.id] || 0) > 0;
      state.owned[card.id] = (state.owned[card.id] || 0) + 1;
      state.totalValue += getCardValue(card);
      const isNew = !wasOwned;

      drawn.push({ card, isNew });
      state.history.push({
        time: Date.now(),
        id: card.id,
        fresh: isNew,
        batch: count
      });

      if (jimiLimitWindow > 1) {
        if (category.id === 'jimi') {
          state.jimiCooldown = jimiLimitWindow - 1;
        } else if (state.jimiCooldown > 0) {
          state.jimiCooldown -= 1;
        }
      }
    }

    const keyCount = drawn.filter((item) => item.card.category === 'yaoshi').length;
    if (keyCount > 0) {
      state.currency += keyCount * keyBonus;
    }
    pendingKeyBonus = keyCount > 0 && keyBonus > 0
      ? { keyCount, amount: keyCount * keyBonus }
      : null;

    if (isMulti && keyNoRepeatEnabled) {
      state.lastTenHadKey = drawn.some((item) => item.card.category === 'yaoshi');
    }

    if (state.history.length > HISTORY_LIMIT) {
      state.history.splice(0, state.history.length - HISTORY_LIMIT);
    }

    saveState();
    renderResults(drawn, count);
    startReveal();
    syncUI();

    const uniqueCategories = new Set(drawn.map((item) => item.card.category));
    const first = drawn[0];

    if (count === 1) {
      const category = getCategory(first.card);
      const priceText = getPriceText(first.card);
      announce(
        `单开完成：${category.name}，${first.card.name}${priceText ? `，${priceText}` : ''}${first.isNew ? '，新获得' : ''}`
      );
    } else {
      announce(
        `${batchNoun(count)}完成，共获得 ${count} 张卡牌，涉及 ${uniqueCategories.size} 个分类。`
      );
    }

    // 手机端：按钮在结果下方，抽完自动回到卡牌区域。
    if (narrowLayout.matches) {
      window.setTimeout(() => {
        const stage = $('#stage');
        if (stage) {
          stage.scrollIntoView({
            behavior: reduceMotion.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      }, 60);
    }
  }

  function clearSafeOpening() {
    if (!safeOpening) return;
    safeOpening.remove();
    safeOpening = null;
  }

  function showSafeOpening() {
    const stage = $('#stage');
    if (!stage) return;
    clearSafeOpening();

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;

    const columns = Math.max(10, Math.min(24, Math.round(width / 42)));
    const rows = Math.max(8, Math.min(18, Math.round(height / 42)));
    const tileWidth = width / columns;
    const tileHeight = height / rows;

    const scale = Math.min(width / SAFE_SEARCH_IMAGE_WIDTH, height / SAFE_SEARCH_IMAGE_HEIGHT);
    const imageWidth = SAFE_SEARCH_IMAGE_WIDTH * scale;
    const imageHeight = SAFE_SEARCH_IMAGE_HEIGHT * scale;
    const offsetX = 0;
    const offsetY = 0;
    const stripeFill = 'repeating-linear-gradient(135deg, #18191a 0 2px, #28292a 2px 5px, #161718 5px 8px)';

    const overlay = createElement('div', 'safe-opening');
    overlay.setAttribute('aria-hidden', 'true');

    const centerX = (columns - 1) / 2;
    const centerY = (rows - 1) / 2;
    const maxDistance = Math.hypot(centerX, centerY) || 1;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const left = column * tileWidth;
        const top = row * tileHeight;
        const tile = createElement('span', 'safe-opening__tile');
        tile.style.left = `${left}px`;
        tile.style.top = `${top}px`;
        tile.style.width = `${tileWidth + 1}px`;
        tile.style.height = `${tileHeight + 1}px`;
        tile.style.backgroundImage = `url("${SAFE_SEARCH_IMAGE}"), ${stripeFill}`;
        tile.style.backgroundSize = `${imageWidth}px ${imageHeight}px, auto`;
        tile.style.backgroundPosition = `${offsetX - left}px ${offsetY - top}px, 0 0`;
        tile.style.backgroundRepeat = 'no-repeat, repeat';

        const distance = Math.hypot(column - centerX, row - centerY) / maxDistance;
        const delay = 0.55 + distance * 0.66 + Math.random() * 0.08;
        tile.style.setProperty('--tile-delay', `${delay.toFixed(2)}s`);
        overlay.append(tile);
      }
    }

    stage.append(overlay);
    safeOpening = overlay;
  }

  function startReveal() {
    if (busyTimer) window.clearTimeout(busyTimer);
    busy = true;
    syncButtons();
    showSafeOpening();

    busyTimer = window.setTimeout(() => {
      busyTimer = 0;
      busy = false;
      clearSafeOpening();
      if (pendingKeyBonus) {
        const pending = pendingKeyBonus;
        pendingKeyBonus = null;
        showKeyBonus(pending.keyCount, pending.amount);
      }
      syncButtons();
    }, SAFE_OPENING_MS);
  }

  function cancelBusy() {
    if (busyTimer) {
      window.clearTimeout(busyTimer);
      busyTimer = 0;
    }
    busy = false;
    pendingKeyBonus = null;
    clearSafeOpening();
  }

  /* ---------- 界面渲染 ---------- */

  function syncCurrencyInput(force = false) {
    if (!state) return;
    const input = $('#currency-input');
    if (!input) return;
    if (force || document.activeElement !== input) {
      input.value = formatNumber(state.currency);
    }
  }

  function syncUI() {
    if (!state) return;

    const ownedCount = getOwnedUniqueCount();
    const totalCount = cards.length;

    syncCurrencyInput();
    setText('#progress-now', String(ownedCount));
    setText('#progress-total', String(totalCount));
    setText('#collection-count', `${ownedCount} / ${totalCount}`);

    const progress = $('#collection-progress');
    const bar = $('#collection-bar');
    if (progress) {
      progress.setAttribute('aria-valuemax', String(totalCount));
      progress.setAttribute('aria-valuenow', String(ownedCount));
    }
    if (bar) {
      bar.style.width = `${totalCount > 0 ? (ownedCount / totalCount) * 100 : 0}%`;
    }

    syncButtons();
  }

  function syncViewMode() {
    const gachaActions = $('#gacha-actions');
    const roomActions = $('#room-actions');
    if (gachaActions) gachaActions.hidden = viewMode === 'room';
    if (roomActions) roomActions.hidden = viewMode !== 'room';
  }

  function syncButtons() {
    if (!state) return;
    setDrawButtonState($('#draw-one'), state.currency >= singleCost);
    setDrawButtonState($('#draw-many'), state.currency >= multiCost);
    const openRoom = $('#open-room');
    if (openRoom) openRoom.disabled = busy;
    const editionButton = $('#edition-switch');
    if (editionButton) editionButton.disabled = busy;
    syncViewMode();
  }

  function setDrawButtonState(button, affordable) {
    if (!button) return;
    button.disabled = busy;
    button.classList.toggle('is-disabled', !affordable);
    button.setAttribute('aria-disabled', String(busy || !affordable));
    button.title = affordable ? '' : `${currency.name}不足，点击星钻余额修改`;
  }

  function setStageMeta(text, color = '') {
    const meta = $('#stage-meta');
    if (!meta) return;
    meta.textContent = text;
    meta.classList.toggle('is-colored', Boolean(color));
    if (color) meta.style.setProperty('--meta-color', color);
  }

  function createCard(card, options = {}) {
    const category = getCategory(card);
    const fresh = Boolean(options.fresh);
    const count = Math.max(0, Math.floor(Number(options.count) || 0));
    const showUnowned = Boolean(options.showUnowned);
    const priceText = getPriceText(card);

    const article = document.createElement('article');
    article.className = 'card';
    if (options.reveal) {
      article.style.setProperty('--delay', `${Math.max(0, Number(options.delay) || 0)}ms`);
    } else {
      article.classList.add('card--static');
    }
    article.style.setProperty('--category', category.color);

    const statusParts = [];
    if (fresh) statusParts.push('新获得');
    else if (showUnowned) statusParts.push('未获得');
    else if (count > 1) statusParts.push(`已有 ${count} 张`);
    article.setAttribute(
      'aria-label',
      `${card.name}，${category.name}${priceText ? `，${priceText}` : ''}${statusParts.length ? `，${statusParts.join('，')}` : ''}`
    );

    const inner = createElement('div', 'card__inner');
    const art = createElement('div', 'card__art');

    if (card.image) {
      const image = document.createElement('img');
      image.className = 'card__image';
      image.src = card.image;
      image.alt = '';
      image.loading = options.lazy ? 'lazy' : 'eager';
      image.draggable = false;
      image.addEventListener('error', () => {
        image.remove();
        art.classList.add('is-missing');
      });
      art.append(image);
    } else {
      art.classList.add('is-missing');
    }

    const body = createElement('div', 'card__body');
    const meta = createElement('div', 'card__meta');
    meta.append(createElement('span', 'card__category', category.name));
    if (priceText) {
      meta.append(createElement('span', 'card__price', priceText));
    }
    body.append(meta);
    body.append(createElement('h3', 'card__name', card.name));

    inner.append(art, body);

    if (fresh) {
      const badge = createElement('span', 'card__badge card__badge--new', 'NEW');
      badge.setAttribute('aria-hidden', 'true');
      inner.append(badge);
    } else if (count > 0) {
      const badge = createElement('span', 'card__badge card__badge--count', `×${count}`);
      badge.setAttribute('aria-hidden', 'true');
      inner.append(badge);
    } else if (showUnowned) {
      const badge = createElement('span', 'card__badge card__badge--unowned', '未获得');
      badge.setAttribute('aria-hidden', 'true');
      inner.append(badge);
    }

    article.append(inner);
    return article;
  }

  function createChibiIcon(className) {
    const wrapper = createElement('span', className);
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = '<img src="assets/brand/chibi.png" alt="">';
    return wrapper;
  }

  function createLockIcon(className) {
    const wrapper = createElement('span', className);
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = LOCK_MARKUP;
    return wrapper;
  }

  function createEmptyState(title, text) {
    const wrapper = createElement('div', 'empty-state');
    wrapper.append(createChibiIcon('empty-state__icon'));
    wrapper.append(createElement('p', 'empty-state__title', title));
    wrapper.append(createElement('p', 'empty-state__text', text));
    return wrapper;
  }

  function renderIdle() {
    const results = $('#results');
    if (!results) return;

    clearSafeOpening();
    const stage = $('#stage');
    if (stage) stage.classList.remove('has-results', 'is-room');

    results.replaceChildren();
    setText('#stage-kicker', '电子保险箱');
    setStageMeta('等待祈愿');

    const idle = createElement('div', 'idle idle--safe');
    const safeTemplate = $('#safe-template');
    if (safeTemplate) {
      idle.append(safeTemplate.content.cloneNode(true));
    }
    idle.append(createElement('p', 'idle__title', state.totalPulls > 0 ? '星轨仍在延伸' : '星海静候'));
    idle.append(
      createElement(
        'p',
        'idle__text',
        state.totalPulls > 0
          ? '下一张命中注定的卡牌，还在星海深处等你。'
          : '点击单开或十连，开启你的第一段相遇。'
      )
    );

    results.append(idle);
  }

  function renderResults(drawn, count) {
    const results = $('#results');
    if (!results) return;

    const set = createElement('div', `result-set${count === 1 ? ' result-set--single' : ''}`);
    drawn.forEach((item, index) => {
      set.append(
        createCard(item.card, {
          fresh: item.isNew,
          reveal: true,
          delay: count > 1 ? index * 55 : 0
        })
      );
    });

    results.replaceChildren(set);
    const stage = $('#stage');
    if (stage) {
      stage.classList.remove('is-room');
      stage.classList.add('has-results');
    }
    setText('#stage-kicker', '本次开锁');

    const uniqueCategories = [];
    const seen = new Set();
    drawn.forEach((item) => {
      const category = getCategory(item.card);
      if (seen.has(category.id)) return;
      seen.add(category.id);
      uniqueCategories.push(category);
    });

    let metaText;
    let metaColor = '';
    if (count === 1) {
      metaText = `单开 · ${uniqueCategories[0].name}`;
      metaColor = uniqueCategories[0].color;
    } else if (uniqueCategories.length === 1) {
      metaText = `${batchNoun(count)} · ${uniqueCategories[0].name}`;
      metaColor = uniqueCategories[0].color;
    } else {
      metaText = `${batchNoun(count)} · ${uniqueCategories.length} 个分类`;
    }
    setStageMeta(metaText, metaColor);
  }

  /* ---------- 主客房翻牌渲染 ---------- */

  function roomCardLabel(card, index, faceUp) {
    return faceUp
      ? `第 ${index + 1} 张：${card.name}，点击盖回`
      : `翻开第 ${index + 1} 张牌`;
  }

  function setRoomCardFace(button, card, index, faceUp) {
    if (!button) return;
    button.classList.toggle('is-face-up', faceUp);
    button.setAttribute('aria-label', roomCardLabel(card, index, faceUp));
    button.setAttribute('aria-pressed', String(faceUp));
    const front = button.querySelector('.room-card__face--front');
    if (front) front.setAttribute('aria-hidden', String(!faceUp));
  }

  function updateRoomFaceCount() {
    if (!state || !state.room) return;
    const count = state.room.faceUp.filter(Boolean).length;
    setText('#room-face-count', String(count));
  }

  function createRoomCard(card, index, faceUp) {
    const button = createElement('button', `room-card${faceUp ? ' is-face-up' : ''}`);
    button.type = 'button';
    button.dataset.index = String(index);
    button.style.setProperty('--delay', `${index * 35}ms`);
    button.setAttribute('aria-pressed', String(faceUp));

    const inner = createElement('div', 'room-card__inner');
    const back = createElement('div', 'room-card__face room-card__face--back');
    back.setAttribute('aria-hidden', 'true');
    back.append(
      createElement('span', 'room-card__back-eyebrow', site.brand),
      createLockIcon('room-card__back-lock'),
      createElement('span', 'room-card__back-title', '主客房'),
      createElement('span', 'room-card__back-sub', '点击翻开')
    );

    const front = createElement('div', 'room-card__face room-card__face--front');
    const frontCard = createCard(card, {});
    frontCard.classList.add('card--room-front');
    front.append(frontCard);

    inner.append(back, front);
    button.append(inner);
    setRoomCardFace(button, card, index, faceUp);
    button.addEventListener('click', () => toggleRoomCard(index));
    return button;
  }

  function renderRoom() {
    if (!state) return;
    const room = ensureRoomState();
    if (!room) return;
    const results = $('#results');
    if (!results) return;

    clearSafeOpening();
    const stage = $('#stage');
    if (stage) {
      stage.classList.remove('has-results');
      stage.classList.add('is-room');
    }
    setText('#stage-kicker', '主客房');
    setStageMeta(`${activeEdition.name} · ${room.deck.length} 张牌`);

    const wrapper = createElement('div', 'room');
    const bar = createElement('div', 'room__bar');

    const roundStat = createElement('span', 'room__round');
    roundStat.append(
      document.createTextNode('第 '),
      createElement('strong', '', String(room.round)),
      document.createTextNode(' 轮')
    );

    const progressStat = createElement('span', 'room__progress');
    progressStat.append(
      document.createTextNode('已翻开 '),
      createElement('strong', '', '0'),
      document.createTextNode(' / '),
      document.createTextNode(String(room.deck.length))
    );
    const faceCount = progressStat.querySelector('strong');
    if (faceCount) faceCount.id = 'room-face-count';

    bar.append(
      roundStat,
      progressStat,
      createElement('span', 'room__hint', '点击牌面翻开或盖回 · 免费无限翻')
    );

    const board = createElement('div', `room-board room-board--${room.deck.length}`);
    room.deck.forEach((cardId, index) => {
      const card = cardById.get(cardId);
      if (!card) return;
      board.append(createRoomCard(card, index, Boolean(room.faceUp[index])));
    });

    wrapper.append(bar, board);
    results.replaceChildren(wrapper);
    updateRoomFaceCount();
  }

  function toggleRoomCard(index) {
    if (!state || !state.room || viewMode !== 'room') return;
    const cardId = state.room.deck[index];
    const card = cardById.get(cardId);
    if (!card) return;

    const faceUp = !state.room.faceUp[index];
    state.room.faceUp[index] = faceUp;

    if (faceUp) {
      state.room.history.push({
        time: Date.now(),
        id: card.id,
        position: index + 1,
        round: state.room.round
      });
      if (state.room.history.length > ROOM_HISTORY_LIMIT) {
        state.room.history.splice(0, state.room.history.length - ROOM_HISTORY_LIMIT);
      }
    }

    saveState();
    const button = $(`.room-card[data-index="${index}"]`);
    if (button) setRoomCardFace(button, card, index, faceUp);
    updateRoomFaceCount();

    if (faceUp) {
      const category = getCategory(card);
      const priceText = getPriceText(card);
      announce(`翻开第 ${index + 1} 张：${category.name}，${card.name}${priceText ? `，${priceText}` : ''}`);
    } else {
      announce(`第 ${index + 1} 张已盖回`);
    }
  }

  function coverRoom() {
    if (!state || !state.room || viewMode !== 'room') return;
    state.room.faceUp = state.room.deck.map(() => false);
    saveState();
    state.room.deck.forEach((cardId, index) => {
      const card = cardById.get(cardId);
      const button = $(`.room-card[data-index="${index}"]`);
      if (card) setRoomCardFace(button, card, index, false);
    });
    updateRoomFaceCount();
    announce('所有牌已盖回');
  }

  function shuffleRoom() {
    if (!state || viewMode !== 'room') return;
    const room = redealRoomState();
    if (!room) return;
    renderRoom();
    announce(`主客房已打乱，第 ${room.round} 轮开始`);
  }

  function openRoomPrompt() {
    if (!state || busy) return;
    if (!roomPassword) {
      showToast('尚未设置主客房密码');
      return;
    }

    const body = prepareModal('MAIN ROOM', '打开主客房', true);
    if (!body) return;

    const wrapper = createElement('div', 'confirm');
    wrapper.append(createLockIcon('confirm__icon'));
    wrapper.append(createElement('p', 'confirm__title', '进入主客房'));
    wrapper.append(
      createElement(
        'p',
        'confirm__text',
        `当前版本「${activeEdition.name}」。输入密码后进入免费翻牌模式；翻牌记录只保存在当前版本。`
      )
    );

    const password = createPasswordField('room-password', '操作密码');
    wrapper.append(password.field);

    const actions = createElement('div', 'confirm__actions');
    const cancel = createElement('button', 'dialog-btn', '取消');
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      const modal = $('#panel-modal');
      if (modal) modal.close();
    });

    const confirm = createElement('button', 'dialog-btn dialog-btn--primary', '确认进入');
    confirm.type = 'button';
    const submit = bindPasswordSubmit(
      password.field,
      password.input,
      password.error,
      () => {
        const modal = $('#panel-modal');
        if (modal && modal.open) modal.close();
        openRoomView();
      },
      roomPassword
    );
    confirm.addEventListener('click', submit);
    actions.append(cancel, confirm);
    wrapper.append(actions);

    body.append(wrapper);
    openModal();
    password.input.focus();
  }

  function openRoomView() {
    if (!state || busy) return;
    if (!ensureRoomState()) return;
    hideKeyBonus();
    viewMode = 'room';
    renderRoom();
    syncUI();
    announce(`已打开${activeEdition.name}主客房`);
  }

  function closeRoomView() {
    if (viewMode !== 'room') return;
    viewMode = 'gacha';
    renderIdle();
    syncUI();
    announce('已返回抽卡');
  }

  /* ---------- 图鉴 / 记录 / 重置弹层 ---------- */

  function prepareModal(eyebrow, title, compact = false) {
    setText('#modal-eyebrow', eyebrow);
    setText('#modal-title', title);
    const modal = $('#panel-modal');
    if (modal) modal.classList.toggle('modal--compact', compact);
    const body = $('#modal-body');
    if (body) {
      body.replaceChildren();
      body.scrollTop = 0;
    }
    return body;
  }

  function openModal() {
    const modal = $('#panel-modal');
    if (!modal) return;
    if (!modal.open) modal.showModal();
    const body = $('#modal-body');
    if (body) body.scrollTop = 0;
  }

  function openPanel(mode) {
    if (!state) return;

    if (mode === 'collection') {
      collectionFilter = 'all';
      renderCollection();
    } else if (mode === 'history') {
      renderHistory();
    }
    openModal();
  }

  function createFilterChip(id, name, count, color) {
    const active = collectionFilter === id;
    const button = createElement('button', `filter-chip${active ? ' is-active' : ''}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(active));
    if (color) {
      const dot = createElement('span', 'filter-chip__dot');
      dot.style.background = color;
      dot.setAttribute('aria-hidden', 'true');
      button.append(dot);
    }
    button.append(
      createElement('span', 'filter-chip__label', name),
      createElement('span', 'filter-chip__count', String(count))
    );
    button.addEventListener('click', () => {
      collectionFilter = id;
      renderCollection();
    });
    return button;
  }

  function renderCollection() {
    const body = prepareModal(`COLLECTION · ${activeEdition.name}`, '藏品图鉴');
    if (!body) return;

    const ownedCount = getOwnedUniqueCount();
    const overview = createElement('div', 'collection-overview');
    const overviewText = createElement('div', 'collection-overview__text');
    overviewText.append(
      document.createTextNode('已收集 '),
      createElement('strong', '', String(ownedCount)),
      document.createTextNode(` / ${cards.length} 件藏品`)
    );
    const track = createElement('div', 'collection-overview__track');
    const bar = createElement('span', 'collection-overview__bar');
    bar.style.width = cards.length ? `${(ownedCount / cards.length) * 100}%` : '0%';
    track.append(bar);
    overview.append(overviewText, track);
    body.append(overview);

    const filter = createElement('div', 'category-filter');
    filter.setAttribute('role', 'group');
    filter.setAttribute('aria-label', '按分类筛选图鉴');
    filter.append(createFilterChip('all', '全部', cards.length, ''));
    activeCategories.forEach((category) => {
      filter.append(
        createFilterChip(category.id, category.name, cardsByCategory.get(category.id).length, category.color)
      );
    });
    body.append(filter);

    activeCategories.forEach((category) => {
      if (collectionFilter !== 'all' && collectionFilter !== category.id) return;

      const groupCards = cardsByCategory.get(category.id);
      const group = createElement('section', 'category-group');
      const head = createElement('div', 'category-group__head');
      const title = createElement('h3', 'category-group__title', category.name);
      title.style.setProperty('--group-color', category.color);
      const groupOwned = groupCards.reduce(
        (total, card) => total + (state.owned[card.id] ? 1 : 0),
        0
      );
      head.append(
        title,
        createElement('span', 'category-group__count', `${groupOwned} / ${groupCards.length}`)
      );

      const grid = createElement('div', 'collection-grid');
      groupCards.forEach((card) => {
        const owned = state.owned[card.id] || 0;
        grid.append(
          createCard(card, {
            count: owned,
            showUnowned: owned === 0,
            lazy: true
          })
        );
      });

      group.append(head, grid);
      body.append(group);
    });
  }

  function createHistoryRow(entry, card) {
    const category = getCategory(card);
    const date = new Date(entry.time);
    const item = createElement('li', 'history-item');

    const time = createElement('span', 'history-time');
    time.append(
      createElement('span', '', `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`),
      createElement('span', '', `${pad2(date.getHours())}:${pad2(date.getMinutes())}`)
    );

    const categoryLabel = createElement('span', 'history-category', category.name);
    categoryLabel.style.setProperty('--category', category.color);

    const main = createElement('div', 'history-main');
    main.append(
      createElement('span', 'history-name', card.name),
      createElement(
        'span',
        `history-value${card.value === null && keyBonus <= 0 ? ' history-value--zero' : ''}`,
        getHistoryValueText(card)
      )
    );

    const fresh = createElement('span', 'history-new', entry.fresh ? 'NEW' : '');
    item.append(time, categoryLabel, main, fresh);
    return item;
  }

  function appendHistorySection(body, title, listEntries, emptyText, metaText, extraClass = '') {
    const section = createElement('section', `history-section${extraClass ? ` ${extraClass}` : ''}`);
    const head = createElement('div', 'history-section__head');
    head.append(
      createElement('h3', 'history-section__title', title),
      createElement('span', 'history-section__meta', metaText)
    );
    section.append(head);

    if (!listEntries.length) {
      section.append(createElement('p', 'history-empty', emptyText));
    } else {
      const list = createElement('ul', 'history-list');
      listEntries
        .slice(-HISTORY_VIEW_LIMIT)
        .reverse()
        .forEach(({ entry, card }) => {
          list.append(createHistoryRow(entry, card));
        });
      section.append(list);
    }

    body.append(section);
  }

  function renderHistory() {
    const body = prepareModal(`HISTORY · ${activeEdition.name}`, '开锁记录');
    if (!body) return;

    const entries = state.history
      .map((entry) => {
        const card = cardById.get(entry.id);
        return card ? { entry, card } : null;
      })
      .filter(Boolean);

    const overview = createElement('div', 'history-overview');
    const pullsStat = createElement('span', 'history-stat');
    pullsStat.append(
      document.createTextNode('累计祈愿 '),
      createElement('strong', '', formatNumber(state.totalPulls)),
      document.createTextNode(' 次')
    );
    const ownedStat = createElement('span', 'history-stat');
    ownedStat.append(
      document.createTextNode('已收集 '),
      createElement('strong', '', String(getOwnedUniqueCount())),
      document.createTextNode(' 件')
    );
    const totalStat = createElement('span', 'history-stat history-overview__total');
    totalStat.append(
      document.createTextNode('累计价值 '),
      createElement('strong', '', formatNumber(state.totalValue))
    );
    overview.append(pullsStat, ownedStat, totalStat);
    body.append(overview);

    if (!entries.length) {
      body.append(createEmptyState('还没有开锁记录', '完成第一次单开或十连后，相遇过的藏品会出现在这里。'));
      return;
    }

    const valueEntries = entries.filter(({ card }) => card.category !== 'yaoshi');
    const keyEntries = entries.filter(({ card }) => card.category === 'yaoshi');

    const valueMeta = valueEntries.length > HISTORY_VIEW_LIMIT
      ? `最近 ${HISTORY_VIEW_LIMIT} 条`
      : `${valueEntries.length} 条`;
    const keyCountText = keyEntries.length > HISTORY_VIEW_LIMIT
      ? `最近 ${HISTORY_VIEW_LIMIT} 条`
      : `${keyEntries.length} 条`;

    appendHistorySection(
      body,
      '价值记录',
      valueEntries,
      '暂无价值记录。',
      valueMeta
    );
    appendHistorySection(
      body,
      '钥匙记录',
      keyEntries,
      `暂无钥匙记录，一把钥匙价值 ${formatNumber(keyBonus)} 星钻。`,
      `${keyCountText} · 一把钥匙价值 ${formatNumber(keyBonus)} 星钻`,
      'history-section--keys'
    );
  }

  function createFlipHistoryRow(entry, card) {
    const category = getCategory(card);
    const date = new Date(entry.time);
    const item = createElement('li', 'history-item history-item--flip');

    const time = createElement('span', 'history-time');
    time.append(
      createElement('span', '', `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`),
      createElement('span', '', `${pad2(date.getHours())}:${pad2(date.getMinutes())}`)
    );

    const categoryLabel = createElement('span', 'history-category', category.name);
    categoryLabel.style.setProperty('--category', category.color);

    const main = createElement('div', 'history-main');
    main.append(
      createElement('span', 'history-name', card.name),
      createElement('span', `history-value${card.value === null ? ' history-value--zero' : ''}`, getHistoryValueText(card))
    );

    const meta = createElement('span', 'flip-meta');
    meta.append(
      createElement('span', '', `第 ${entry.position} 张`),
      createElement('span', '', `第 ${entry.round} 轮`)
    );

    item.append(time, categoryLabel, main, meta);
    return item;
  }

  function renderFlipHistory() {
    const body = prepareModal(`FLIP · ${activeEdition.name}`, '翻牌记录');
    if (!body) return;

    const room = ensureRoomState();
    const entries = room
      ? room.history
        .map((entry) => {
          const card = cardById.get(entry.id);
          return card ? { entry, card } : null;
        })
        .filter(Boolean)
      : [];

    const overview = createElement('div', 'history-overview');
    const flipsStat = createElement('span', 'history-stat');
    flipsStat.append(
      document.createTextNode('累计翻牌 '),
      createElement('strong', '', formatNumber(entries.length)),
      document.createTextNode(' 次')
    );
    const roundStat = createElement('span', 'history-stat');
    roundStat.append(
      document.createTextNode('当前第 '),
      createElement('strong', '', formatNumber(room ? room.round : 1)),
      document.createTextNode(' 轮')
    );
    const faceUpCount = room ? room.faceUp.filter(Boolean).length : 0;
    const faceStat = createElement('span', 'history-stat');
    faceStat.append(
      document.createTextNode('已翻开 '),
      createElement('strong', '', `${faceUpCount} / ${room ? room.deck.length : 0}`)
    );
    const valueTotal = entries.reduce((sum, { card }) => sum + getCardValue(card), 0);
    const totalStat = createElement('span', 'history-stat history-overview__total');
    totalStat.append(
      document.createTextNode('累计翻牌价值 '),
      createElement('strong', '', formatNumber(valueTotal))
    );
    overview.append(flipsStat, roundStat, faceStat, totalStat);
    body.append(overview);

    body.append(
      createElement(
        'p',
        'flip-record-note',
        '本版翻牌记录独立保存，不消耗星钻，也不计入图鉴和开锁记录。'
      )
    );

    if (!entries.length) {
      body.append(createEmptyState('还没有翻牌记录', '在主客房翻开任意一张牌后，记录会出现在这里。'));
      return;
    }

    const section = createElement('section', 'history-section');
    const head = createElement('div', 'history-section__head');
    head.append(
      createElement('h3', 'history-section__title', '翻牌明细'),
      createElement(
        'span',
        'history-section__meta',
        entries.length > ROOM_HISTORY_VIEW_LIMIT
          ? `最近 ${ROOM_HISTORY_VIEW_LIMIT} 条`
          : `${entries.length} 条`
      )
    );
    const list = createElement('ul', 'history-list');
    entries
      .slice(-ROOM_HISTORY_VIEW_LIMIT)
      .reverse()
      .forEach(({ entry, card }) => {
        list.append(createFlipHistoryRow(entry, card));
      });
    section.append(head, list);
    body.append(section);
  }

  function openFlipHistory() {
    if (!state) return;
    if (!ensureRoomState()) return;
    renderFlipHistory();
    openModal();
  }

  function createPasswordField(id, labelText) {
    const field = createElement('div', 'password-field');
    const label = createElement('label', 'password-field__label', labelText);
    label.htmlFor = id;

    const input = document.createElement('input');
    input.id = id;
    input.className = 'password-input';
    input.type = 'password';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.maxLength = 32;
    input.placeholder = '请输入密码';
    input.setAttribute('aria-describedby', `${id}-error`);

    const error = createElement('p', 'password-error');
    error.id = `${id}-error`;
    error.setAttribute('role', 'alert');

    field.append(label, input, error);
    input.addEventListener('input', () => {
      field.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      error.textContent = '';
    });

    return { field, input, error };
  }

  function bindPasswordSubmit(field, input, error, onSuccess, expectedPassword = actionPassword) {
    const submit = () => {
      if (String(input.value).trim() !== expectedPassword) {
        field.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        error.textContent = '密码错误，请重试。';
        input.focus();
        input.select();
        return;
      }
      onSuccess();
    };

    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submit();
    });

    return submit;
  }

  function parseCurrencyInput(raw) {
    const text = String(raw || '').replace(/[,\s]/g, '');
    if (!/^\d+$/.test(text)) return null;
    const value = Number(text);
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  function commitCurrencyEdit() {
    if (!state || currencyPromptOpen) return;
    const input = $('#currency-input');
    if (!input) return;

    const nextValue = parseCurrencyInput(input.value);
    if (nextValue === null) {
      syncCurrencyInput(true);
      showToast(`请输入 0 或更大的${currency.name}整数`);
      announce(`${currency.name}数量无效`);
      return;
    }

    if (nextValue === state.currency) {
      syncCurrencyInput(true);
      return;
    }

    openCurrencyPrompt(nextValue);
  }

  function openCurrencyPrompt(targetValue) {
    if (!state) return;

    const currentValue = state.currency;
    pendingCurrencyValue = targetValue;
    currencyPromptOpen = true;

    const body = prepareModal('SECURITY', '修改星钻余额', true);
    if (!body) {
      pendingCurrencyValue = null;
      currencyPromptOpen = false;
      return;
    }

    const wrapper = createElement('div', 'confirm');
    wrapper.append(createLockIcon('confirm__icon'));
    wrapper.append(createElement('p', 'confirm__title', '请输入操作密码'));
    wrapper.append(
      createElement(
        'p',
        'confirm__text',
        `验证通过后，${currency.name}余额将从 ${formatNumber(currentValue)} 改为 ${formatNumber(targetValue)}。`
      )
    );

    const password = createPasswordField('balance-password', '操作密码');
    wrapper.append(password.field);

    const actions = createElement('div', 'confirm__actions');
    const cancel = createElement('button', 'dialog-btn', '取消');
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      const modal = $('#panel-modal');
      if (modal) modal.close();
    });

    const confirm = createElement('button', 'dialog-btn dialog-btn--primary', '确认修改');
    confirm.type = 'button';
    const submit = bindPasswordSubmit(
      password.field,
      password.input,
      password.error,
      () => applyCurrencyValue(targetValue)
    );
    confirm.addEventListener('click', submit);
    actions.append(cancel, confirm);
    wrapper.append(actions);

    body.append(wrapper);
    openModal();
    password.input.focus();
  }

  function applyCurrencyValue(value) {
    if (!state || !Number.isSafeInteger(value) || value < 0) return;

    const previousValue = state.currency;
    state.currency = value;
    pendingCurrencyValue = null;
    currencyPromptOpen = false;
    saveState();
    syncUI();

    const modal = $('#panel-modal');
    if (modal && modal.open) modal.close();
    syncCurrencyInput(true);

    showToast(
      `${currency.name}余额已从 ${formatNumber(previousValue)} 改为 ${formatNumber(value)}`
    );
    announce(`${currency.name}余额已更改为 ${formatNumber(value)}`);
  }

  function setupCurrencyInput() {
    const input = $('#currency-input');
    if (!input) return;

    input.addEventListener('focus', () => {
      if (!state) return;
      input.value = String(state.currency);
      window.requestAnimationFrame(() => {
        if (document.activeElement === input) input.select();
      });
    });

    input.addEventListener('blur', commitCurrencyEdit);

    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        input.value = formatNumber(state.currency);
        input.blur();
      }
    });
  }

  function openEditionSwitchPrompt() {
    if (!state) return;
    if (editions.length < 2) return;
    if (busy) {
      showToast('正在开锁，请稍后再切换版本');
      return;
    }
    if (!editionSwitchPassword) {
      showToast('尚未设置版本切换密码');
      return;
    }

    const currentEdition = activeEdition;
    const nextEdition = getNextEdition();
    if (!nextEdition || nextEdition.id === currentEdition.id) return;

    const body = prepareModal('EDITION', '切换版本', true);
    if (!body) return;

    const wrapper = createElement('div', 'confirm');
    wrapper.append(createLockIcon('confirm__icon'));
    wrapper.append(createElement('p', 'confirm__title', `切换到「${nextEdition.name}」？`));
    wrapper.append(
      createElement(
        'p',
        'confirm__text',
        `验证通过后，将从「${currentEdition.name}」切换到「${nextEdition.name}」。两版的星钻、开锁记录、图鉴和翻牌记录完全独立，切换不会删除原有数据。`
      )
    );

    const password = createPasswordField('edition-password', '操作密码');
    wrapper.append(password.field);

    const actions = createElement('div', 'confirm__actions');
    const cancel = createElement('button', 'dialog-btn', '取消');
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      const modal = $('#panel-modal');
      if (modal) modal.close();
    });

    const confirm = createElement('button', 'dialog-btn dialog-btn--primary', '确认切换');
    confirm.type = 'button';
    const submit = bindPasswordSubmit(
      password.field,
      password.input,
      password.error,
      () => applyEditionSwitch(nextEdition),
      editionSwitchPassword
    );
    confirm.addEventListener('click', submit);
    actions.append(cancel, confirm);
    wrapper.append(actions);

    body.append(wrapper);
    openModal();
    password.input.focus();
  }

  function applyEditionSwitch(nextEdition) {
    if (!state || !nextEdition || nextEdition.id === activeEdition.id) return;

    cancelBusy();
    hideKeyBonus();
    saveState();

    activeEdition = nextEdition;
    try {
      localStorage.setItem(editionActiveStorageKey, activeEdition.id);
    } catch (error) {
      // 写入失败时仍切到当前内存版本；下次刷新会回退到已保存的版本。
    }

    activeWeights = buildEditionWeights(activeEdition);
    state = loadState(activeEdition);
    collectionFilter = 'all';
    updateEditionUI();
    syncButtons();
    if (viewMode === 'room') renderRoom();
    else renderIdle();
    syncUI();

    const modal = $('#panel-modal');
    if (modal && modal.open) modal.close();

    showToast(`已切换到 ${activeEdition.name}`);
    announce(`已切换到 ${activeEdition.name}`);
  }

  function openResetConfirm() {
    const body = prepareModal('RESET', '重置当前版本', true);
    if (!body) return;

    const wrapper = createElement('div', 'confirm');
    wrapper.append(createLockIcon('confirm__icon'));
    wrapper.append(createElement('p', 'confirm__title', '要清空当前版本的星钻与所有记录吗？'));
    wrapper.append(
      createElement(
        'p',
        'confirm__text',
        `当前版本「${activeEdition.name}」的星钻、图鉴收集进度、已相遇的藏品、开锁记录与翻牌记录都会被清空，另一版本的数据不受影响，此操作无法撤销。`
      )
    );

    const password = createPasswordField('reset-password', '操作密码');
    wrapper.append(password.field);

    const actions = createElement('div', 'confirm__actions');
    const cancel = createElement('button', 'dialog-btn', '保留记录');
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      const modal = $('#panel-modal');
      if (modal) modal.close();
    });

    const confirm = createElement('button', 'dialog-btn dialog-btn--danger', '确认重置');
    confirm.type = 'button';
    const submit = bindPasswordSubmit(
      password.field,
      password.input,
      password.error,
      resetAll
    );
    confirm.addEventListener('click', submit);
    actions.append(cancel, confirm);
    wrapper.append(actions);
    body.append(wrapper);
    openModal();
    password.input.focus();
  }

  function resetAll() {
    cancelBusy();
    hideKeyBonus();
    state = freshState();
    saveState();
    collectionFilter = 'all';
    viewMode = 'gacha';
    renderIdle();
    syncUI();
    showToast(`${activeEdition.name}的星钻、藏品与记录已重置`);
    announce(`已重置${activeEdition.name}的全部数据`);

    const modal = $('#panel-modal');
    if (modal && modal.open) modal.close();
  }

  function showKeyBonus(keyCount, amount) {
    const banner = $('#bonus-banner');
    if (!banner) return;

    const text = $('#bonus-banner-text');
    const reward = $('#bonus-banner-reward');
    if (text) {
      text.textContent = keyCount > 1
        ? `抽取到钥匙 ×${keyCount}，赠送十连 ×${keyCount}`
        : '抽取到钥匙，赠送十连一次';
    }
    if (reward) {
      reward.textContent = `星钻 +${formatNumber(amount)}`;
    }

    if (bonusAutoTimer) {
      window.clearTimeout(bonusAutoTimer);
      bonusAutoTimer = 0;
    }
    if (bonusHideTimer) {
      window.clearTimeout(bonusHideTimer);
      bonusHideTimer = 0;
    }

    banner.hidden = false;
    banner.classList.remove('is-visible');
    void banner.offsetWidth;
    banner.classList.add('is-visible');
    bonusAutoTimer = window.setTimeout(() => {
      bonusAutoTimer = 0;
      hideKeyBonus();
    }, 6200);

    announce(
      `恭喜老板，抽取到钥匙${keyCount > 1 ? ` ${keyCount} 张` : ''}，赠送十连${keyCount > 1 ? ` ${keyCount} 次` : '一次'}，${currency.name}加 ${formatNumber(amount)}。`
    );
  }

  function hideKeyBonus() {
    const banner = $('#bonus-banner');
    if (!banner) return;

    if (bonusAutoTimer) {
      window.clearTimeout(bonusAutoTimer);
      bonusAutoTimer = 0;
    }
    if (bonusHideTimer) {
      window.clearTimeout(bonusHideTimer);
      bonusHideTimer = 0;
    }
    banner.classList.remove('is-visible');
    bonusHideTimer = window.setTimeout(() => {
      banner.hidden = true;
      bonusHideTimer = 0;
    }, 300);
  }

  /* ---------- 提示 ---------- */

  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toastTimer = 0;
    }, 2600);
  }

  function announce(message) {
    const region = $('#live-region');
    if (!region) return;
    region.textContent = '';
    if (liveTimer) window.clearTimeout(liveTimer);
    liveTimer = window.setTimeout(() => {
      region.textContent = message;
      liveTimer = 0;
    }, 40);
  }

  function showConfigError(message) {
    console.error(`[GACHA] ${message}`);
    const results = $('#results');
    if (results) {
      results.replaceChildren(createEmptyState('卡池尚未准备好', message));
    }
    setText('#stage-meta', '配置待完善');
    ['#draw-one', '#draw-many', '#edition-switch', '#open-room'].forEach((selector) => {
      const button = $(selector);
      if (button) button.disabled = true;
    });
  }

  /* ---------- 启动 ---------- */

  hydrateStaticUI();
  initSky();

  if (!canRun) {
    showConfigError('请在 js/config.js 中至少添加一张卡牌，并确认它的 category 与 categories 对应。');
    return;
  }

  state = loadState();

  $('#draw-one').addEventListener('click', () => drawBatch(1, singleCost));
  $('#draw-many').addEventListener('click', () => drawBatch(multiCount, multiCost, true));
  const openRoomButton = $('#open-room');
  if (openRoomButton) openRoomButton.addEventListener('click', openRoomPrompt);
  const roomShuffleButton = $('#room-shuffle');
  if (roomShuffleButton) roomShuffleButton.addEventListener('click', shuffleRoom);
  const roomCoverButton = $('#room-cover');
  if (roomCoverButton) roomCoverButton.addEventListener('click', coverRoom);
  const roomRecordButton = $('#room-record');
  if (roomRecordButton) roomRecordButton.addEventListener('click', openFlipHistory);
  const roomCloseButton = $('#room-close');
  if (roomCloseButton) roomCloseButton.addEventListener('click', closeRoomView);
  setupCurrencyInput();
  const editionSwitch = $('#edition-switch');
  if (editionSwitch) editionSwitch.addEventListener('click', openEditionSwitchPrompt);
  $('#reset-btn').addEventListener('click', openResetConfirm);
  const bonusClose = $('#bonus-banner-close');
  if (bonusClose) bonusClose.addEventListener('click', hideKeyBonus);

  $$('[data-panel]').forEach((button) => {
    button.addEventListener('click', () => openPanel(button.dataset.panel));
  });

  const modal = $('#panel-modal');
  if (modal) {
    const closeButton = $('#modal-close');
    if (closeButton) closeButton.addEventListener('click', () => modal.close());
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
      if (currencyPromptOpen || pendingCurrencyValue !== null) {
        currencyPromptOpen = false;
        pendingCurrencyValue = null;
        syncCurrencyInput(true);
      }
    });
  }

  window.__gachaRemote = Object.freeze({
    setEdition(editionId) {
      if (!state) return false;
      const next = editionMap.get(String(editionId));
      if (!next) return false;
      if (next.id === activeEdition.id) return true;
      applyEditionSwitch(next);
      return true;
    },
    openRoom() {
      if (!state) return false;
      if (!ensureRoomState()) return false;
      cancelBusy();
      hideKeyBonus();
      const panel = $('#panel-modal');
      if (panel && panel.open) panel.close();
      if (viewMode !== 'room') openRoomView();
      return true;
    },
    closeRoom() {
      if (!state) return false;
      if (viewMode === 'room') closeRoomView();
      return true;
    }
  });

  renderIdle();
  syncUI();
})();
