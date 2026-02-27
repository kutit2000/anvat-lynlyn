// --- CẤU TRÚC DỮ LIỆU ---
let menuData = JSON.parse(localStorage.getItem('myPosMenu_v12')) || [];
let revenueData = JSON.parse(localStorage.getItem('myPosRevenue_v12')) || [];
let categories = JSON.parse(localStorage.getItem('myPosCats_v12')) || [
    {id: 'noodle', name: '🍜 Mì cay'},
    {id: 'snack', name: '🍿 Ăn vặt'},
    {id: 'drink', name: '🥤 Nước uống'}
];

let activeOrders = [{ id: Date.now(), name: "Khách 1", cart: [], customer: "", phone: "", address: "", hasSentToKitchen: false }];
let currentOrderIndex = 0;
let pendingProduct = null;

// --- QUẢN LÝ VIEW ---
function switchView(view) {
    document.getElementById('view-pos').classList.toggle('hidden', view !== 'pos');
    document.getElementById('view-admin').classList.toggle('hidden', view !== 'admin');
    document.getElementById('nav-pos').classList.toggle('active', view === 'pos');
    document.getElementById('nav-admin').classList.toggle('active', view === 'admin');
    if (view === 'admin') switchAdminTab('dashboard');
}

// --- LOGIC BÁN HÀNG ---
function renderPOSMenu(catId = 'all') {
    const tabsHtml = `<button onclick="renderPOSMenu('all')" class="tab-btn ${catId === 'all' ? 'active' : ''}">Tất cả</button>` + 
        categories.map(c => `<button onclick="renderPOSMenu('${c.id}')" class="tab-btn ${catId === c.id ? 'active' : ''}">${c.name}</button>`).join('');
    document.getElementById('category-tabs').innerHTML = tabsHtml;

    const filtered = catId === 'all' ? menuData : menuData.filter(i => i.cat === catId);
    document.getElementById('menu-container').innerHTML = filtered.map(item => `
        <div onclick="addToCart(${item.id})" class="menu-item shadow-sm border border-slate-100 transition-all active:scale-95">
            <div class="text-[11px] font-black uppercase mb-1 text-slate-700 leading-tight">${item.name}</div>
            <div class="text-indigo-600 font-black text-sm">${item.price.toLocaleString()}đ</div>
        </div>`).join('');
}

function addToCart(id) {
    const product = menuData.find(p => p.id === id);
    const isSpicy = product.cat === 'noodle' || product.name.toLowerCase().includes('mì cay');
    if (isSpicy) { pendingProduct = product; openLevelModal(product.name); } 
    else { processAddToCart(product); }
}

function openLevelModal(name) {
    document.getElementById('level-product-name').innerText = name;
    const grid = document.getElementById('level-grid');
    grid.innerHTML = Array.from({length: 8}, (_, i) => `<button onclick="selectLevel(${i})" class="level-btn text-slate-700">Cấp ${i}</button>`).join('');
    document.getElementById('modal-level').classList.remove('hidden');
}

function closeLevelModal() { document.getElementById('modal-level').classList.add('hidden'); pendingProduct = null; }

function selectLevel(lv) {
    if (pendingProduct) {
        processAddToCart({ ...pendingProduct, name: `${pendingProduct.name} (C${lv})` });
        closeLevelModal();
    }
}

function processAddToCart(product) {
    const order = activeOrders[currentOrderIndex];
    const exist = order.cart.find(c => c.id === product.id && c.name === product.name);
    if (exist) exist.qty++; else order.cart.push({ ...product, qty: 1 });
    updateCartUI(); renderOrderTabs();
}

function updateCartUI() {
    const o = activeOrders[currentOrderIndex];
    const container = document.getElementById('cart-items');
    if (!o.cart.length) {
        container.innerHTML = `<div class="text-center text-slate-300 mt-10 italic font-bold">Giỏ hàng trống</div>`;
        document.getElementById('total-price').innerText = "0đ";
        return;
    }
    container.innerHTML = o.cart.map((item, idx) => `
        <div class="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <div class="flex-1"><div class="font-bold text-[11px] uppercase text-slate-700">${item.name}</div>
                <div class="flex items-center gap-3 mt-1">
                    <button onclick="changeQty(${idx},-1)" class="w-6 h-6 border bg-white rounded-lg font-bold">-</button>
                    <span class="text-xs font-black">${item.qty}</span>
                    <button onclick="changeQty(${idx},1)" class="w-6 h-6 border bg-white rounded-lg font-bold">+</button>
                </div>
            </div>
            <div class="text-indigo-600 font-black text-sm">${(item.price * item.qty).toLocaleString()}đ</div>
        </div>`).join('');
    const total = o.cart.reduce((s,i) => s + (i.price*i.qty), 0);
    document.getElementById('total-price').innerText = total.toLocaleString() + 'đ';
}

