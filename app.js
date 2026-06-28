// =============================================================================
// APP.JS — Alpha Portal · Frontend Logic & DOM Management
// =============================================================================

let currentActiveStudentSession       = null;
let currentActiveTeacherSession       = null;
let currentActiveParentChildSession   = null;
let activeSelectedTeacherId           = null;
let activeSelectedStudentIdForTeacher = null;
let isVoiceRecordingActive            = false;

/* ── Utility ─────────────────────────────────────────────────────────────── */
const el   = id => document.getElementById(id);
const now  = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const today= () => new Date().toLocaleDateString();

function show(id) {
    const e = el(id); if (!e) return;
    // Portal sections (admin/student/teacher/parent) and login need flex
    if (e.classList.contains('portal-root') || e.classList.contains('login-view') ||
        e.classList.contains('chat-tab-panel')) {
        e.style.display = 'flex';
    } else {
        e.style.display = 'block';
    }
}
function hide(id) { const e = el(id); if (e) e.style.display = 'none'; }

/* ── LOGIN / LOGOUT ──────────────────────────────────────────────────────── */
function login() {
    const uid = el('uid').value.trim();
    const pwd = el('pwd').value.trim();
    if (!uid || !pwd) { alert("Please fill out all credential fields."); return; }

    // Admin
    if (uid === ADMIN_USERNAME && pwd === ADMIN_PASSWORD) {
        hide('loginSection'); show('adminSection');
        switchAdminTab('register'); return;
    }

    // Student / Parent lookup
    const student = db_getStudent(uid);
    if (student) {
        if (pwd === DEFAULT_PARENT_PASSWORD) {
            currentActiveParentChildSession = student;
            el('parentChildBadge').innerText = `👪 Child: ${student.name}`;
            hide('loginSection'); show('parentSection');
            switchParentTab('announcements'); return;
        }
        if (student.password === pwd || pwd === DEFAULT_STUDENT_PASSWORD) {
            currentActiveStudentSession = student;
            el('studentProfileNameDisplayBadge').innerText = `🎓 ${student.name}`;
            hide('loginSection'); show('studentSection');
            switchStudentTab('annancements'); return;
        }
        alert("Incorrect password for this student account."); return;
    }

    // Teacher lookup
    const teacher = db_getTeacher(uid);
    if (teacher) {
        if (teacher.password === pwd || pwd === DEFAULT_TEACHER_PASSWORD) {
            currentActiveTeacherSession = teacher;
            el('teacherNameDisplayBadge').innerText = `🍎 ${teacher.name}`;
            hide('loginSection'); show('teacherSection');
            switchTeacherTab('materials'); return;
        }
        alert("Incorrect password for this teacher account."); return;
    }

    alert("Access Denied: No matching portal account found.");
}

function logoutSystem() {
    currentActiveStudentSession = currentActiveTeacherSession =
    currentActiveParentChildSession = activeSelectedTeacherId =
    activeSelectedStudentIdForTeacher = null;
    isVoiceRecordingActive = false;
    el('uid').value = ''; el('pwd').value = '';
    ['adminSection','studentSection','teacherSection','parentSection'].forEach(hide);
    show('loginSection');
}

/* ═══════════════════════════════════════════════════════════════════════════
   ADMIN MODULE
═══════════════════════════════════════════════════════════════════════════ */
function switchAdminTab(tab) {
    ['Register','Student','Teacher','Announcement'].forEach(t => {
        el(`admTabBtn${t}`).classList.remove('active');
        el(`admView${t}`).style.display = 'none';
    });
    const cap = tab.charAt(0).toUpperCase() + tab.slice(1);
    el(`admTabBtn${cap}`).classList.add('active');
    el(`admView${cap}`).style.display = 'block';
    if (tab === 'student')      renderStudentMatrix();
    if (tab === 'teacher')      renderTeacherRoster();
}

function toggleRegFields() {
    const role = el('regRole').value;
    el('studentFormFields').style.display = role === 'student' ? 'block' : 'none';
    el('teacherFormFields').style.display = role === 'teacher' ? 'block' : 'none';
}

