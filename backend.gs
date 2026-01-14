
// --- KONFIGURASI ---
const SHEET_ID = '1Uma73lPizAR8EPmpQh-T-MPXJD4p_t3MT7p5TegAYXs'; 
const DRIVE_FOLDER_ID = '1g29dxIByW9SzPkUggTViSeb28ZnCC6Sq';

// --- SENARAI ADMIN ---
// Masukkan email admin di sini. Huruf besar/kecil tidak memberi kesan (akan dinormalisasi).
const ADMIN_EMAILS = [
  'g-59129199@moe-dl.edu.my', 
  'g-24129206@moe-dl.edu.my'
];

// --- NAMA SHEET ---
const S_USERS = '1_Users';       
const S_COVER = '2_Cover';       
const S_BIO = '3_Biodata';       
const S_ORG = '4_Organisasi';    
const S_SKILLS = '5_Kemahiran';  
const S_CLOSE = '6_Penutup';     
const S_SCHED = 'List_Jadual';   
const S_ACHIEVE = 'List_Pencapaian'; 
const S_LOGS = 'List_Logs';
const S_TEACHER = '7_Profil_Pegawai'; // New Sheet

// --- HEADERS DEFINITION ---
const HEADERS = {
  [S_USERS]:   ['Email', 'IC / Kata Laluan', 'Nama Penuh', 'Kelas', 'Peranan'],
  [S_COVER]:   ['Email (Ref)', 'Nama Sekolah', 'No. Keahlian', 'Tahun'],
  [S_BIO]:     ['Email (Ref)', 'Tarikh Lahir', 'Alamat', 'No. Tel', 'Penjaga', 'Guru Penasihat', 'Gambar Profil'],
  [S_ORG]:     ['Email (Ref)', 'Pengetua', 'Guru Penasihat', 'Pengerusi', 'Setiausaha', 'Bendahari', 'AJK'],
  [S_SKILLS]:  ['Email (Ref)', 'Skills JSON', 'Catatan'],
  [S_CLOSE]:   ['Email (Ref)', 'Rumusan Murid', 'Ulasan Guru', 'Tandatangan Guru'], 
  [S_SCHED]:   ['Email (Ref)', 'ID', 'Tarikh', 'Aktiviti', 'Tempat'],
  [S_ACHIEVE]: ['Email (Ref)', 'ID', 'Nama Penyertaan', 'Peringkat', 'Pencapaian'],
  [S_LOGS]:    ['Email (Ref)', 'Log ID', 'Tarikh', 'Masa', 'Tempat', 'Jenis', 'Objektif', 'Aktiviti', 'Refleksi', 'Hadir', 'Img1', 'Img2', 'Ulasan Guru', 'Tandatangan Guru'],
  [S_TEACHER]: ['Email (Ref)', 'Gambar Profil', 'Nama Penuh', 'No. KP', 'Tarikh Lahir', 'Alamat', 'No. Tel', 'Jawatan KRS', 'Pangkat KRS', 'No. Tauliah', 'Sekolah', 'Daerah / Negeri', 'Kelulusan Tertinggi', 'Opsyen / Bidang', 'Kursus Asas', 'Kursus Lanjutan', 'Maklumat Kursus', 'Pengalaman Aktiviti', 'Jawatan & Sumbangan']
};

function doGet(e) { return ContentService.createTextOutput("Backend KRS Berfungsi."); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000); 

  try {
    const params = JSON.parse(e.postData.contents);
    const action = params.action;
    let result;

    if (action === 'register') result = registerUser(params.data);
    else if (action === 'login') result = loginUser(params.data);
    else if (action === 'saveData') result = saveData(params.data);
    else if (action === 'uploadImage') result = uploadImageToDrive(params.data);
    else if (action === 'getTeacherStudents') result = getTeacherStudents(params.data);
    else if (action === 'getTeacherList') result = getTeacherList();
    else if (action === 'getStudentData') result = getStudentData(params.data);
    else if (action === 'saveTeacherReview') result = saveTeacherReview(params.data);
    else if (action === 'saveLogReview') result = saveLogReview(params.data);
    else if (action === 'getTeacherProfile') result = getTeacherProfile(params.data); 
    else if (action === 'saveTeacherProfile') result = saveTeacherProfile(params.data);
    else if (action === 'getAdminData') result = getAdminData(); // NEW
    else result = { status: 'error', message: 'Action tidak sah' };
    
    return createJSONOutput(result);
  } catch (error) {
    return createJSONOutput({ status: 'error', message: error.toString() });
  } finally {
    lock.releaseLock();
  }
}

