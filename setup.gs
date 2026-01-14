
// --- KONFIGURASI ---
// Pastikan ID ini SAMA dengan yang ada dalam backend.gs
const TARGET_SHEET_ID = '1Uma73lPizAR8EPmpQh-T-MPXJD4p_t3MT7p5TegAYXs'; 

// --- FUNGSI UTAMA: SETUP STRUKTUR SHEET ---
function setupDatabase() {
  const ss = SpreadsheetApp.openById(TARGET_SHEET_ID);
  
  // Headers Definition (Updated with Role)
  const sheets = {
    '1_Users':       ['Email', 'IC', 'Nama Penuh', 'Kelas', 'Peranan'],
    '2_Cover':       ['Email (Ref)', 'Nama Sekolah', 'No. Keahlian', 'Tahun'],
    '3_Biodata':     ['Email (Ref)', 'Tarikh Lahir', 'Alamat', 'No. Tel', 'Penjaga', 'Guru Penasihat', 'Gambar Profil'],
    '4_Organisasi':  ['Email (Ref)', 'Pengetua', 'Guru Penasihat', 'Pengerusi', 'Setiausaha', 'Bendahari', 'AJK'],
    '5_Kemahiran':   ['Email (Ref)', 'Skills JSON', 'Catatan'],
    '6_Penutup':     ['Email (Ref)', 'Rumusan Murid', 'Ulasan Guru'],
    'List_Jadual':   ['Email (Ref)', 'ID', 'Tarikh', 'Aktiviti', 'Tempat'],
    'List_Pencapaian': ['Email (Ref)', 'ID', 'Nama Penyertaan', 'Peringkat', 'Pencapaian'],
    'List_Logs':     ['Email (Ref)', 'Log ID', 'Tarikh', 'Masa', 'Tempat', 'Jenis', 'Objektif', 'Aktiviti', 'Refleksi', 'Hadir', 'Img1', 'Img2'],
    '7_Profil_Pegawai': ['Email (Ref)', 'Gambar Profil', 'Nama Penuh', 'No. KP', 'Tarikh Lahir', 'Alamat', 'No. Tel', 'Jawatan KRS', 'Pangkat KRS', 'No. Tauliah', 'Sekolah', 'Daerah / Negeri', 'Kelulusan Tertinggi', 'Opsyen / Bidang', 'Kursus Asas', 'Kursus Lanjutan', 'Maklumat Kursus', 'Pengalaman Aktiviti', 'Jawatan & Sumbangan']
  };

  for (const [name, headers] of Object.entries(sheets)) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    } else {
      sheet.clear(); 
    }
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#e6f4ea");
  }

  Logger.log("Database berjaya di-reset dengan struktur header yang betul (termasuk Role & Profil Pegawai).");
}