function executeRegistration() {
    const role = el('regRole').value;

    if (role === 'student') {
        const name     = el('stdName').value.trim();
        const grade    = el('stdGrade').value;
        const section  = el('stdSection').value;
        const roll     = el('stdRoll').value.trim();
        const house    = el('stdHouse').value;
        const father   = el('stdFather').value.trim();
        const mother   = el('stdMother').value.trim();
        const fContact = el('stdFContact').value.trim();
        const mContact = el('stdMContact').value.trim();
        let   password = el('stdPassword').value.trim() || DEFAULT_STUDENT_PASSWORD;

        if (!name || !roll) { alert("Full Name and Roll Number are mandatory."); return; }

        const id = "ALPHA" + Math.floor(1000 + Math.random() * 9000);
        db_addStudent({ id, name, grade, section, roll, house, father, mother, fContact, mContact, password });
        alert(`Student profile registered!\nUser ID: ${id}\nPassword: ${password}\nParent Password: ${DEFAULT_PARENT_PASSWORD}`);
        ['stdName','stdRoll','stdFather','stdMother','stdFContact','stdMContact'].forEach(i => el(i).value = '');
        el('stdPassword').value = DEFAULT_STUDENT_PASSWORD;

    } else {
        const name    = el('tchName').value.trim();
        const subject = el('tchSubject').value;
        let password  = el('tchPassword').value.trim() || DEFAULT_TEACHER_PASSWORD;

        if (!name) { alert("Teacher name is required."); return; }

        const id = "TEACH" + Math.floor(1000 + Math.random() * 9000);
        db_addTeacher({ id, name, subject, password });
        alert(`Teacher profile registered!\nUser ID: ${id}\nPassword: ${password}`);
        el('tchName').value = '';
        el('tchPassword').value = DEFAULT_TEACHER_PASSWORD;
    }
}

function renderStudentMatrix() {
    const grade   = el('filterGrade').value;
    const section = el('filterSection').value;
    const boxes   = {
        'Red House':   el('houseRedContainer'),
        'Blue House':  el('houseBlueContainer'),
        'Green House': el('houseGreenContainer')
    };
    Object.values(boxes).forEach(b => b.innerHTML = '');
    const counts = { 'Red House': 0, 'Blue House': 0, 'Green House': 0 };

    db_getStudents(grade, section).forEach(s => {
        const div = document.createElement('div');
        div.className = 'student-list-item';
        div.onclick = () => openStudentDetails(s.id);
        div.innerHTML = `<strong>${s.name}</strong> <span style="color:var(--text-muted);font-size:11px;">(Roll: ${s.roll})</span>`;
        if (boxes[s.house]) { boxes[s.house].appendChild(div); counts[s.house]++; }
    });
    Object.keys(boxes).forEach(h => {
        if (counts[h] === 0) boxes[h].innerHTML = '<div class="empty-state">No students assigned</div>';
    });
}

function renderTeacherRoster() {
    const tbody = el('teacherTableBody');
    tbody.innerHTML = '';
    if (!stateDatabase.teachers.length) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:40px 0;">No teachers registered yet.</td></tr>`;
        return;
    }
    stateDatabase.teachers.forEach(t => {
        const tr = document.createElement('tr');
        tr.onclick = () => openTeacherDetails(t.id);
        tr.innerHTML = `<td style="color:var(--gold);font-weight:700;">${t.id}</td>
                        <td style="font-weight:700;">${t.name}</td>
                        <td style="color:var(--text-secondary);">${t.subject}</td>`;
        tbody.appendChild(tr);
    });
}

function openStudentDetails(id) {
    const s = db_getStudent(id); if (!s) return;
    el('modalProfileTitle').innerText = 'Student Identity Profile Card';
    el('modalDynamicFields').innerHTML = `
        <div class="info-row"><span>Alpha Portal User ID</span><span style="color:var(--gold-light);font-weight:700;">${s.id}</span></div>
        <div class="info-row"><span>Full Identity Name</span><span>${s.name}</span></div>
        <div class="info-row"><span>Assigned Grade Level</span><span>${s.grade} (${s.section})</span></div>
        <div class="info-row"><span>Roll Number</span><span># ${s.roll}</span></div>
        <div class="info-row"><span>House Allocation</span><span>${s.house}</span></div>
        <div class="info-row"><span>Father Name</span><span>${s.father || 'N/A'}</span></div>
        <div class="info-row"><span>Father Contact</span><span>${s.fContact || 'N/A'}</span></div>
        <div class="info-row"><span>Mother Name</span><span>${s.mother || 'N/A'}</span></div>
        <div class="info-row"><span>Mother Contact</span><span>${s.mContact || 'N/A'}</span></div>
        <div class="info-row"><span>Portal Password</span><span>${s.password}</span></div>
    `;
    el('modalActionDeleteBtn').onclick = () => {
        if (confirm(`Confirm deletion of profile for ${s.name}?`)) {
            db_deleteStudent(id); closeDetailsModal(); renderStudentMatrix();
        }
    };
    el('detailsModal').style.display = 'flex';
}