// --- ADMIN FUNCTIONS ---

function getAdminData() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  // 1. Get All Students
  const usersRows = getSheet(ss, S_USERS).getDataRange().getValues();
  const bioRows = getSheet(ss, S_BIO).getDataRange().getValues();
  
  const createMap = (sheetName) => {
    const map = {};
    const rows = getSheet(ss, sheetName).getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const e = String(rows[i][0]).toLowerCase();
      if (!map[e]) map[e] = [];
      map[e].push(rows[i]);
    }
    return map;
  };

  const bioMap = {};
  for(let i=1; i<bioRows.length; i++) bioMap[String(bioRows[i][0]).toLowerCase()] = bioRows[i];

  const coverMap = createMap(S_COVER);
  const orgMap = createMap(S_ORG);
  const schedMap = createMap(S_SCHED);
  const logsMap = createMap(S_LOGS);
  const closeMap = createMap(S_CLOSE);

  const students = [];
  const teachers = []; // To store simple teacher data for list

  for (let i = 1; i < usersRows.length; i++) {
    const uEmail = String(usersRows[i][0]).toLowerCase();
    const role = String(usersRows[i][4] || 'murid').toLowerCase();

    if (role === 'murid') {
       const bioRow = bioMap[uEmail];
       const isBioComplete = (bioRow && bioRow[1] && bioRow[6]) ? 1 : 0;
       
       const logs = logsMap[uEmail] || [];
       const logCount = logs.length;
       const coverRow = (coverMap[uEmail] || [])[0];
       const sec1 = (coverRow && coverRow[1]) ? 1 : 0;
       const sec2 = isBioComplete;
       const orgRow = (orgMap[uEmail] || [])[0];
       const sec6 = (orgRow && orgRow[1]) ? 1 : 0;
       const sec8 = (schedMap[uEmail] && schedMap[uEmail].length > 0) ? 1 : 0;
       const sec9 = logCount > 0 ? 1 : 0;
       const closeRow = (closeMap[uEmail] || [])[0]; // [Email, Rumusan, Ulasan, Sign]
       const sec12 = (closeRow && closeRow[1]) ? 1 : 0;
       
       // Calculate isReviewed: True if Teacher Signature (col index 3 in data array, col 4 in sheet) exists
       const isReviewed = (closeRow && closeRow[3]) ? true : false;

       const totalRequired = 6;
       const completedRequired = sec1 + sec2 + sec6 + sec8 + sec9 + sec12;
       const completeness = Math.round((completedRequired / totalRequired) * 100);

       students.push({
         email: usersRows[i][0],
         ic: usersRows[i][1],
         name: usersRows[i][2],
         form: usersRows[i][3],
         teacher: bioRow ? bioRow[5] : '', // Guru Penasihat
         logCount: logCount,
         completeness: completeness,
         isReviewed: isReviewed
       });
    }
  }

  // 2. Get Teacher Profiles and Calculate Stats
  const teacherSheet = getSheet(ss, S_TEACHER);
  const tRows = teacherSheet.getDataRange().getValues();
  const teacherProfiles = [];
  
  for (let i = 1; i < tRows.length; i++) {
      const row = tRows[i];
      // Calculate profile completeness (19 columns total)
      // Ignore Email(0) and Name(2) as they are auto-filled usually
      // Check crucial fields: Image(1), IC(3), Phone(6), Rank(8), School(10)
      // Total fields to check for stats: 18 (excluding index 0)
      let filledCount = 0;
      let checkCount = 0;
      for (let j = 1; j < row.length; j++) {
          if (row[j] && String(row[j]).trim() !== "") filledCount++;
          checkCount++;
      }
      const completeness = Math.round((filledCount / checkCount) * 100);

      teacherProfiles.push({
          email: row[0],
          name: row[2],
          rank: row[8],
          school: row[10],
          profileCompleteness: completeness
      });
  }

  return { 
      status: 'success', 
      data: { 
          students: students, 
          teachers: teacherProfiles
      } 
  };
}


// --- EXISTING FUNCTIONS ---