function changeQty(index, d) {
    const order = activeOrders[currentOrderIndex];
    order.cart[index].qty += d;
    if (order.cart[index].qty <= 0) order.cart.splice(index, 1);
    updateCartUI();
}

// --- QUẢN LÝ TAB ĐƠN HÀNG ---
function renderOrderTabs() {
    const container = document.getElementById('order-tabs-container');
    container.innerHTML = activeOrders.map((o, i) => `
        <div onclick="switchOrder(${i})" class="order-tab ${i === currentOrderIndex ? 'active' : ''} ${o.hasSentToKitchen ? 'has-kitchen' : ''}">
            ${o.hasSentToKitchen ? '🔥 ' : ''}${o.customer || o.name}
        </div>`).join('') + `<button onclick="addNewOrder()" class="bg-indigo-600 text-white w-10 h-10 rounded-xl font-black text-xl shadow-lg hover:bg-indigo-700">+</button>`;
}

function switchOrder(idx) {
    currentOrderIndex = idx;
    const o = activeOrders[idx];
    document.getElementById('cust-name').value = o.customer || "";
    document.getElementById('cust-phone').value = o.phone || "";
    document.getElementById('cust-address').value = o.address || "";
    document.getElementById('order-status-tag').innerHTML = o.hasSentToKitchen ? 
        '<span class="bg-orange-500 text-white text-[9px] px-2 py-1 rounded-full font-bold animate-pulse italic">🔥 BẾP ĐANG LÀM</span>' : 
        '<span class="bg-slate-200 text-slate-500 text-[9px] px-2 py-1 rounded-full font-bold uppercase italic">Mới</span>';
    renderOrderTabs(); updateCartUI();
}

function addNewOrder() {
    activeOrders.push({ id: Date.now(), name: "Khách " + (activeOrders.length + 1), cart: [], customer: "", phone: "", address: "", hasSentToKitchen: false });
    currentOrderIndex = activeOrders.length - 1;
    switchOrder(currentOrderIndex);
}

function updateOrderInfo() {
    const o = activeOrders[currentOrderIndex];
    o.customer = document.getElementById('cust-name').value;
    o.phone = document.getElementById('cust-phone').value;
    o.address = document.getElementById('cust-address').value;
    renderOrderTabs();
}

// --- HỆ THỐNG IN ẤN (TỐI ƯU THẨM MỸ) ---
function printTemplate(html) {
    const printWindow = document.getElementById('receipt-print');
    printWindow.innerHTML = html;
    window.print();
}

function sendToKitchen() {
    const o = activeOrders[currentOrderIndex]; if (!o.cart.length) return;
    o.hasSentToKitchen = true;
    let html = `<div style="text-align:center; font-family:sans-serif; padding:10px;">
        <h2 style="margin:0; border-bottom:2px solid #000; padding-bottom:5px;">LỆNH BẾP</h2>
        <p style="font-size:20px; font-weight:bold; margin:10px 0;">Bàn: ${o.customer || o.name}</p>
        <table style="width:100%; font-size:24px; text-align:left; border-collapse:collapse;">
            ${o.cart.map(i => `<tr><td style="padding:10px 0; border-bottom:1px solid #eee;"><b>${i.qty} x ${i.name}</b></td></tr>`).join('')}
        </table>
        <p style="margin-top:10px; font-size:12px;">Giờ báo: ${new Date().toLocaleTimeString('vi-VN')}</p>
    </div>`;
    printTemplate(html); switchOrder(currentOrderIndex);
}