function openTeacherDetails(id) {
    const t = db_getTeacher(id); if (!t) return;
    el('modalProfileTitle').innerText = 'Faculty Instructor Profile Card';
    el('modalDynamicFields').innerHTML = `
        <div class="info-row"><span>Alpha Portal User ID</span><span style="color:var(--gold-light);font-weight:700;">${t.id}</span></div>
        <div class="info-row"><span>Full Instructor Name</span><span>${t.name}</span></div>
        <div class="info-row"><span>Academic Department</span><span>${t.subject}</span></div>
        <div class="info-row"><span>Portal Password</span><span>${t.password}</span></div>
    `;
    el('modalActionDeleteBtn').onclick = () => {
        if (confirm(`Delete profile for ${t.name}?`)) {
            db_deleteTeacher(id); closeDetailsModal(); renderTeacherRoster();
        }
    };
    el('detailsModal').style.display = 'flex';
}

function closeDetailsModal() { el('detailsModal').style.display = 'none'; }

function previewImage(event) {
    const preview = el('annImgPreview');
    const file = event.target.files[0];
    if (file) {
        const r = new FileReader();
        r.onload = e => { preview.src = e.target.result; preview.style.display = 'block'; };
        r.readAsDataURL(file);
    } else { preview.src = ''; preview.style.display = 'none'; }
}

function executeAnnouncement() {
    const title = el('annTitle').value.trim();
    const desc  = el('annDesc').value.trim();
    const fi    = el('annImage');
    if (!title || !desc) { alert("Please fill all announcement fields."); return; }
    if (fi.files && fi.files[0]) {
        const r = new FileReader();
        r.onload = e => commitAnn(title, desc, e.target.result);
        r.readAsDataURL(fi.files[0]);
    } else { commitAnn(title, desc, null); }
}

function commitAnn(title, desc, img) {
    db_addAnnouncement({ title, desc, image: img, date: today() });
    alert("Announcement broadcasted to all portals!");
    el('annTitle').value = ''; el('annDesc').value = '';
    el('annImage').value = ''; el('annImgPreview').style.display = 'none';
}

/* ═══════════════════════════════════════════════════════════════════════════
   TEACHER MODULE
═══════════════════════════════════════════════════════════════════════════ */
function switchTeacherTab(tab) {
    ['Materials','Homework','Reports','Chat'].forEach(p => {
        el(`tchTabBtn${p}`).classList.remove('active');
        el(`tchView${p}`).style.display = 'none';
    });
    const cap = tab.charAt(0).toUpperCase() + tab.slice(1);
    el(`tchTabBtn${cap}`).classList.add('active');
    if (tab === 'chat') {
        el(`tchView${cap}`).style.display = 'flex';
        renderTeacherChatList();
    } else {
        el(`tchView${cap}`).style.display = 'block';
    }
    if (tab === 'reports') loadTeacherReportStudentsDropdown();
}

function uploadStudyMaterialAction() {
    const grade   = el('tchMatGrade').value;
    const section = el('tchMatSection').value;
    const title   = el('tchMatTitle').value.trim();
    const fi      = el('tchMatFile');
    if (!title) { alert("Please enter a material title."); return; }
    if (!fi.files || !fi.files[0]) { alert("Please attach a file."); return; }
    const r = new FileReader();
    r.onload = e => {
        db_addMaterial({
            grade, section, title,
            fileName:     fi.files[0].name,
            fileData:     e.target.result,
            uploaderName: currentActiveTeacherSession.name,
            subject:      currentActiveTeacherSession.subject
        });
        alert("Study material published successfully!");
        el('tchMatTitle').value = ''; fi.value = '';
    };
    r.readAsDataURL(fi.files[0]);
}

function uploadHomeworkAction() {
    const text = el('tchHomText').value.trim();
    const img  = el('tchHomImage');
    if (!text) { alert("Please enter task instructions."); return; }
    if (img.files && img.files[0]) {
        const r = new FileReader();
        r.onload = e => commitHomework(text, e.target.result);
        r.readAsDataURL(img.files[0]);
    } else { commitHomework(text, null); }
}