function getTeacherProfile(data) {
  if (!data.email) return { status: 'error', message: 'Email diperlukan' };
  
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = getSheet(ss, S_TEACHER);
  const rows = sheet.getDataRange().getValues();
  
  let profile = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(data.email).toLowerCase()) {
      const r = rows[i];
      profile = {
        email: r[0],
        profileImage: r[1] || "",
        name: r[2] || "",
        ic: r[3] || "",
        dob: formatDate(r[4]),
        address: r[5] || "",
        phone: r[6] || "",
        positionKRS: r[7] || "",
        rankKRS: r[8] || "",
        commissionNo: r[9] || "",
        school: r[10] || "",
        districtState: r[11] || "",
        highestEdu: r[12] || "",
        option: r[13] || "",
        basicCourse: r[14] || "",
        advCourse: r[15] || "",
        courseDetails: r[16] || "",
        experience: r[17] || "",
        heldPositions: "", 
        contributions: r[18] || ""
      };
      break;
    }
  }
  
  if (!profile) return { status: 'empty', message: 'Profil belum wujud' };
  return { status: 'success', data: profile };
}

function saveTeacherProfile(data) {
  if (!data.email) return { status: 'error', message: 'Email diperlukan' };
  
  const ss = SpreadsheetApp.openById(SHEET_ID);
  
  const rowData = [
    data.email,
    data.profileImage,
    data.name,
    data.ic,
    data.dob,
    data.address,
    data.phone,
    data.positionKRS,
    data.rankKRS,
    data.commissionNo,
    data.school,
    data.districtState,
    data.highestEdu,
    data.option,
    data.basicCourse,
    data.advCourse,
    data.courseDetails,
    data.experience,
    data.contributions 
  ];

  updateSheetRow(ss, S_TEACHER, data.email, rowData);
  return { status: 'success', message: 'Profil pegawai disimpan.' };
}

function registerUser(data) {
  if (!data.email || !data.ic) return { status: 'error', message: 'Email dan No. KP/Kata Laluan diperlukan.' };
  
  // Validasi domain emel
  if (!String(data.email).toLowerCase().endsWith('@moe-dl.edu.my')) {
    return { status: 'error', message: 'Pendaftaran gagal: Hanya emel rasmi (@moe-dl.edu.my) dibenarkan.' };
  }

  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheetUsers = getSheet(ss, S_USERS);
  const users = sheetUsers.getDataRange().getValues();
  
  for (let i = 1; i < users.length; i++) {
    if (String(users[i][0]).toLowerCase() === String(data.email).toLowerCase()) {
      return { status: 'error', message: 'Email ini telah didaftarkan.' };
    }
    // Jika ia murid, check IC duplicate. Jika guru, ia adalah password, duplicate dibenarkan.
    if ((!data.role || data.role === 'murid') && String(users[i][1]) === String(data.ic)) {
      return { status: 'error', message: 'No. KP ini telah didaftarkan.' };
    }
  }

  const year = new Date().getFullYear();
  let role = data.role || 'murid';

  // --- ADMIN CHECK ---
  if (ADMIN_EMAILS.includes(String(data.email).toLowerCase())) {
    role = 'admin';
  }

  // 1. Tambah ke sheet Users (Col 2 simpan IC murid atau Kata Laluan guru)
  sheetUsers.appendRow([data.email, data.ic, data.name, data.form || '-', role]);
  
  // 2. Inisialisasi Data berdasarkan Role
  if (role === 'murid') {
    const memberId = generateNextMemberId(ss, year);
    const email = data.email;
    updateSheetRow(ss, S_COVER, email, [email, '', memberId, year]);
    updateSheetRow(ss, S_BIO, email, [email, '', '', '', '', '', '']);
    updateSheetRow(ss, S_ORG, email, [email, '', '', '', '', '', '']);
    updateSheetRow(ss, S_SKILLS, email, [email, '{}', '']);
    updateSheetRow(ss, S_CLOSE, email, [email, '', '', '']);
    return { status: 'success', message: 'Pendaftaran Kadet berjaya! Sila log masuk.' };
  } else {
    // UNTUK GURU & ADMIN: Create row di S_TEACHER secara automatik
    // data.ic adalah KATA LALUAN, jadi JANGAN simpan dalam column IC di sheet Profile Pegawai.
    const email = data.email;
    const teacherData = new Array(19).fill("");
    teacherData[0] = email;
    teacherData[2] = data.name;
    teacherData[3] = ""; // Kosongkan IC di Profile Pegawai, biar guru isi sendiri nanti.
    
    updateSheetRow(ss, S_TEACHER, email, teacherData);
    
    return { status: 'success', message: `Pendaftaran ${role === 'admin' ? 'Admin' : 'Pegawai'} berjaya! Sila log masuk.` };
  }
}