function printDraft() {
    const o = activeOrders[currentOrderIndex]; if (!o.cart.length) return;
    const total = o.cart.reduce((s, i) => s + (i.price * i.qty), 0);
    let html = `<div style="font-family:sans-serif; color:#333;">
        <div style="text-align:center;">
            <h2 style="margin:0; text-transform:uppercase;">Phiếu Tạm Tính</h2>
            <p style="font-size:11px; margin:2px 0;">(Vui lòng kiểm tra kỹ đơn hàng)</p>
        </div>
        <hr style="border:none; border-top:1px dashed #000; margin:10px 0;">
        <table style="width:100%; font-size:12px;">
            <tr><td><b>Khách:</b> ${o.customer || '---'}</td><td style="text-align:right;">${new Date().toLocaleTimeString()}</td></tr>
        </table>
        <table style="width:100%; font-size:13px; margin-top:10px; border-collapse:collapse;">
            <tr style="border-bottom:1px solid #000; font-size:11px;">
                <th style="text-align:left; padding:5px 0;">Món ăn</th><th style="text-align:right;">T.Tiền</th>
            </tr>
            ${o.cart.map(i => `<tr><td style="padding:5px 0;">${i.name} x${i.qty}</td><td style="text-align:right;">${(i.price*i.qty).toLocaleString()}</td></tr>`).join('')}
        </table>
        <div style="text-align:right; margin-top:10px; border-top:2px solid #000; padding-top:10px;">
            <span style="font-size:14px;">Tổng cộng:</span><br>
            <b style="font-size:24px;">${total.toLocaleString()}đ</b>
        </div>
    </div>`;
    printTemplate(html);
}

function checkout() {
    const o = activeOrders[currentOrderIndex]; if (!o.cart.length) return;
    const total = o.cart.reduce((s, i) => s + (i.price * i.qty), 0);
    const code = "ORD" + Date.now().toString().slice(-6);
    const dateStr = new Date().toLocaleString('vi-VN');

    revenueData.push({ code, date: dateStr, total, customer: o.customer || "Khách lẻ", phone: o.phone || "", address: o.address || "", items: o.cart.map(i => ({ name: i.name, qty: i.qty, subtotal: i.price * i.qty })) });
    localStorage.setItem('myPosRevenue_v12', JSON.stringify(revenueData));

    let html = `<div style="font-family:sans-serif; text-align:center;">
        <h1 style="margin:0; font-size:24px;">ĂN VẶT LYN LYN</h1>
        <p style="font-size:11px;">S7.01 Origami Vinhomes Grand Park, TP.HCM - 0975.986.853</p>
        <hr style="border:1px solid #000; margin:10px 0;">
        <h3 style="margin:5px 0; text-transform:uppercase;">Hóa Đơn Thanh Toán</h3>
        <div style="text-align:left; font-size:12px; margin:10px 0;">
            <p>Mã đơn: <b>${code}</b></p>
            <p>Khách hàng: <b>${o.customer || 'Khách lẻ'}</b></p>
            ${o.phone ? `<p>SĐT: ${o.phone}</p>` : ''}
            ${o.address ? `<p>Đ/C: ${o.address}</p>` : ''}
            <p>Ngày: ${dateStr}</p>
        </div>
        <table style="width:100%; font-size:13px; border-top:1px solid #000;">
            ${o.cart.map(i => `<tr><td style="text-align:left; padding:5px 0;">${i.name} x${i.qty}</td><td style="text-align:right;">${(i.price*i.qty).toLocaleString()}</td></tr>`).join('')}
        </table>
        <div style="text-align:right; border-top:1px solid #000; padding-top:10px; margin-top:10px;">
            <span style="font-size:15px;">TỔNG THANH TOÁN:</span><br>
            <b style="font-size:26px;">${total.toLocaleString()} VNĐ</b>
        </div>
        <p style="margin-top:20px; font-style:italic; font-size:12px;">Cảm ơn và hẹn gặp lại quý khách!</p>
    </div>`;
    printTemplate(html); forceDeleteOrder();
}

function forceDeleteOrder() {
    if (activeOrders.length === 1) activeOrders[0] = { id: Date.now(), name: "Khách 1", cart: [], customer: "", phone: "", address: "", hasSentToKitchen: false };
    else { activeOrders.splice(currentOrderIndex, 1); currentOrderIndex = 0; }
    switchOrder(0);
}