function commitHomework(text, imgData) {
    db_addHomework({
        grade:   el('tchHomGrade').value,
        section: el('tchHomSection').value,
        text, image: imgData,
        subject: currentActiveTeacherSession.subject,
        date:    today()
    });
    alert("Homework published to classroom!");
    el('tchHomText').value = ''; el('tchHomImage').value = '';
}

function loadTeacherReportStudentsDropdown() {
    const grade   = el('tchRepGrade').value;
    const section = el('tchRepSection').value;
    const sel     = el('tchRepStudentSelect');
    sel.innerHTML = '<option value="">-- Choose Student Profile --</option>';
    db_getStudents(grade, section).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id; opt.innerText = `${s.name} (Roll #${s.roll})`;
        sel.appendChild(opt);
    });
}

function uploadReportCardAction() {
    const studentId = el('tchRepStudentSelect').value;
    const term      = el('tchRepTerm').value;
    const fi        = el('tchRepFile');
    if (!studentId) { alert("Please select a student first."); return; }
    if (!fi.files || !fi.files[0]) { alert("Please attach a report card file."); return; }
    const r = new FileReader();
    r.onload = e => {
        db_addReport({ studentId, term, fileName: fi.files[0].name, fileData: e.target.result, date: today() });
        alert("Report card uploaded successfully!"); fi.value = '';
    };
    r.readAsDataURL(fi.files[0]);
}

/* -- Teacher Chat ---------------------------------------------------------- */
function renderTeacherChatList() {
    const c = el('teacherChatStudentsList'); c.innerHTML = '';
    if (!stateDatabase.students.length) {
        c.innerHTML = '<div class="empty-state" style="margin-top:20px;padding:12px;">No students registered yet.</div>'; return;
    }
    stateDatabase.students.forEach(s => {
        const div = document.createElement('div');
        div.className = `chat-contact-card ${activeSelectedStudentIdForTeacher === s.id ? 'active' : ''}`;
        div.onclick = () => selectStudentForTeacherConversation(s.id);
        div.innerHTML = `<div class="c-name">${s.name}</div><div class="c-sub">${s.grade} · ${s.section}</div>`;
        c.appendChild(div);
    });
}

function selectStudentForTeacherConversation(studentId) {
    activeSelectedStudentIdForTeacher = studentId;
    renderTeacherChatList();
    const student = db_getStudent(studentId); if (!student) return;
    const pane = el('teacherChatMessagingPane');
    pane.innerHTML = `
        <div class="chat-active-view">
            <div class="chat-active-header">
                <h4>Channel: ${student.name} [${student.grade}]</h4>
                <span>● Active Session Connection</span>
            </div>
            <div id="teacherChatMessagesBox" class="chat-messages"></div>
            <div class="chat-input-bar">
                <button class="chat-icon-btn" title="Upload Image">
                    🖼️<input type="file" accept="image/*" onchange="handleTeacherChatImageUpload(event)">
                </button>
                <input id="teacherChatConsoleInput" class="chat-text-input" type="text"
                    placeholder="Send response to student..." onkeydown="if(event.key==='Enter') sendTeacherTextMessage()">
                <button class="chat-send-btn" onclick="sendTeacherTextMessage()">Send Response</button>
            </div>
        </div>`;
    renderTeacherMessagesThread();
}

function getTeacherChatKey() { return `${currentActiveTeacherSession.id}-${activeSelectedStudentIdForTeacher}`; }

function renderTeacherMessagesThread() {
    const box = el('teacherChatMessagesBox'); if (!box) return;
    box.innerHTML = '';
    const msgs = db_getMessages(getTeacherChatKey());
    if (!msgs.length) { box.innerHTML = '<div class="empty-state" style="padding-top:30px;">No messages yet. Start the conversation.</div>'; return; }
    msgs.forEach(m => box.appendChild(buildBubble(m, 'teacher')));
    box.scrollTop = box.scrollHeight;
}

function sendTeacherTextMessage() {
    const inp = el('teacherChatConsoleInput');
    const txt = inp.value.trim(); if (!txt) return;
    db_addChatMessage(getTeacherChatKey(), { type: 'text', content: txt, sender: 'teacher', time: now() });
    inp.value = ''; renderTeacherMessagesThread();
}