function generateNextMemberId(ss, year) {
  const sheet = getSheet(ss, S_COVER);
  const rows = sheet.getDataRange().getValues();
  let maxNum = 0;
  const yearStr = String(year);
  
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i][2]);
    const rowYear = String(rows[i][3]);
    if (rowYear === yearStr && id.startsWith('KRS/')) {
      const parts = id.split('/');
      if (parts.length === 3) {
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    }
  }
  
  const nextNum = (maxNum + 1).toString().padStart(3, '0');
  return `KRS/${yearStr}/${nextNum}`;
}

function loginUser(data) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const users = getSheet(ss, S_USERS).getDataRange().getValues();
  let user = null;
  
  for (let i = 1; i < users.length; i++) {
    // Column 1 (index 1) kini boleh jadi IC atau Kata Laluan
    if (String(users[i][0]).toLowerCase() === String(data.email).toLowerCase() && String(users[i][1]) === String(data.ic)) {
      user = { email: users[i][0], ic: users[i][1], name: users[i][2], form: users[i][3], role: users[i][4] || 'murid' };
      break;
    }
  }
  
  if (!user) return { status: 'error', message: 'Email atau No. KP/Kata Laluan salah.' };

  // --- ADMIN CHECK (Override role if in hardcoded list, useful if added later) ---
  if (ADMIN_EMAILS.includes(String(user.email).toLowerCase())) {
     user.role = 'admin';
  }

  if (user.role === 'guru' || user.role === 'admin') {
    return { status: 'success', data: { email: user.email, name: user.name, ic: user.ic, role: user.role } };
  }

  return { status: 'success', data: assembleStudentData(ss, user) };
}

function getStudentData(data) {
  if (!data.email) return { status: 'error', message: 'Email murid diperlukan' };
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const users = getSheet(ss, S_USERS).getDataRange().getValues();
  let user = null;
  for (let i = 1; i < users.length; i++) {
    if (String(users[i][0]).toLowerCase() === String(data.email).toLowerCase()) {
      user = { email: users[i][0], ic: users[i][1], name: users[i][2], form: users[i][3], role: users[i][4] || 'murid' };
      break;
    }
  }
  if (!user) return { status: 'error', message: 'Murid tidak dijumpai.' };
  return { status: 'success', data: assembleStudentData(ss, user) };
}

function assembleStudentData(ss, user) {
  const email = user.email;
  const getRow = (sName) => {
    const rows = getSheet(ss, sName).getDataRange().getValues();
    for(let i=1; i<rows.length; i++) if(String(rows[i][0]) === String(email)) return rows[i];
    return [];
  };
  const getList = (sName, fields) => {
    const rows = getSheet(ss, sName).getDataRange().getValues();
    const list = [];
    for(let i=1; i<rows.length; i++) {
      if(String(rows[i][0]) === String(email)) {
        let item = {};
        fields.forEach((f, idx) => item[f] = rows[i][idx+1]); 
        list.push(item);
      }
    }
    return list;
  };
  const rCover = getRow(S_COVER);
  const rBio = getRow(S_BIO);
  const rOrg = getRow(S_ORG);
  const rSkills = getRow(S_SKILLS);
  const rClose = getRow(S_CLOSE);
  const profile = {
    schoolName: rCover[1] || "", memberId: rCover[2] || "", year: rCover[3] || new Date().getFullYear(),
    dob: formatDate(rBio[1]), address: rBio[2]||"", phone: rBio[3]||"", guardian: rBio[4]||"", teacher: rBio[5]||"", profileImage: rBio[6]||"",
    principal: rOrg[1]||"", teacherAdvisor: rOrg[2]||"", chairman: rOrg[3]||"", secretary: rOrg[4]||"", treasurer: rOrg[5]||"", committee: rOrg[6]||"",
    skills: rSkills[1] ? JSON.parse(rSkills[1]) : {}, skillsNotes: rSkills[2]||"",
    studentSummary: rClose[1]||"", teacherComment: rClose[2]||"", teacherSignature: rClose[3]||"",
    schedule: getList(S_SCHED, ['id', 'date', 'activity', 'place']),
    achievements: getList(S_ACHIEVE, ['id', 'name', 'level', 'result'])
  };
  const logs = getList(S_LOGS, ['id', 'date', 'time', 'place', 'type', 'objective', 'content', 'reflection', 'attendance', 'img1', 'img2', 'teacherNote', 'teacherSignature']);
  return { email: user.email, name: user.name, ic: user.ic, form: user.form, role: 'murid', profile: profile, logs: logs };
}

