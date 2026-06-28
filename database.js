// =============================================================================
// DATABASE.JS — Alpha Portal · State & Data Management
// =============================================================================

const ADMIN_USERNAME = "alphaadmin";
const ADMIN_PASSWORD = "password123";
const DEFAULT_STUDENT_PASSWORD = "alphastudent12345";
const DEFAULT_TEACHER_PASSWORD = "alphateacher12345";
const DEFAULT_PARENT_PASSWORD  = "alphaperent12345";

let stateDatabase = JSON.parse(localStorage.getItem('alpha_portal_storage')) || {
    students: [],
    teachers: [],
    announcements: [],
    chatMessages: {},
    uploadedMaterials: [],
    assignedHomework: [],
    postedReports: []
};

function saveState() {
    localStorage.setItem('alpha_portal_storage', JSON.stringify(stateDatabase));
}

/* ---- Student helpers ---- */
function db_addStudent(obj)       { stateDatabase.students.push(obj); saveState(); }
function db_deleteStudent(id)     { stateDatabase.students = stateDatabase.students.filter(s => s.id !== id); saveState(); }
function db_getStudent(id)        { return stateDatabase.students.find(s => s.id === id) || null; }
function db_getStudents(g, sec)   { return stateDatabase.students.filter(s => s.grade === g && s.section === sec); }

/* ---- Teacher helpers ---- */
function db_addTeacher(obj)       { stateDatabase.teachers.push(obj); saveState(); }
function db_deleteTeacher(id)     { stateDatabase.teachers = stateDatabase.teachers.filter(t => t.id !== id); saveState(); }
function db_getTeacher(id)        { return stateDatabase.teachers.find(t => t.id === id) || null; }

/* ---- Announcement helpers ---- */
function db_addAnnouncement(obj)  { if (!stateDatabase.announcements) stateDatabase.announcements = []; stateDatabase.announcements.push(obj); saveState(); }

/* ---- Materials helpers ---- */
function db_addMaterial(obj)      { if (!stateDatabase.uploadedMaterials) stateDatabase.uploadedMaterials = []; stateDatabase.uploadedMaterials.push(obj); saveState(); }
function db_getMaterials(g, sec)  { if (!stateDatabase.uploadedMaterials) return []; return stateDatabase.uploadedMaterials.filter(m => m.grade === g && m.section === sec); }

/* ---- Homework helpers ---- */
function db_addHomework(obj)      { if (!stateDatabase.assignedHomework) stateDatabase.assignedHomework = []; stateDatabase.assignedHomework.push(obj); saveState(); }
function db_getHomework(g, sec)   { if (!stateDatabase.assignedHomework) return []; return stateDatabase.assignedHomework.filter(h => h.grade === g && h.section === sec); }

/* ---- Report helpers ---- */
function db_addReport(obj)        { if (!stateDatabase.postedReports) stateDatabase.postedReports = []; stateDatabase.postedReports.push(obj); saveState(); }
function db_getReports(sid)       { if (!stateDatabase.postedReports) return []; return stateDatabase.postedReports.filter(r => r.studentId === sid); }

/* ---- Chat helpers ---- */
function db_addChatMessage(key, msg) {
    if (!stateDatabase.chatMessages) stateDatabase.chatMessages = {};
    if (!stateDatabase.chatMessages[key]) stateDatabase.chatMessages[key] = [];
    stateDatabase.chatMessages[key].push(msg);
    saveState();
}
function db_getMessages(key) {
    if (!stateDatabase.chatMessages) stateDatabase.chatMessages = {};
    return stateDatabase.chatMessages[key] || [];
}