function handleTeacherChatImageUpload(event) {
    const file = event.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = e => {
        db_addChatMessage(getTeacherChatKey(), { type: 'image', content: e.target.result, sender: 'teacher', time: now() });
        renderTeacherMessagesThread();
    };
    r.readAsDataURL(file);
}

/* ═══════════════════════════════════════════════════════════════════════════
   STUDENT MODULE
═══════════════════════════════════════════════════════════════════════════ */
const studentTabs = {
    annancements: { btn: 'stdTabBtnAnn', view: 'stdViewAnnouncements' },
    chat:         { btn: 'stdTabBtnChat', view: 'stdViewChat' },
    materials:    { btn: 'stdTabBtnMat',  view: 'stdViewMaterials' },
    homework:     { btn: 'stdTabBtnHom',  view: 'stdViewHomework' },
    reports:      { btn: 'stdTabBtnRep',  view: 'stdViewReports' },
    me:           { btn: 'stdTabBtnMe',   view: 'stdViewMe' }
};

function switchStudentTab(tab) {
    Object.keys(studentTabs).forEach(k => {
        el(studentTabs[k].btn).classList.remove('active');
        el(studentTabs[k].view).style.display = 'none';
    });
    el(studentTabs[tab].btn).classList.add('active');
    const view = el(studentTabs[tab].view);
    view.style.display = tab === 'chat' ? 'flex' : 'block';

    if (tab === 'annancements') renderStudentAnnouncementsFeed();
    if (tab === 'chat')         renderStudentChatTeachersDirectory();
    if (tab === 'materials')    renderStudentMaterialsFeed();
    if (tab === 'homework')     renderStudentHomeworkFeed();
    if (tab === 'reports')      renderStudentReportsFeed();
    if (tab === 'me')           renderStudentIdentityDashboardProfile();
}

function renderStudentAnnouncementsFeed() {
    const feed = el('studentAnnouncementsFeed'); feed.innerHTML = '';
    if (!stateDatabase.announcements || !stateDatabase.announcements.length) {
        feed.innerHTML = '<div class="placeholder-box">No campus announcements have been published.</div>'; return;
    }
    [...stateDatabase.announcements].reverse().forEach(a => {
        const card = document.createElement('div'); card.className = 'ann-card';
        card.innerHTML = `<div class="ann-meta"><span>🏫 School Admin Office</span><span>${a.date}</span></div>
                          <h3>${a.title}</h3><p>${a.desc}</p>
                          ${a.image ? `<div class="ann-img-wrap"><img src="${a.image}"></div>` : ''}`;
        feed.appendChild(card);
    });
}

function renderStudentMaterialsFeed() {
    const box = el('studentMaterialsFeedBox'); box.innerHTML = '';
    const s = currentActiveStudentSession;
    const list = db_getMaterials(s.grade, s.section);
    if (!list.length) { box.innerHTML = '<div class="placeholder-box">No study materials uploaded yet.</div>'; return; }
    list.forEach(m => {
        const div = document.createElement('div'); div.className = 'resource-item';
        div.innerHTML = `<div><h4>📚 ${m.title}</h4><p>Instructor: ${m.uploaderName} [${m.subject}] — File: ${m.fileName}</p></div>
                         <a class="download-link" href="${m.fileData}" download="${m.fileName}">📥 Get Resource File</a>`;
        box.appendChild(div);
    });
}

function renderStudentHomeworkFeed() {
    const box = el('studentHomeworkFeedBox'); box.innerHTML = '';
    const s = currentActiveStudentSession;
    const list = db_getHomework(s.grade, s.section);
    if (!list.length) { box.innerHTML = '<div class="placeholder-box">All clear! No active homework tasks found.</div>'; return; }
    list.forEach(h => {
        const card = document.createElement('div'); card.className = 'ann-card'; card.style.marginBottom = '16px';
        card.innerHTML = `<div class="ann-meta"><span>✏️ Assignment: [${h.subject}]</span><span>${h.date}</span></div>
                          <p style="font-size:15px;margin-top:8px;">${h.text}</p>
                          ${h.image ? `<div class="ann-img-wrap"><img src="${h.image}"></div>` : ''}`;
        box.appendChild(card);
    });
}