// --- QUẢN TRỊ ---
function switchAdminTab(sub) {
    document.querySelectorAll('.adm-tab').forEach(t => t.classList.add('hidden'));
    document.querySelectorAll('.admin-nav').forEach(n => n.classList.remove('active'));
    document.getElementById('adm-' + sub).classList.remove('hidden');
    document.getElementById('adm-nav-' + sub).classList.add('active');
    if (sub === 'dashboard') {
        const total = revenueData.reduce((s, i) => s + i.total, 0);
        document.getElementById('stat-revenue').innerText = total.toLocaleString() + 'đ';
        document.getElementById('stat-count').innerText = revenueData.length;
    }
    if (sub === 'menu') renderAdminMenu();
    if (sub === 'history') renderHistory();
    if (sub === 'categories') renderAdminCategories();
}

function openProductModal(editId = null) {
    const sel = document.getElementById('p-cat');
    sel.innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    if (editId) {
        const item = menuData.find(m => m.id === editId);
        document.getElementById('modal-title').innerText = "Chỉnh sửa món ăn";
        document.getElementById('p-id-edit').value = item.id;
        document.getElementById('p-name').value = item.name;
        document.getElementById('p-price').value = item.price;
        document.getElementById('p-cat').value = item.cat;
    } else {
        document.getElementById('modal-title').innerText = "Thêm món mới";
        document.getElementById('p-id-edit').value = "";
        document.getElementById('p-name').value = "";
        document.getElementById('p-price').value = "";
    }
    document.getElementById('modal-product').classList.remove('hidden');
}

function saveProduct() {
    const id = document.getElementById('p-id-edit').value;
    const name = document.getElementById('p-name').value;
    const price = parseInt(document.getElementById('p-price').value);
    const cat = document.getElementById('p-cat').value;
    if(!name || isNaN(price)) return alert("Vui lòng điền đủ tên và giá!");
    if(id) {
        const idx = menuData.findIndex(m => m.id == id);
        menuData[idx] = { ...menuData[idx], name, price, cat };
    } else { menuData.push({id: Date.now(), name, price, cat}); }
    localStorage.setItem('myPosMenu_v12', JSON.stringify(menuData));
    closeProductModal(); renderAdminMenu(); renderPOSMenu();
}

function closeProductModal() { document.getElementById('modal-product').classList.add('hidden'); }

function renderAdminMenu() {
    document.getElementById('admin-product-list').innerHTML = menuData.map(i => `
        <div class="flex justify-between p-6 items-center bg-white border-b hover:bg-slate-50">
            <div><p class="font-black text-slate-700 uppercase text-xs">${i.name}</p>
                <p class="text-[9px] text-slate-400 font-bold uppercase italic">${categories.find(c => c.id === i.cat)?.name || 'Khác'}</p>
            </div>
            <div class="flex items-center gap-6">
                <p class="font-black text-indigo-600">${i.price.toLocaleString()}đ</p>
                <div class="flex gap-4">
                    <button onclick="openProductModal(${i.id})" class="text-indigo-500 text-[10px] font-black uppercase italic hover:underline">Sửa</button>
                    <button onclick="deleteProduct(${i.id})" class="text-red-400 text-[10px] font-black uppercase italic hover:underline">Xóa</button>
                </div>
            </div>
        </div>`).join('');
}

function deleteProduct(id) { if(confirm("Xóa món?")) { menuData = menuData.filter(m => m.id !== id); localStorage.setItem('myPosMenu_v12', JSON.stringify(menuData)); renderAdminMenu(); renderPOSMenu(); } }