// --- FUNGSI TAMBAHAN: DATA DUMMY ---
function generateDummyData() {
  const ss = SpreadsheetApp.openById(TARGET_SHEET_ID);
  
  // 1. Data Murid Demo
  const sEmail = 'demo_siswa@moe-dl.edu.my';
  const sIc = '090909011234';
  const sName = 'Ahmad Albab Bin Labu';
  const sForm = '4 Cemerlang';

  // 2. Data Guru Demo (IC Anda: 901121145459)
  const gEmail = 'cikgu_demo@moe-dl.edu.my';
  const gIc = '901121145459'; // IC anda
  const gName = 'Cikgu Ani';

  const currentYear = new Date().getFullYear();
  const dummyImg = "https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png";
  const dummyFlag = "https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Bendera%20KRS.png";

  // --- POPULATE 1_Users ---
  const sUsers = ss.getSheetByName('1_Users');
  // Masukkan Murid
  sUsers.appendRow([sEmail, sIc, sName, sForm, 'murid']);
  // Masukkan Guru (IC Anda)
  sUsers.appendRow([gEmail, gIc, gName, '-', 'guru']);

  // --- POPULATE Data Murid ---
  
  // Cover
  const sCover = ss.getSheetByName('2_Cover');
  sCover.appendRow([sEmail, 'SMK Seri Gemilang', 'KRS/2024/099', currentYear]);

  // Biodata (Linkkan Guru Penasihat ke Emel Guru Demo supaya muncul di dashboard)
  const sBio = ss.getSheetByName('3_Biodata');
  sBio.appendRow([
    sEmail, 
    '2009-09-09', 
    'No. 55, Jalan Ilmu, Taman Pendidikan, 43650 Bandar Baru Bangi, Selangor', 
    '012-3456789', 
    'Labu Bin Labi', 
    gEmail, // Guna emel guru di sini!
    dummyImg
  ]);

  // Organisasi
  const sOrg = ss.getSheetByName('4_Organisasi');
  sOrg.appendRow([
    sEmail, 
    'Tuan Pengetua Hj Razak', 
    gName,            
    sName,                     
    'Siti Nurhaliza',        
    'Muthu Kumar',            
    '1. Ah Chong (AJK Disiplin)\n2. Sarah (AJK Kebersihan)\n3. David (AJK Peralatan)' 
  ]);

  // Kemahiran
  const sSkills = ss.getSheetByName('5_Kemahiran');
  const skillsObj = { "Kawad Kaki": true, "Kawad Tongkat": true, "Ikatan & Simpulan": true, "Bantu Mula": true, "Peta & Kompas": true, "Perkhemahan": true, "Masakan Rimba": true, "Kebudayaan": true, "Khidmat Masyarakat": true, "Kerohanian": true, "Ketatanegaraan": true, "Pengurusan Diri": true, "Komunikasi": true };
  sSkills.appendRow([sEmail, JSON.stringify(skillsObj), 'Telah lulus ujian Kenaikan Pangkat Lans Koperal.']);

  // Penutup
  const sClose = ss.getSheetByName('6_Penutup');
  sClose.appendRow([sEmail, 'Saya berbangga menjadi ahli KRS.', '']);

  // Jadual
  const sSched = ss.getSheetByName('List_Jadual');
  sSched.appendRow([sEmail, 1001, 'Minggu 1 (Jan)', 'Mesyuarat Agung Tahunan', 'Dewan Seminar']);
  sSched.appendRow([sEmail, 1002, 'Minggu 2 (Feb)', 'Latihan Kawad Kaki Asas', 'Dataran Perhimpunan']);

  // Pencapaian
  const sAchieve = ss.getSheetByName('List_Pencapaian');
  sAchieve.appendRow([sEmail, 2001, 'Pertandingan Kawad Kaki', 'Daerah', 'Naib Johan']);

  // Logs
  const sLogs = ss.getSheetByName('List_Logs');
  sLogs.appendRow([
    sEmail, 3001, '2024-01-10', '14:00', 'Dewan Seminar', 'Mesyuarat', 
    'Melantik AJK Tertinggi.', 'Mesyuarat dimulakan dengan nyanyian lagu.', 
    'Saya telah dilantik sebagai Pengerusi.', 'Hadir', '', '' 
  ]);

  // --- POPULATE Data Guru (7_Profil_Pegawai) ---
  const sTeacher = ss.getSheetByName('7_Profil_Pegawai');
  sTeacher.appendRow([
    gEmail, 
    dummyImg, 
    gName, 
    gIc, 
    '1990-01-01', 
    'No. 12, Jalan Guru, 72200 Batu Kikir', 
    '012-9999999', 
    'Pegawai KRS', 
    'Leftenan Muda', 
    'KRS/T/2024/01', 
    'SMK Seri Gemilang', 
    'Daerah Jempol', 
    'Ijazah Sarjana Muda Pendidikan', 
    'Bahasa Melayu', 
    '2015 / Peringkat Negeri', 
    '2018 / Kebangsaan', 
    'Kursus Kejurulatihan 2018 di Pusat Ko', 
    'Jurulatih Kawad Kaki Pasukan Sekolah', 
    'Setiausaha Pertandingan Kawad 2023'
  ]);

  Logger.log("Data dummy (termasuk Guru) berjaya dijana. Guru: " + gEmail + " (IC: " + gIc + ")");
}
