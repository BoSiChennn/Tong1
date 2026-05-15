let orders = allOrders;

function resetOrders() {
  orders = allOrders;
  currentTab = 'pending';
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-pending').classList.add('active');
  document.getElementById('tab-indicator').style.left = '0%';
  lastRenderHash = '';
  renderOrders();
}
let currentTab = 'pending';
let editMode = false;
let dragSrcIndex = null;
let lastRenderHash = '';
let activeSwipeCard = null;

function switchTab(tab) {
  currentTab = tab;
  if (editMode) toggleEditMode();
  closeAllSwipes();
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('tab-indicator').style.left = tab === 'pending' ? '0%' : '50%';
  lastRenderHash = '';
  renderOrders();
}

function toggleEditMode() {
  editMode = !editMode;
  closeAllSwipes();
  const btn = document.getElementById('btn-edit');
  btn.textContent = editMode ? '完成' : '編排訂單';
  btn.style.background = editMode ? '#111' : '';
  btn.style.color = editMode ? '#fff' : '';
  lastRenderHash = '';
  renderOrders();
}

function closeAllSwipes() {
  document.querySelectorAll('.card-inner').forEach(inner => {
    inner.style.transition = 'transform 0.2s ease';
    inner.style.transform = 'translateX(0)';
    setTimeout(() => inner.style.transition = '', 200);
  });
  document.querySelectorAll('.swipe-left-btns').forEach(el => {
    el.style.transition = 'transform 0.2s ease';
    el.style.transform = 'translateX(-200px)';
    setTimeout(() => el.style.transition = '', 200);
  });
  document.querySelectorAll('.swipe-right-btns').forEach(el => {
    el.style.transition = 'transform 0.2s ease';
    el.style.transform = 'translateX(200px)';
    setTimeout(() => el.style.transition = '', 200);
  });
  activeSwipeCard = null;
}

function togglePin(id) {
  const order = orders.find(o => o.id === id);
  if (order) order.pinned = !order.pinned;
  closeAllSwipes();
  lastRenderHash = '';
  renderOrders();
}

function toggleSecond(id) {
  const order = orders.find(o => o.id === id);
  if (!order) return;
  order.absent = !order.absent;
  if (order.absent) { order.nearby = false; order.passed = true; }
  else { order.passed = false; }
  closeAllSwipes();
  lastRenderHash = '';
  renderOrders();
}

function cvsRedirect(id) {
  const order = orders.find(o => o.id === id);
  if (!order || !order.cvs) return;
  order.cvs_redirect = true;
  order.nearby = false;
  order.passed = true;
  // 地圖上的點移到7-11
  if (order.marker && window.google) {
    order.marker.setPosition(new google.maps.LatLng(order.cvsLat, order.cvsLng));
    order.marker.setIcon({ path: google.maps.SymbolPath.CIRCLE, scale: 6, fillColor: '#f59e0b', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 });
  }
  // 更新實際送達座標
  order.lat = order.cvsLat;
  order.lng = order.cvsLng;
  closeAllSwipes();
  lastRenderHash = '';
  renderOrders();
}

function confirmDone(id) {
  const order = orders.find(o => o.id === id);
  if (order) { order.status = 'done'; order.absent = false; order.nearby = false; order.passed = true; }
  closeAllSwipes();
  lastRenderHash = '';
  renderOrders();
}

function undoOrder(id) {
  const order = orders.find(o => o.id === id);
  if (order) {
    order.status = 'pending';
    order.absent = false;
    order.passed = false;
    order.nearby = false;
    order.pinned = false;
    if (order.marker && window.google) {
      const ZC = { A:'#185FA5', B:'#993556', C:'#639922', D:'#BA7517', E:'#7B3FA0', F:'#1A8A8A' };
      order.marker.setIcon({ path: google.maps.SymbolPath.CIRCLE, scale: 6, fillColor: ZC[order.zone] || '#185FA5', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 });
    }
  }
  closeAllSwipes();
  lastRenderHash = '';
  renderOrders();
}

function moveToPosition(fromIndex, inputEl) {
  const pendingOrders = orders.filter(o => o.status === 'pending');
  let toPosition = parseInt(inputEl.value) - 1;
  if (isNaN(toPosition)) return;
  toPosition = Math.max(0, Math.min(pendingOrders.length - 1, toPosition));
  const moved = pendingOrders.splice(fromIndex, 1)[0];
  pendingOrders.splice(toPosition, 0, moved);
  orders = [...pendingOrders, ...orders.filter(o => o.status === 'done')];
  lastRenderHash = '';
  renderOrders();
}

