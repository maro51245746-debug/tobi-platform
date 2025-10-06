// scripts.js
const API_BASE = 'http://localhost:3000';
const OWNER_SIGNATURE = 'TB9';
const OWNER_WHATSAPP = '201142328699';
const DEFAULT_AVATAR = 'https://i.imgur.com/6YV4w1k.png';

/* LocalStorage Helpers */
function saveUsers(users) { localStorage.setItem('tobi_users', JSON.stringify(users || [])); }
function loadUsers() { return JSON.parse(localStorage.getItem('tobi_users') || '[]'); }
function saveCurrent(phone) { localStorage.setItem('tobi_current', phone || ''); }
function loadCurrent() { return localStorage.getItem('tobi_current') || ''; }
function saveLocalPayments(payments) { localStorage.setItem('tobi_payments', JSON.stringify(payments || [])); }
function loadLocalPayments() { return JSON.parse(localStorage.getItem('tobi_payments') || '[]'); }
function saveResults(results) { localStorage.setItem('tobi_results', JSON.stringify(results || {})); }
function loadResults() { return JSON.parse(localStorage.getItem('tobi_results') || '{}'); }

/* AUTH */
function showRegister() {
    document.getElementById('loginCard').style.display = 'none';
    document.getElementById('registerCard').style.display = 'block';
}
function showLogin() {
    document.getElementById('registerCard').style.display = 'none';
    document.getElementById('loginCard').style.display = 'block';
}
async function doRegister() {
    const name = document.getElementById('regName').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const pass = document.getElementById('regPass').value;
    const gender = document.getElementById('regGender').value;
    const cls = document.getElementById('regClass').value;
    const avatarFile = document.getElementById('regAvatar').files[0];
    if (!name || !phone || !pass) return alert('اكتب الاسم ورقم الموبايل وكلمة السر');
    let avatarData = '';
    if (avatarFile) avatarData = await fileToDataURL(avatarFile);
    const users = loadUsers();
    if (users.find(u => u.phone === phone)) return alert('الحساب ده مسجل قبل كده');
    users.push({ name, phone, pass, gender, cls, avatar: avatarData || '', createdAt: Date.now() });
    saveUsers(users);
    alert('تم إنشاء الحساب! سجّل الدخول دلوقتي');
    showLogin();
    document.getElementById('loginPhone').value = phone;
    document.getElementById('loginPass').value = pass;
}
async function doLogin() {
    const phone = document.getElementById('loginPhone').value.trim();
    const pass = document.getElementById('loginPass').value;
    if (!phone || !pass) return alert('اكتب رقم ومفتاح الدخول');
    const users = loadUsers();
    const user = users.find(u => u.phone === phone && u.pass === pass);
    if (!user) return alert('مفيش حساب بالمعلومات دي');
    saveCurrent(phone);
    showAppForUser(user);
}
function doLogout() {
    saveCurrent('');
    window.location.href = 'index.html';
}
function fileToDataURL(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
    });
}
function showAppForUser(user) {
    document.getElementById('authArea').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    document.getElementById('app').removeAttribute('aria-hidden');
    const avatarImg = user.avatar || DEFAULT_AVATAR;
    document.getElementById('topAvatar').querySelector('img').src = avatarImg;
    document.getElementById('welcome').textContent = `أهلاً، ${user.name}`;
    if (document.getElementById('examArea')) renderExam();
    if (document.getElementById('leadersList')) renderLeaders();
    if (document.getElementById('localPayments')) refreshPaymentsList();
}

/* Auto Login */
(function tryAutoLogin() {
    const currentPhone = loadCurrent();
    if (currentPhone) {
        const users = loadUsers();
        const u = users.find(x => x.phone === currentPhone);
        if (u) showAppForUser(u);
        else saveCurrent('');
    }
})();