function renderStudentReportsFeed() {
    const box = el('studentReportsFeedBox'); box.innerHTML = '';
    const records = db_getReports(currentActiveStudentSession.id);
    if (!records.length) { box.innerHTML = '<div class="placeholder-box">No report cards uploaded yet.</div>'; return; }
    records.forEach(rep => {
        const div = document.createElement('div'); div.className = 'resource-item';
        div.innerHTML = `<div><h4>📊 Term Report Card: [${rep.term}]</h4><p>Date: ${rep.date} — File: ${rep.fileName}</p></div>
                         <a class="download-link" href="${rep.fileData}" download="${rep.fileName}">📂 Download Report Card</a>`;
        box.appendChild(div);
    });
}

function renderStudentIdentityDashboardProfile() {
    const box = el('studentMyProfileCardDetails'); const s = currentActiveStudentSession; if (!s) return;
    box.innerHTML = `
        <div class="info-row"><span>Alpha Portal Student ID</span><span style="color:var(--gold-light);font-weight:700;">${s.id}</span></div>
        <div class="info-row"><span>Full Identity Name</span><span>${s.name}</span></div>
        <div class="info-row"><span>Academic Stream</span><span>${s.grade} — ${s.section}</span></div>
        <div class="info-row"><span>Roll Number</span><span># ${s.roll}</span></div>
        <div class="info-row"><span>House Team</span><span>${s.house}</span></div>
        <div class="info-row"><span>Father's Full Name</span><span>${s.father || 'N/A'}</span></div>
        <div class="info-row"><span>Father's Contact</span><span>${s.fContact || 'N/A'}</span></div>
        <div class="info-row"><span>Mother's Full Name</span><span>${s.mother || 'N/A'}</span></div>
        <div class="info-row"><span>Mother's Contact</span><span>${s.mContact || 'N/A'}</span></div>
    `;
}

/* -- Student Chat ---------------------------------------------------------- */
function renderStudentChatTeachersDirectory() {
    const c = el('chatTeachersList'); c.innerHTML = '';
    if (!stateDatabase.teachers || !stateDatabase.teachers.length) {
        c.innerHTML = '<div class="empty-state" style="margin-top:20px;padding:12px;">No registered teachers found.</div>'; return;
    }
    stateDatabase.teachers.forEach(t => {
        const div = document.createElement('div');
        div.className = `chat-contact-card ${activeSelectedTeacherId === t.id ? 'active' : ''}`;
        div.onclick = () => selectTeacherForStudentConversation(t.id);
        div.innerHTML = `<div class="c-name">${t.name}</div><div class="c-sub">${t.subject} Department</div>`;
        c.appendChild(div);
    });
}

function selectTeacherForStudentConversation(teacherId) {
    activeSelectedTeacherId = teacherId;
    renderStudentChatTeachersDirectory();
    const teacher = db_getTeacher(teacherId); if (!teacher) return;
    const pane = el('chatMessagingPane');
    pane.innerHTML = `
        <div class="chat-active-view">
            <div class="chat-active-header">
                <h4>${teacher.name} — [${teacher.subject}]</h4>
                <span>● Connected Live</span>
            </div>
            <div id="chatMessagesBox" class="chat-messages"></div>
            <div class="chat-input-bar">
                <button class="chat-icon-btn" title="Upload Image Asset">
                    🖼️<input type="file" accept="image/*" onchange="handleStudentChatImageUpload(event)">
                </button>
                <button id="chatMicBtn" class="chat-icon-btn" onclick="toggleStudentVoiceRecordingSim()" title="Record Audio">🎤</button>
                <input id="chatConsoleInput" class="chat-text-input" type="text"
                    placeholder="Type message..." onkeydown="if(event.key==='Enter') sendStudentTextMessage()">
                <button class="chat-send-btn" onclick="sendStudentTextMessage()">Send</button>
            </div>
        </div>`;
    renderStudentMessagesThread();
}

function getStudentChatKey() { return `${activeSelectedTeacherId}-${currentActiveStudentSession.id}`; }

function renderStudentMessagesThread() {
    const box = el('chatMessagesBox'); if (!box) return;
    box.innerHTML = '';
    const msgs = db_getMessages(getStudentChatKey());
    if (!msgs.length) { box.innerHTML = '<div class="empty-state" style="padding-top:30px;">Conversation channel opened safely.</div>'; return; }
    msgs.forEach(m => box.appendChild(buildBubble(m, 'student')));
    box.scrollTop = box.scrollHeight;
}