function saveData(data) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const email = data.email;
  const p = data.profile; 
  updateSheetRow(ss, S_USERS, email, [email, p.ic, p.studentName, p.form]);
  updateSheetRow(ss, S_COVER, email, [email, p.schoolName, p.memberId, p.year]);
  updateSheetRow(ss, S_BIO, email, [email, p.dob, p.address, p.phone, p.guardian, p.teacher, p.profileImage]);
  updateSheetRow(ss, S_ORG, email, [email, p.principal, p.teacherAdvisor, p.chairman, p.secretary, p.treasurer, p.committee]);
  updateSheetRow(ss, S_SKILLS, email, [email, JSON.stringify(p.skills), p.skillsNotes]);
  updateSheetRow(ss, S_CLOSE, email, [email, p.studentSummary, p.teacherComment, p.teacherSignature || ""]);
  rewriteListSheet(ss, S_SCHED, email, p.schedule, (item) => [email, item.id, item.date, item.activity, item.place]);
  rewriteListSheet(ss, S_ACHIEVE, email, p.achievements, (item) => [email, item.id, item.name, item.level, item.result]);
  rewriteListSheet(ss, S_LOGS, email, data.logs, (item) => [
    email, item.id, item.date, item.time, item.place, item.type, item.objective, item.content, item.reflection, item.attendance, 
    item.img1||'', item.img2||'', item.teacherNote||'', item.teacherSignature||''
  ]);
  return { status: 'success', message: 'Data disimpan.' };
}

function saveTeacherReview(data) {
  if (!data.email) return { status: 'error', message: 'Email murid diperlukan' };
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = getSheet(ss, S_CLOSE);
  const rows = sheet.getDataRange().getValues();
  let found = false;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(data.email).toLowerCase()) {
      sheet.getRange(i + 1, 3).setValue(data.teacherComment || "");
      sheet.getRange(i + 1, 4).setValue(data.teacherSignature || "");
      found = true;
      break;
    }
  }
  if (!found) {
    sheet.appendRow([data.email, "", data.teacherComment || "", data.teacherSignature || ""]);
  }
  return { status: 'success', message: 'Semakan guru disimpan.' };
}

function saveLogReview(data) {
  if (!data.email || !data.logId) return { status: 'error', message: 'Data tidak lengkap' };
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheet = getSheet(ss, S_LOGS);
  const rows = sheet.getDataRange().getValues();
  let found = false;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).toLowerCase() === String(data.email).toLowerCase() && 
        String(rows[i][1]) === String(data.logId)) {
      sheet.getRange(i + 1, 13).setValue(data.teacherNote || "");
      sheet.getRange(i + 1, 14).setValue(data.teacherSignature || "");
      found = true;
      break;
    }
  }
  if (!found) return { status: 'error', message: 'Log ID tidak dijumpai.' };
  return { status: 'success', message: 'Semakan log disimpan.' };
}

function getTeacherList() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const sheetUsers = getSheet(ss, S_USERS);
  const rows = sheetUsers.getDataRange().getValues();
  const teachers = [];
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length < 5) continue;
    const roleVal = rows[i][4];
    const role = roleVal ? String(roleVal).trim().toLowerCase() : "";
    if (role === 'guru') {
      teachers.push({ email: String(rows[i][0]), name: String(rows[i][2]) });
    }
  }
  teachers.sort((a, b) => a.name.localeCompare(b.name));
  return { status: 'success', data: teachers };
}