function renderHistory() {
    const list = document.getElementById('history-list');
    if (!revenueData.length) { list.innerHTML = `<p class="text-center py-10 italic text-slate-400">Chưa có giao dịch.</p>`; return; }
    list.innerHTML = revenueData.slice().reverse().map(s => `
        <div class="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm mb-6">
            <div class="flex justify-between items-start border-b pb-4 mb-4">
                <div>
                    <span class="text-[10px] font-black bg-indigo-600 text-white px-3 py-1 rounded-full uppercase mr-2">${s.code}</span>
                    <h3 class="text-xl font-black text-slate-800 mt-2 italic">👤 ${s.customer}</h3>
                    <div class="mt-2 text-sm text-slate-500 space-y-1 font-bold">
                        <p>📞 SĐT: ${s.phone || '---'}</p><p>📍 Đ/C: ${s.address || '---'}</p><p class="text-[10px] uppercase text-slate-300">Ngày: ${s.date}</p>
                    </div>
                </div>
                <div class="text-right">
                    <p class="text-2xl font-black text-indigo-600">${s.total.toLocaleString()}đ</p>
                    <button onclick="reprintBill('${s.code}')" class="mt-4 text-[10px] bg-slate-900 text-white px-5 py-2 rounded-xl font-black italic uppercase tracking-widest hover:bg-indigo-600">🖨️ In lại hóa đơn</button>
                </div>
            </div>
            <div class="bg-slate-50 rounded-2xl p-4">
                <table class="w-full text-sm font-bold">
                    <tr class="text-slate-400 uppercase text-[10px] border-b border-slate-200"><th class="text-left pb-2">Món ăn</th><th class="text-center pb-2">SL</th><th class="text-right pb-2">Tiền</th></tr>
                    ${s.items.map(i => `<tr><td class="py-2 italic text-slate-700 uppercase">${i.name}</td><td class="text-center text-indigo-600">x${i.qty}</td><td class="text-right">${i.subtotal.toLocaleString()}đ</td></tr>`).join('')}
                </table>
            </div>
        </div>`).join('');
}

function reprintBill(code) {
    const s = revenueData.find(x => x.code === code); if(!s) return;
    let html = `<div style="font-family:sans-serif; text-align:center;">
        <p style="background:#000; color:#fff; display:inline-block; padding:2px 10px; font-weight:bold; font-size:12px;">BẢN SAO HÓA ĐƠN</p>
        <h2 style="margin:10px 0;">ĂN VẶT LYN LYN</h2>
        <div style="text-align:left; font-size:12px; margin:10px 0;">
            <p>Mã: ${s.code} - Ngày mua: ${s.date}</p>
            <p>Khách: <b>${s.customer}</b></p>
            <p>SĐT: ${s.phone || '---'}</p><p>Đ/C: ${s.address || '---'}</p>
        </div>
        <table style="width:100%; font-size:13px; border-top:1px solid #000; border-collapse:collapse;">
            ${s.items.map(i => `<tr><td style="padding:5px 0; text-align:left;">${i.name} x${i.qty}</td><td style="text-align:right;">${i.subtotal.toLocaleString()}</td></tr>`).join('')}
        </table>
        <div style="text-align:right; border-top:1px solid #000; padding-top:10px; margin-top:10px;">
            <b style="font-size:22px;">TỔNG: ${s.total.toLocaleString()}đ</b>
        </div>
        <p style="font-size:10px; margin-top:20px; font-style:italic;">In lại ngày: ${new Date().toLocaleString()}</p>
    </div>`;
    printTemplate(html);
}

// --- KHÁC ---
function renderAdminCategories() {
    document.getElementById('category-list-admin').innerHTML = categories.map(c => `
        <div class="bg-white p-6 rounded-3xl border flex justify-between items-center shadow-sm hover:border-indigo-300">
            <span class="font-black italic text-slate-700">${c.name}</span>
            <button onclick="deleteCategory('${c.id}')" class="text-red-500 font-black text-[10px] uppercase italic hover:underline">Gỡ bỏ</button>
        </div>`).join('');
}

function deleteCategory(id) { if(confirm("Gỡ loại?")) { categories = categories.filter(c => c.id !== id); localStorage.setItem('myPosCats_v12', JSON.stringify(categories)); renderAdminCategories(); renderPOSMenu(); } }

function addCategory() {
    const name = prompt("Tên loại món:"); if (!name) return;
    categories.push({ id: 'cat_' + Date.now(), name });
    localStorage.setItem('myPosCats_v12', JSON.stringify(categories));
    renderAdminCategories(); renderPOSMenu();
}

function exportHistory() {
    let content = "\ufeffMÃ ĐƠN, NGÀY, KHÁCH HÀNG, SĐT, ĐỊA CHỈ, TỔNG TIỀN\n";
    revenueData.forEach(s => { content += `${s.code}, ${s.date}, ${s.customer}, ${s.phone}, ${s.address}, ${s.total}\n`; });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
    link.download = `BaoCao_SupremePOS.csv`; link.click();
}

// KHỞI CHẠY
setInterval(() => { document.getElementById('clock').innerText = new Date().toLocaleTimeString('vi-VN'); }, 1000);
renderPOSMenu(); renderOrderTabs();