function sendStudentTextMessage() {
    const inp = el('chatConsoleInput'); const txt = inp.value.trim(); if (!txt) return;
    db_addChatMessage(getStudentChatKey(), { type: 'text', content: txt, sender: 'student', time: now() });
    inp.value = ''; renderStudentMessagesThread();
}

function handleStudentChatImageUpload(event) {
    const file = event.target.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = e => {
        db_addChatMessage(getStudentChatKey(), { type: 'image', content: e.target.result, sender: 'student', time: now() });
        renderStudentMessagesThread();
    };
    r.readAsDataURL(file);
}

function toggleStudentVoiceRecordingSim() {
    const btn = el('chatMicBtn');
    if (!isVoiceRecordingActive) {
        isVoiceRecordingActive = true;
        btn.classList.add('voice-active'); btn.textContent = '🛑';
    } else {
        isVoiceRecordingActive = false;
        btn.classList.remove('voice-active'); btn.textContent = '🎤';
        db_addChatMessage(getStudentChatKey(), { type: 'voice', content: 'Voice Note (0:08)', sender: 'student', time: now() });
        renderStudentMessagesThread();
    }
}

/* -- Shared bubble builder ------------------------------------------------- */
function buildBubble(msg, myRole) {
    const row = document.createElement('div');
    row.className = `msg-row ${msg.sender === myRole ? 'sent' : 'recv'}`;
    let inner = '';
    if (msg.type === 'text')  inner = `<div>${msg.content}</div>`;
    else if (msg.type === 'image') inner = `<img class="bubble-img" src="${msg.content}">`;
    else if (msg.type === 'voice') inner = `
        <div class="voice-row">
            <span class="voice-icon">🔊</span>
            <div class="voice-bar"><div class="voice-fill"></div></div>
            <span style="font-size:11px;">${msg.content}</span>
        </div>`;
    row.innerHTML = `<div class="bubble">${inner}<span class="bubble-time">${msg.time}</span></div>`;
    return row;
}

/* ═══════════════════════════════════════════════════════════════════════════
   PARENT MODULE
═══════════════════════════════════════════════════════════════════════════ */
function switchParentTab(tab) {
    el('prnTabBtnAnn').classList.remove('active');
    el('prnTabBtnMarks').classList.remove('active');
    el('prnViewAnnouncements').style.display = 'none';
    el('prnViewMarks').style.display = 'none';

    if (tab === 'announcements') {
        el('prnTabBtnAnn').classList.add('active');
        el('prnViewAnnouncements').style.display = 'block';
        renderParentAnnouncementsFeed();
    } else if (tab === 'marks') {
        el('prnTabBtnMarks').classList.add('active');
        el('prnViewMarks').style.display = 'block';
        renderParentMarkSheetsFeed();
    }
}

function renderParentAnnouncementsFeed() {
    const feed = el('parentAnnouncementsFeed'); feed.innerHTML = '';
    if (!stateDatabase.announcements || !stateDatabase.announcements.length) {
        feed.innerHTML = '<div class="placeholder-box">No campus announcements published yet.</div>'; return;
    }
    [...stateDatabase.announcements].reverse().forEach(a => {
        const card = document.createElement('div'); card.className = 'ann-card';
        card.innerHTML = `<div class="ann-meta"><span>🏫 Campus Administration Notice</span><span>${a.date}</span></div>
                          <h3>${a.title}</h3><p>${a.desc}</p>
                          ${a.image ? `<div class="ann-img-wrap"><img src="${a.image}"></div>` : ''}`;
        feed.appendChild(card);
    });
}

function renderParentMarkSheetsFeed() {
    const box = el('parentMarksFeedBox'); box.innerHTML = '';
    const child = currentActiveParentChildSession;
    const records = db_getReports(child.id);
    if (!records.length) {
        box.innerHTML = `<div class="placeholder-box">No evaluation sheets have been uploaded for ${child.name} yet.</div>`; return;
    }
    records.forEach(rep => {
        const div = document.createElement('div'); div.className = 'resource-item';
        div.innerHTML = `<div><h4>📊 Performance Sheet — [${rep.term}]</h4><p>Student: ${child.name} — Date: ${rep.date}</p></div>
                         <a class="download-link" href="${rep.fileData}" download="${rep.fileName}">📥 Download Evaluation Document</a>`;
        box.appendChild(div);
    });
}