/* Exam */
const questions = [
    { q: 'ايه رمز الماء؟', options: ['H2O', 'CO2', 'O2', 'NaCl'], answer: 0 },
    { q: 'عدد الالكترونات في ذرة الكربون؟', options: ['6', '4', '12', '8'], answer: 0 },
    { q: 'درجة غليان الماء تقريبا؟', options: ['100°C', '0°C', '50°C', '200°C'], answer: 0 },
    { q: 'الرمز الكيميائي للصوديوم؟', options: ['Na', 'S', 'Si', 'K'], answer: 0 },
    { q: 'ايه اسم المركب HCl؟', options: ['حمض الهيدروكلوريك', 'ماء', 'هيليوم', 'صوديوم كلورايد'], answer: 0 }
];
function renderExam() {
    const examArea = document.getElementById('examArea');
    if (!examArea) return;
    examArea.innerHTML = '';
    questions.forEach((qq, idx) => {
        const qDiv = document.createElement('div');
        qDiv.className = 'q';
        const title = document.createElement('div');
        title.innerHTML = `<strong>${idx + 1}. ${qq.q}</strong>`;
        qDiv.appendChild(title);
        const opts = document.createElement('div');
        opts.className = 'exam-qa';
        qq.options.forEach((opt, i) => {
            const o = document.createElement('div');
            o.className = 'option';
            o.textContent = opt;
            o.dataset.q = idx;
            o.dataset.opt = i;
            o.onclick = () => {
                Array.from(opts.querySelectorAll('.option')).forEach(x => x.classList.remove('selected'));
                o.classList.add('selected');
            };
            opts.appendChild(o);
        });
        qDiv.appendChild(opts);
        examArea.appendChild(qDiv);
    });
}
function submitExam() {
    const currentPhone = loadCurrent();
    if (!currentPhone) return alert('سجل دخول الاول يا بطل');
    const users = loadUsers();
    const user = users.find(u => u.phone === currentPhone);
    if (!user) return alert('حصل خطأ: المستخدم مش موجود');
    let score = 0;
    questions.forEach((qq, idx) => {
        const selected = document.querySelector(`.option[data-q="${idx}"].selected`);
        if (selected) {
            const chosen = parseInt(selected.dataset.opt, 10);
            if (chosen === qq.answer) score++;
        }
    });
    const total = questions.length;
    const percent = Math.round((score / total) * 100);
    const results = loadResults();
    if (!results[currentPhone]) results[currentPhone] = [];
    const now = new Date();
    const record = { score, total, percent, ts: now.getTime(), date: now.toISOString() };
    results[currentPhone].push(record);
    saveResults(results);
    const payments = loadLocalPayments();
    payments.push({ type: 'exam', phone: currentPhone, name: user.name, score, total, percent, ts: now.getTime() });
    saveLocalPayments(payments);
    const r = document.getElementById('examResult');
    r.style.display = 'block';
    r.innerHTML = `<div style="background: linear-gradient(90deg, rgba(139, 92, 246, 0.06), rgba(59, 130, 246, 0.03)); padding: 12px; border-radius: 8px; color: #fff">
        <strong>درجتك: ${score}/${total} — ${percent}%</strong><br>
        <small class="muted">تم حفظ النتيجة في حسابك</small>
    </div>`;
    renderLeaders();
}

/* Leaders */
function renderLeaders() {
    const users = loadUsers();
    const results = loadResults();
    const list = users.map(u => {
        const r = results[u.phone] || [];
        const best = r.length ? r.reduce((a, b) => a.percent > b.percent ? a : b) : null;
        return { phone: u.phone, name: u.name, avatar: u.avatar || DEFAULT_AVATAR, bestPercent: best ? best.percent : 0, bestScore: best ? best.score : 0 };
    });
    list.sort((a, b) => b.bestPercent - a.bestPercent);
    const top3 = list.slice(0, 3);
    const container = document.getElementById('leadersList');
    if (!container) return;
    container.innerHTML = '';
    if (top3.length === 0) container.innerHTML = '<div class="muted">مفيش لسه درجات مسجلة</div>';
    top3.forEach((p, idx) => {
        const div = document.createElement('div');
        div.className = 'leaderboard';
        div.innerHTML = `<div class="item">
            <div class="leader-pic"><img src="${p.avatar || DEFAULT_AVATAR}" alt=""></div>
            <div style="flex: 1">
                <div style="font-weight: 800">${idx + 1}. ${p.name}</div>
                <div class="muted">${p.bestPercent}% — الدرجات الأعلى: ${p.bestScore}</div>
            </div>
        </div>`;
        container.appendChild(div);
    });
}