function getTeacherStudents(data) {
  const teacherEmail = data.email;
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const bioRows = getSheet(ss, S_BIO).getDataRange().getValues();
  const studentMap = {}; 
  for (let i = 1; i < bioRows.length; i++) {
    const sEmail = String(bioRows[i][0]).toLowerCase();
    const tEmail = String(bioRows[i][5]).trim().toLowerCase();
    if (tEmail === String(teacherEmail).trim().toLowerCase()) {
      const isBioComplete = bioRows[i][1] && bioRows[i][6];
      studentMap[sEmail] = { valid: true, sec2: isBioComplete ? 1 : 0 };
    }
  }
  const studentEmails = Object.keys(studentMap);
  if (studentEmails.length === 0) return { status: 'success', data: [] };
  const createMap = (sheetName) => {
    const map = {};
    const rows = getSheet(ss, sheetName).getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const e = String(rows[i][0]).toLowerCase();
      if (!map[e]) map[e] = [];
      map[e].push(rows[i]);
    }
    return map;
  };
  const coverMap = createMap(S_COVER);
  const orgMap = createMap(S_ORG);
  const schedMap = createMap(S_SCHED);
  const logsMap = createMap(S_LOGS);
  const closeMap = createMap(S_CLOSE);
  const usersRows = getSheet(ss, S_USERS).getDataRange().getValues();
  const students = [];
  for (let i = 1; i < usersRows.length; i++) {
    const uEmail = String(usersRows[i][0]).toLowerCase();
    if (studentMap[uEmail]) {
      const stats = studentMap[uEmail];
      const logs = logsMap[uEmail] || [];
      const logCount = logs.length;
      const coverRow = (coverMap[uEmail] || [])[0];
      const sec1 = (coverRow && coverRow[1]) ? 1 : 0;
      const sec2 = stats.sec2 || 0;
      const orgRow = (orgMap[uEmail] || [])[0];
      const sec6 = (orgRow && orgRow[1]) ? 1 : 0;
      const sec8 = (schedMap[uEmail] && schedMap[uEmail].length > 0) ? 1 : 0;
      const sec9 = logCount > 0 ? 1 : 0;
      const closeRow = (closeMap[uEmail] || [])[0];
      const sec12 = (closeRow && closeRow[1]) ? 1 : 0;
      const totalRequired = 6;
      const completedRequired = sec1 + sec2 + sec6 + sec8 + sec9 + sec12;
      const completeness = Math.round((completedRequired / totalRequired) * 100);
      students.push({
        email: usersRows[i][0],
        ic: usersRows[i][1],
        name: usersRows[i][2],
        form: usersRows[i][3],
        logCount: logCount,
        completeness: completeness
      });
    }
  }
  return { status: 'success', data: students };
}

function updateSheetRow(ss, sheetName, key, rowData) {
  const sheet = getSheet(ss, sheetName);
  const data = sheet.getDataRange().getValues();
  let found = false;
  if (sheetName === S_USERS) {
     for(let i=1; i<data.length; i++) {
      if(String(data[i][0]).toLowerCase() === String(key).toLowerCase()) {
        sheet.getRange(i+1, 1, 1, 4).setValues([rowData]); 
        found = true; break;
      }
    }
    return;
  }
  for(let i=1; i<data.length; i++) {
    if(String(data[i][0]).toLowerCase() === String(key).toLowerCase()) {
      sheet.getRange(i+1, 1, 1, rowData.length).setValues([rowData]);
      found = true; break;
    }
  }
  if(!found) sheet.appendRow(rowData);
}

function rewriteListSheet(ss, sheetName, key, listData, mapFunc) {
  const sheet = getSheet(ss, sheetName);
  const data = sheet.getDataRange().getValues();
  const newData = [];
  if(data.length > 0) newData.push(data[0]);
  for(let i=1; i<data.length; i++) {
    if(String(data[i][0]).toLowerCase() !== String(key).toLowerCase()) newData.push(data[i]);
  }
  if (listData && Array.isArray(listData)) {
    listData.forEach(item => newData.push(mapFunc(item)));
  }
  sheet.clear();
  if(newData.length > 0) sheet.getRange(1, 1, newData.length, newData[0].length).setValues(newData);
}

function getSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (HEADERS[name]) {
      sheet.appendRow(HEADERS[name]);
      sheet.getRange(1, 1, 1, HEADERS[name].length).setFontWeight("bold").setBackground("#e6f4ea");
    }
  }
  return sheet;
}

function createJSONOutput(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function formatDate(dateVal) {
  if (!dateVal) return "";
  if (dateVal instanceof Date) {
    const y = dateVal.getFullYear();
    const m = String(dateVal.getMonth() + 1).padStart(2, '0');
    const d = String(dateVal.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return dateVal;
}

function uploadImageToDrive(data) {
  try {
    let folder;
    try {
      folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
    } catch (e) {
      const folders = DriveApp.getFoldersByName("KRS_Uploads");
      if (folders.hasNext()) {
        folder = folders.next();
      } else {
        folder = DriveApp.createFolder("KRS_Uploads");
      }
    }
    const blob = Utilities.newBlob(Utilities.base64Decode(data.base64), data.mimeType, data.filename);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { status: 'success', url: "https://lh3.googleusercontent.com/d/" + file.getId() };
  } catch (e) { 
    return { status: 'error', message: 'Upload Gagal: ' + e.toString() }; 
  }
}