function goToDetail(id) {
  const order = allOrders.find(o => o.id === id);
  if (!order) return;
  const tagColors = {
    '易碎': { bg: '#fff0f0', color: '#c0392b' },
    '冷凍': { bg: '#e8f4fd', color: '#1a6fa0' },
    '冷藏': { bg: '#e8f4fd', color: '#1a6fa0' },
    '貴重': { bg: '#fff8e1', color: '#8a6200' },
    '普通': { bg: '#f0f0f0', color: '#555' },
  };
  const tagStyle = tagColors[order.tag] || { bg: '#f0f0f0', color: '#555' };
  const timeLabel = order.timeslot === 'am' ? '上午到（13:00 前）' : '下午到（13:00 後）';
  const displayId = order.displayId || order.id;
  document.getElementById('detail-overlay-body').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
      <div class="d-cell"><div class="d-label">貨號</div><div class="d-val">${displayId}</div></div>
      <div class="d-cell"><div class="d-label">件數</div><div class="d-val">${order.count} 件</div></div>
    </div>
    <div class="d-cell big" style="margin-bottom:12px">
      <div class="d-label">收件人</div><div class="d-val name">${order.name}</div>
    </div>
    <div class="d-cell big" style="margin-bottom:12px">
      <div class="d-label">地址</div><div class="d-val">${order.address}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
      <div class="d-cell"><div class="d-label">電話</div><div class="d-val">${order.phone}</div></div>
      <div class="d-cell"><div class="d-label">貨物屬性</div>
        <div style="margin-top:6px"><span class="detail-tag" style="background:${tagStyle.bg};color:${tagStyle.color}">${order.tag}</span></div>
      </div>
    </div>
    <div class="d-cell big" style="margin-bottom:12px">
      <div class="d-label">希望到達時段</div><div class="d-val">${timeLabel}</div>
    </div>
    ${order.note ? '<div class="d-cell big"><div class="d-label">備註</div><div class="d-val" style="background:#fafafa;padding:12px;border-radius:8px;margin-top:6px">' + order.note + '</div></div>' : ''}
  `;
  document.getElementById('detail-overlay').classList.add('active');
}

function closeDetail() {
  document.getElementById('detail-overlay').classList.remove('active');
}

function getOrderHash() {
  return orders.map(o => o.id + o.status + (o.nearby?'N':'') + (o.absent?'A':'') + (o.pinned?'P':'')).join('|') + currentTab;
}

function setupSwipe(card, order) {
  const inner = card.querySelector('.card-inner');
  let startX = 0, startY = 0, isDragging = false, currentX = 0;
  const BTN_W = 80;
  const rightBtns = card.querySelector('.swipe-right-btns');
  const leftBtns  = card.querySelector('.swipe-left-btns');
  const rightW = rightBtns ? (rightBtns.querySelectorAll('.swipe-btn').length * BTN_W) : BTN_W;
  const leftW  = BTN_W;

  function onStart(clientX, clientY) {
    if (activeSwipeCard && activeSwipeCard !== inner) {
      activeSwipeCard.style.transition = 'transform 0.2s ease';
      activeSwipeCard.style.transform = 'translateX(0)';
      setTimeout(() => { if(activeSwipeCard) activeSwipeCard.style.transition = ''; }, 200);
      activeSwipeCard = null;
    }
    startX = clientX; startY = clientY; isDragging = false;
    currentX = parseFloat(inner.style.transform.replace('translateX(','').replace('px)','') || '0') || 0;
  }

  const leftBtnEl  = card.querySelector('.swipe-left-btns');
  const rightBtnEl = card.querySelector('.swipe-right-btns');

  function setPos(x, withTransition) {
    if (withTransition) {
      inner.style.transition = 'transform 0.2s ease';
      if (leftBtnEl)  leftBtnEl.style.transition  = 'transform 0.2s ease';
      if (rightBtnEl) rightBtnEl.style.transition = 'transform 0.2s ease';
      setTimeout(() => {
        inner.style.transition = '';
        if (leftBtnEl)  leftBtnEl.style.transition  = '';
        if (rightBtnEl) rightBtnEl.style.transition = '';
      }, 200);
    }
    inner.style.transform = 'translateX(' + x + 'px)';
    if (leftBtnEl) {
      if (x > 0) leftBtnEl.style.transform = 'translateX(' + (x - leftW) + 'px)';
      else leftBtnEl.style.transform = 'translateX(-' + leftW + 'px)';
    }
    if (rightBtnEl) {
      if (x < 0) rightBtnEl.style.transform = 'translateX(' + (rightW + x) + 'px)';
      else rightBtnEl.style.transform = 'translateX(' + rightW + 'px)';
    }
  }

  function onMove(clientX, clientY) {
    const dx = clientX - startX;
    const dy = clientY - startY;
    if (!isDragging && Math.abs(dy) > Math.abs(dx)) return;
    isDragging = true;
    const newX = Math.max(-(rightW + 10), Math.min(leftW + 10, currentX + dx));
    setPos(newX, false);
  }

  function snap(x) {
    setPos(x, true);
  }

  function onEnd(clientX) {
    const dx = clientX - startX;
    if (!isDragging) {
      if (currentX !== 0) { snap(0); activeSwipeCard = null; }
      else if (!editMode) goToDetail(order.id);
      return;
    }
    if (dx < -30) { snap(-(rightW + 16)); activeSwipeCard = inner; }
    else if (dx > 30) { snap(leftW + 16); activeSwipeCard = inner; }
    else { snap(0); activeSwipeCard = null; }
  }

  card.addEventListener('touchstart', e => onStart(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  card.addEventListener('touchmove',  e => onMove(e.touches[0].clientX, e.touches[0].clientY),  { passive: true });
  card.addEventListener('touchend',   e => onEnd(e.changedTouches[0].clientX),                   { passive: true });
  card.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    onStart(e.clientX, e.clientY);
    const onMoveM = e2 => onMove(e2.clientX, e2.clientY);
    const onUpM   = e2 => { onEnd(e2.clientX); document.removeEventListener('mousemove', onMoveM); document.removeEventListener('mouseup', onUpM); };
    document.addEventListener('mousemove', onMoveM);
    document.addEventListener('mouseup', onUpM);
  });
}

function renderOrders() {
  const hash = getOrderHash();
  if (hash === lastRenderHash) return;
  lastRenderHash = hash;

  const list = document.getElementById('order-list');
  list.innerHTML = '';

  let filtered = currentTab === 'pending'
    ? orders.filter(o => o.status === 'pending')
    : orders.filter(o => o.status === 'done');

  if (currentTab === 'pending' && !editMode) {
    const hasPickup = orders.some(o => o.type === 'pickup' && o.status === 'pending');
    filtered.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (!hasPickup) {
        if (a.absent && !b.absent) return 1;
        if (!a.absent && b.absent) return -1;
      }
      return (b.nearby ? 1 : 0) - (a.nearby ? 1 : 0);
    });
  }

  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty-msg">' + (currentTab === 'pending' ? '所有訂單已送達 ✓' : '尚無已送達訂單') + '</div>';
    return;
  }

  filtered.forEach((order, index) => {
    const card = document.createElement('div');
    card.className = 'order-card-wrap';

    const displayId = order.displayId || order.id;
    const isPickup = order.type === 'pickup';

    const badge = (order.pinned ? '<span class="order-badge badge-pin">📌</span>' : '')
      + (order.nearby && !editMode ? '<span class="order-badge badge-nearby">接近中</span>' : '')
      + (order.status === 'done' ? '<span class="order-badge badge-done">' + (isPickup ? '已收貨' : '已送達') + '</span>' : '')
      + (order.absent ? '<span class="order-badge badge-absent">二迴轉</span>' : '')
      + (order.cvs_redirect ? '<span class="order-badge badge-cvs">宅轉門市</span>' : '')
      + (isPickup && order.status !== 'done' ? '<span class="order-badge" style="background:#dbeafe;color:#1a6fa0;font-size:11px;padding:3px 8px;border-radius:20px;font-weight:600">收貨</span>' : '');

    const numberBadge = (editMode && currentTab === 'pending')
      ? '<input class="order-number-input" type="number" value="' + (index+1) + '" min="1" max="' + filtered.length + '" onchange="moveToPosition(' + index + ', this)" onclick="this.select()" />'
      : '';

    const dragHandle = (editMode && currentTab === 'pending') ? '<span class="drag-handle">☰</span>' : '';

    const pinLabel = order.pinned ? '取消釘選' : '釘選';
    const leftBtns = !editMode
      ? '<div class="swipe-left-btns"><button class="swipe-btn pin-btn" onclick="togglePin(\'' + order.id + '\')">' + pinLabel + '</button></div>'
      : '';

    let rightBtnsHtml = '';
    if (!editMode) {
      if (currentTab === 'pending') {
        if (isPickup) {
          rightBtnsHtml = '<div class="swipe-right-btns"><button class="swipe-btn pickup-done-btn" onclick="confirmDone(\'' + order.id + '\')">已收貨</button></div>';
        } else if (order.absent) {
          rightBtnsHtml = '<div class="swipe-right-btns">'
            + '<button class="swipe-btn undo-btn" onclick="toggleSecond(\'' + order.id + '\')">撤銷</button>'
            + '<button class="swipe-btn done-btn" onclick="confirmDone(\'' + order.id + '\')">送達</button>'
            + '</div>';
        } else {
          rightBtnsHtml = '<div class="swipe-right-btns">'
            + '<button class="swipe-btn second-btn" onclick="toggleSecond(\'' + order.id + '\')">二迴轉</button>'
            + '<button class="swipe-btn done-btn" onclick="confirmDone(\'' + order.id + '\')">送達</button>'
            + '</div>';
        }
      } else {
        rightBtnsHtml = '<div class="swipe-right-btns"><button class="swipe-btn undo-btn" onclick="undoOrder(\'' + order.id + '\')">撤銷</button></div>';
      }
    }

    card.innerHTML =
      leftBtns
      + '<div class="card-inner order-card'
      + (order.nearby && !editMode ? ' highlighted' : '')
      + (order.status === 'done' ? ' done' : '')
      + (order.absent ? ' absent' : '')
      + (order.pinned ? ' pinned' : '')
      + (isPickup ? ' pickup-card' : '')
      + (order.cvs_redirect ? ' cvs-card' : '')
      + (editMode ? ' edit-mode' : '') + '">'
      + '<div style="display:flex;align-items:center;gap:10px">'
      + numberBadge
      + '<div class="card-row">'
      + '<div class="card-left">'
      + '<span class="card-id">' + displayId + '</span>'
      + '<span class="card-count">× ' + order.count + ' 件</span>'
      + badge
      + '</div>'
      + '</div>'
      + dragHandle
      + '</div>'
      + '</div>'
      + rightBtnsHtml;

    list.appendChild(card);
    if (!editMode) setupSwipe(card, order);

    if (editMode && currentTab === 'pending') {
      const inner = card.querySelector('.card-inner');
      inner.draggable = true;

      // 滑鼠拖曳
      inner.addEventListener('dragstart', (e) => { dragSrcIndex = index; setTimeout(() => inner.classList.add('dragging'), 0); e.dataTransfer.effectAllowed = 'move'; });
      inner.addEventListener('dragend', () => {
        inner.classList.remove('dragging');
        document.querySelectorAll('.card-inner').forEach(c => c.classList.remove('drag-over'));
        if (window._dragScrollInterval) { clearInterval(window._dragScrollInterval); window._dragScrollInterval = null; }
      });
      inner.addEventListener('dragover', (e) => {
        e.preventDefault();
        document.querySelectorAll('.card-inner').forEach(c => c.classList.remove('drag-over'));
        inner.classList.add('drag-over');

        // 自動捲動（setInterval持續捲）
        if (window._dragScrollInterval) { clearInterval(window._dragScrollInterval); window._dragScrollInterval = null; }
        const zone = 150;
        const scrollTarget = document.getElementById('order-list');
        if (e.clientY < zone) {
          const s = Math.round((zone - e.clientY) / zone * 20) + 5;
          window._dragScrollInterval = setInterval(() => { scrollTarget.scrollTop -= s; }, 16);
        } else if (e.clientY > window.innerHeight - zone) {
          const s = Math.round((e.clientY - (window.innerHeight - zone)) / zone * 20) + 5;
          window._dragScrollInterval = setInterval(() => { scrollTarget.scrollTop += s; }, 16);
        }
      });
      inner.addEventListener('drop', (e) => {
        e.preventDefault(); inner.classList.remove('drag-over');
        if (dragSrcIndex === null || dragSrcIndex === index) return;
        const po = orders.filter(o => o.status === 'pending');
        const moved = po.splice(dragSrcIndex, 1)[0];
        po.splice(index, 0, moved);
        orders = [...po, ...orders.filter(o => o.status === 'done')];
        dragSrcIndex = null; lastRenderHash = ''; renderOrders();
      });

      // 觸控拖曳
      let ghost = null;
      let scrollInterval = null;

      inner.addEventListener('touchstart', (e) => {
        if (!editMode) return;
        dragSrcIndex = index;

        // 建立ghost
        ghost = inner.cloneNode(true);
        ghost.style.cssText = 'position:fixed;z-index:9999;opacity:0.85;pointer-events:none;width:' + inner.offsetWidth + 'px;box-shadow:0 8px 24px rgba(0,0,0,0.18);border-radius:12px;transition:none';
        const rect = inner.getBoundingClientRect();
        ghost.style.left = rect.left + 'px';
        ghost.style.top = rect.top + 'px';
        document.body.appendChild(ghost);
        inner.style.opacity = '0.3';
      }, { passive: true });

      inner.addEventListener('touchmove', (e) => {
        if (dragSrcIndex === null || !ghost) return;
        e.preventDefault();
        const touch = e.touches[0];

        // 移動ghost
        ghost.style.left = (touch.clientX - inner.offsetWidth / 2) + 'px';
        ghost.style.top = (touch.clientY - 30) + 'px';

        // 自動捲動
        const scrollZone = 60;
        if (scrollInterval) clearInterval(scrollInterval);
        const doScroll = (amount) => {
          document.documentElement.scrollTop += amount;
          document.body.scrollTop += amount;
        };
        if (touch.clientY < scrollZone) {
          const speed = Math.round((scrollZone - touch.clientY) / scrollZone * 20) + 5;
          scrollInterval = setInterval(() => doScroll(-speed), 16);
        } else if (touch.clientY > window.innerHeight - scrollZone) {
          const speed = Math.round((touch.clientY - (window.innerHeight - scrollZone)) / scrollZone * 20) + 5;
          scrollInterval = setInterval(() => doScroll(speed), 16);
        }

        // 高亮目標
        const el = document.elementFromPoint(touch.clientX, touch.clientY);
        const targetCard = el && el.closest('.card-inner');
        document.querySelectorAll('.card-inner').forEach(c => c.classList.remove('drag-over'));
        if (targetCard && targetCard !== inner) targetCard.classList.add('drag-over');
      }, { passive: false });

      inner.addEventListener('touchend', (e) => {
        if (dragSrcIndex === null) return;
        if (scrollInterval) { clearInterval(scrollInterval); scrollInterval = null; }

        // 移除ghost
        if (ghost) { ghost.remove(); ghost = null; }
        inner.style.opacity = '';
        inner.classList.remove('dragging');

        const touch = e.changedTouches[0];
        const el = document.elementFromPoint(touch.clientX, touch.clientY);
        const targetCard = el && el.closest('.card-inner');
        document.querySelectorAll('.card-inner').forEach(c => c.classList.remove('drag-over'));

        if (targetCard && targetCard !== inner) {
          const cards = Array.from(document.querySelectorAll('#order-list .card-inner'));
          const toIndex = cards.indexOf(targetCard);
          if (toIndex !== -1 && toIndex !== dragSrcIndex) {
            const po = orders.filter(o => o.status === 'pending');
            const moved = po.splice(dragSrcIndex, 1)[0];
            po.splice(toIndex, 0, moved);
            orders = [...po, ...orders.filter(o => o.status === 'done')];
            lastRenderHash = ''; renderOrders();
          }
        }
        dragSrcIndex = null;
      }, { passive: true });
    }
  });
}

renderOrders();

function switchTopTab(tab) {
  document.getElementById('view-orders').style.display = tab === 'orders' ? 'block' : 'none';
  document.getElementById('view-map').style.display = tab === 'map' ? 'flex' : 'none';
  document.querySelectorAll('.side-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('side-tab-' + tab).classList.add('active');
  document.getElementById('btn-edit').style.display = tab === 'orders' ? 'block' : 'none';
}