/* Payment */
function openPaymentPopup() { document.getElementById('paymentOverlay').style.display = 'flex'; }
function closePayment() { document.getElementById('paymentOverlay').style.display = 'none'; }
function generateCode(section, payerPhone) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const timestamp = `${dd}${mm}${yyyy}-${hh}${min}`;
    const cleanedPhone = (payerPhone || '').replace(/\s+/g, '');
    const code = `${section}-${rand}-${OWNER_SIGNATURE}-${timestamp}-${cleanedPhone}`;
    return { code, timestamp, rand };
}
async function submitPayment() {
    const section = document.getElementById('paySection').value;
    const payMethod = document.getElementById('payMethodSelect').value;
    const payerPhone = document.getElementById('payPayer').value.trim();
    const amount = document.getElementById('payAmount').value;
    const fileInput = document.getElementById('payScreenshot');
    if (!payerPhone || payerPhone.length < 6) return alert('اكتب رقم اللي حول صح');
    if (!fileInput.files || fileInput.files.length === 0) return alert('ارفع صورة الإيصال الاول');
    const fd = new FormData();
    fd.append('section', section);
    fd.append('payMethod', payMethod);
    fd.append('payerPhone', payerPhone);
    fd.append('amount', amount);
    fd.append('screenshot', fileInput.files[0]);
    try {
        const btn = document.querySelector('#paymentOverlay .btn-primary');
        btn.disabled = true;
        btn.textContent = 'جاري الرفع...';
        const res = await fetch(API_BASE + '/api/confirm-payment', { method: 'POST', body: fd });
        btn.disabled = false;
        btn.textContent = 'ارسال الإيصال وتوليد الكود';
        if (!res.ok) throw new Error('server error');
        const data = await res.json();
        document.getElementById('payCode').textContent = data.code;
        document.getElementById('payMeta').textContent = `${data.message || ''} • الملف: ${data.file || 'محفوظ'}`;
        document.getElementById('payResult').style.display = 'block';
        const payments = loadLocalPayments();
        payments.push({ section, payMethod, payerPhone, amount, code: data.code, file: data.file || '', ts: Date.now(), server: true });
        saveLocalPayments(payments);
        refreshPaymentsList();
        document.getElementById('payWaBtn').setAttribute('data-link', data.whatsappLink || `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent('كود: ' + data.code)}`);
        alert('تم رفع الايصال وتوليد الكود — ابعت الكود للمدرس في الواتس لتأكيد الحجز.');
    } catch (e) {
        console.warn('Upload failed, saving locally', e);
        const { code, timestamp } = generateCode(section, payerPhone);
        const payments = loadLocalPayments();
        const file = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = () => {
            const dataURL = reader.result;
            payments.push({ section, payMethod, payerPhone, amount, code, file: dataURL, ts: Date.now(), server: false });
            saveLocalPayments(payments);
            refreshPaymentsList();
            document.getElementById('payCode').textContent = code;
            document.getElementById('payMeta').textContent = `محفوظ محلياً • ${formatNiceTimestamp(timestamp)}`;
            document.getElementById('payResult').style.display = 'block';
            document.getElementById('payWaBtn').setAttribute('data-link', `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent('كود الحجز: ' + code)}`);
            alert('السيرفر مش متاح — الايصال اتحفظ محلياً. ابعت الكود على واتساب للمدرس لتأكيد الحجز.');
        };
        reader.readAsDataURL(file);
    }
}
function copyPayCode() {
    const code = document.getElementById('payCode').textContent || '';
    if (!code) return;
    navigator.clipboard?.writeText(code).then(() => alert('انسخت الكود'));
}
function openPayWhatsApp() {
    const a = document.getElementById('payWaBtn').getAttribute('data-link');
    if (a) window.open(a, '_blank');
    else alert('مفيش رابط واتساب متاح دلوقتي');
}
function refreshPaymentsList() {
    const list = loadLocalPayments();
    const el = document.getElementById('localPayments');
    if (!el || !list || list.length === 0) { if (el) el.textContent = 'لا توجد دفعات حتى الآن'; return; }
    el.innerHTML = '';
    list.slice().reverse().forEach(p => {
        const d = document.createElement('div');
        d.style.padding = '8px';
        d.style.borderRadius = '8px';
        d.style.marginBottom = '8px';
        d.style.background = 'rgba(255, 255, 255, 0.02)';
        d.innerHTML = `<strong>${p.code || (p.section + ' - دفع')}</strong> — ${p.payMethod || p.type || ''} • ${p.amount || ''} جنيه • <small class="muted">${p.server ? 'مخزن على السيرفر' : 'محلي'}</small>`;
        el.appendChild(d);
    });
}
function formatNiceTimestamp(ts) {
    try {
        const [dPart, hm] = ts.split('-');
        const dd = dPart.slice(0, 2), mm = dPart.slice(2, 4), yyyy = dPart.slice(4, 8);
        const hh = hm.slice(0, 2), min = hm.slice(2, 4);
        return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
    } catch (e) { return ts; }
}
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePayment();
});
if (document.getElementById('fixedReceiver')) document.getElementById('fixedReceiver').textContent = '01024958583';