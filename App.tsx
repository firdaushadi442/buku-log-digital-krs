
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Printer, Save, Eye, Edit, ChevronRight, ChevronLeft, ChevronDown, ChevronUp,
  LogOut, Loader2, Camera, CheckCircle, Trash2, X, Music, RotateCw, FileDown, ArrowLeft,
  AlertTriangle, Shield, Flag, Calendar, Users, FileText, User as UserIcon
} from 'lucide-react';
import {
  API_URL, SECTIONS, STATIC_CONTENT,
  ACH_LEVELS, ACH_RESULTS, CLASS_LIST
} from './constants';
import {
  User, AppData, ViewMode, SaveStatus, ActivitySchedule, WeeklyLog, Achievement
} from './types';
import {
  Input, Toast, DeleteModal, SectionHeader
} from './components/CommonUI';
import {
  A4Page, CoverPage, BiodataPage, OrganizationPage, PrintLogs
} from './components/PreviewViews';
import { TeacherDashboard } from './components/TeacherDashboard';

// Utility to clean ISO strings or Sheet date-time formats for display AND input values
const formatDateStr = (str: string) => {
  if (!str) return "";
  return str.split('T')[0];
};

const formatTimeStr = (str: string) => {
  if (!str) return "";
  if (str.includes('T')) {
    const timePart = str.split('T')[1];
    return timePart.substring(0, 5);
  }
  return str.substring(0, 5);
};

interface Teacher {
  name: string;
  email: string;
}

const initialDataState = (): AppData => ({
  schoolName: '', studentName: '', ic: '', form: '', memberId: '', year: new Date().getFullYear(), dob: '', address: '', phone: '', guardian: '', teacher: '',
  profileImage: '',
  principal: '', teacherAdvisor: '', chairman: '', secretary: '', treasurer: '', committee: '', schedule: [], logs: [],
  skills: {
    "Kawad Kaki": false, "Kawad Tongkat": false, "Ikatan & Simpulan": false, "Bantu Mula": false, "Ikhtiar Hidup": false, "Pandu Arah": false, "Peta & Kompas": false, "Perkhemahan": false, "Masakan Rimba": false, "Gajet & Pioneering": false, "Kebudayaan": false, "Khidmat Masyarakat": false, "Alam Sekitar": false, "Keusahawanan": false, "Kerohanian": false, "Ketatanegaraan": false, "Pengurusan Diri": false, "Komunikasi": false, "Asas Kebombaan": false, "Seni Pertahankan Diri": false
  },
  skillsNotes: '', achievements: [], studentSummary: '', teacherComment: ''
});

const KRS_AUDIO_URL = "https://raw.githubusercontent.com/g-59129199-Firdaus/projek-sekolah/3d870f12a20a47152ce4e331d41794212e8eeca1/Lagu%20Kadet%20Remaja%20Sekolah%20%5Blirik%5D.mp3";

export default function App() {
  const [selectedRole, setSelectedRole] = useState<'murid' | 'guru' | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isPrinting, setIsPrinting] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [activeSection, setActiveSection] = useState<string>('cover');
  const [previewPageIndex, setPreviewPageIndex] = useState(0);
  const [data, setData] = useState<AppData>(initialDataState());
  const [toast, setToast] = useState<{ message: string, type: string } | null>(null);
  const [myStudents, setMyStudents] = useState<any[]>([]); // State untuk dashboard guru
  const [allTeachers, setAllTeachers] = useState<any[]>([]); // State untuk dashboard admin
  const [teachersList, setTeachersList] = useState<Teacher[]>([]);

  // State untuk nama pendaftaran (Auto Capitalize)
  const [regName, setRegName] = useState('');

  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ref for swipe gesture detection
  const touchStartX = useRef<number | null>(null);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const showToast = (message: string, type: string = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const updateStateFromResponse = (resultData: any, persist: boolean = true) => {
    const userData: User = {
      email: resultData.email,
      name: resultData.name,
      ic: resultData.ic,
      form: resultData.form,
      role: resultData.role || (selectedRole || 'murid')
    };
    setUser(userData);

    if (persist) {
      localStorage.setItem('krs_session', JSON.stringify({
        email: resultData.email,
        ic: resultData.ic,
        role: userData.role
      }));
    }

    if (userData.role === 'guru' || userData.role === 'admin') {
      setViewMode('teacher_dashboard');
      if (userData.role === 'admin') {
        fetchAdminData();
      } else {
        fetchTeacherStudents(userData.email);
      }
    } else {
      // Logic asal untuk murid
      const loadedProfile = resultData.profile || {};
      const defaultSkills = initialDataState().skills;
      const mergedSkills = { ...defaultSkills, ...(loadedProfile.skills || {}) };

      let formattedDob = '';
      if (loadedProfile.dob) {
        const d = new Date(loadedProfile.dob);
        formattedDob = isNaN(d.getTime()) ? loadedProfile.dob : d.toISOString().split('T')[0];
      }

      const loadedLogs = (resultData.logs || []).map((l: WeeklyLog) => ({
        ...l,
        date: formatDateStr(l.date),
        time: formatTimeStr(l.time)
      }));

      setData(prev => ({
        ...prev,
        ...loadedProfile,
        studentName: resultData.name,
        ic: resultData.ic,
        form: resultData.form,
        dob: formattedDob,
        skills: mergedSkills,
        achievements: loadedProfile.achievements || [],
        logs: loadedLogs
      }));
      setViewMode('edit');
    }
  };

  const fetchTeachers = async () => {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: 'getTeacherList', data: {} })
      });
      const result = await res.json();
      if (result.status === 'success') {
        setTeachersList(result.data);
      }
    } catch (e) {
      console.error("Failed to fetch teachers", e);
    }
  };

  const fetchTeacherStudents = async (email: string) => {
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: 'getTeacherStudents', data: { email } })
      });
      const result = await res.json();
      if (result.status === 'success') {
        setMyStudents(result.data);
      }
    } catch (e) {
      console.log("Teacher fetch error or unsupported action", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: 'getAdminData', data: {} })
      });
      const result = await res.json();
      if (result.status === 'success') {
        setMyStudents(result.data.students); // Admin sees ALL students
        setAllTeachers(result.data.teachers); // Admin sees ALL teachers
      }
    } catch (e) {
      console.error("Admin fetch error", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch teachers list on initial load
    fetchTeachers();

    const checkSession = async () => {
      const savedSession = localStorage.getItem('krs_session');
      if (savedSession) {
        try {
          const { email, ic, role } = JSON.parse(savedSession);
          if (role) setSelectedRole(role);

          const res = await fetch(API_URL, {
            method: "POST",
            body: JSON.stringify({ action: 'login', data: { email, ic } })
          });
          const result = await res.json();
          if (result.status === 'success') {
            updateStateFromResponse({ ...result.data, role }, false); // Ensure role from session is respected if backend confirms login
          } else {
            localStorage.removeItem('krs_session');
          }
        } catch (e) {
          console.error("Session restoration failed", e);
        }
      }
      setIsInitialLoading(false);
    };
    checkSession();
  }, []);

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const fd = new FormData(e.currentTarget);
    const email = fd.get('email') as string;

    // VALIDASI EMEL DELIMA
    if (email && !email.toLowerCase().endsWith('@moe-dl.edu.my')) {
      showToast("Hanya emel rasmi KPM (@moe-dl.edu.my) dibenarkan.", "error");
      return;
    }

    setLoading(true);
    const payload = Object.fromEntries(fd.entries());
    const authPayload = { ...payload, role: selectedRole };

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: authMode, data: authPayload })
      });

      const result = await res.json();

      if (result.status === 'success') {
        if (authMode === 'login') {
          // Backend might return updated role (e.g. forced admin)
          const finalRole = result.data.role || selectedRole;
          updateStateFromResponse({ ...result.data, role: finalRole });
          showToast("Log masuk berjaya!", "success");
        } else {
          showToast(result.message, "success");
          localStorage.removeItem('krs_session');
          setAuthMode('login');
          setRegName(''); // Reset nama pendaftaran
        }
      } else {
        showToast(result.message || "Ralat tidak diketahui", "error");
      }
    } catch (err: any) {
      showToast("Ralat Sambungan: Sila pastikan link API betul.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!user || !data.ic) return;
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: 'login', data: { email: user.email, ic: data.ic } })
      });
      const result = await res.json();
      if (result.status === 'success') {
        updateStateFromResponse(result.data, false);
        showToast("Data dikemaskini!", "success");
      } else {
        showToast("Gagal memuat semula data", "error");
      }
    } catch (err: any) {
      showToast("Ralat Sambungan", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('krs_session');
    setUser(null);
    setSelectedRole(null);
    setData(initialDataState());
    setViewMode('edit');
    setActiveSection('cover');
  };

  const saveDataToCloud = async (isSilent: boolean = false) => {
    if (!user) return;
    setSaveStatus('saving');

    try {
      const currentData = dataRef.current;
      const { logs, ...profile } = currentData;
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "saveData",
          data: { email: user.email, profile, logs }
        })
      });
      const result = await res.json();

      if (result.status === 'success') {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
        if (!isSilent) showToast("Data berjaya disimpan!", "success");
      } else {
        setSaveStatus('error');
        if (!isSilent) showToast("Gagal menyimpan data", "error");
      }
    } catch (err) {
      setSaveStatus('error');
      if (!isSilent) showToast("Ralat Sambungan Internet", "error");
    }
  };

  const handleAutoSave = useCallback((delay: number = 2000) => {
    if (saveStatus === 'saving' || !user || user.role === 'guru' || user.role === 'admin') return;
    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveDataToCloud(true);
    }, delay);
  }, [user, saveStatus]);

  const handlePrint = () => {
    setIsPrinting(true);
    setViewMode('preview');
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 1200);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchStartX.current - touchEndX;
    const threshold = 50;

    if (deltaX > threshold) {
      setPreviewPageIndex(p => Math.min(previewPages.length - 1, p + 1));
    }
    else if (deltaX < -threshold) {
      setPreviewPageIndex(p => Math.max(0, p - 1));
    }
    touchStartX.current = null;
  };

  const updateData = (field: keyof AppData, value: any) => setData(p => ({ ...p, [field]: value }));
  const updateNested = (parent: 'skills', field: string, value: any) =>
    setData(p => ({ ...p, [parent]: { ...p[parent], [field]: value } }));

  // Helper to get teacher name from list using email
  const getTeacherName = (email: string) => {
    if (!email) return '';
    const found = teachersList.find(t => t.email === email);
    return found ? found.name : email;
  };

  const previewPages = [
    <CoverPage data={data} />,
    <div className="space-y-8">
      <BiodataPage data={data} teachersList={teachersList} />
      <div className="mt-8 border-t-2 border-dashed border-slate-300 pt-8">
        <SectionHeader title="3. Visi & Misi" />
        <div className="space-y-4">
          <div className="bg-green-50 p-4 border-l-4 border-green-600"><h3 className="font-bold text-sm">VISI</h3><p className="text-xs">{STATIC_CONTENT.visi}</p></div>
          <div className="bg-blue-50 p-4 border-l-4 border-blue-600"><h3 className="font-bold text-sm">MISI</h3><p className="text-xs">{STATIC_CONTENT.misi}</p></div>
        </div>
      </div>
    </div>,
    <div className="h-full flex flex-col justify-between">
      <div>
        <SectionHeader title="4. Logo & Bendera" />
        <div className="grid grid-cols-2 gap-4 sm:gap-8 mb-4">
          <div className="flex flex-col items-center">
            <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="h-20 sm:h-32 object-contain" alt="Logo KRS" />
            <span className="text-[9px] font-bold mt-1 uppercase text-green-900">Logo KRS</span>
          </div>
          <div className="flex flex-col items-center">
            <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Bendera%20KRS.png" className="h-20 sm:h-32 object-contain border border-black" alt="Bendera KRS" />
            <span className="text-[9px] font-bold mt-1 uppercase text-green-900">Bendera KRS</span>
          </div>
        </div>
        <div className="text-[8px] sm:text-[10px] space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-tight">
          <p><strong>Merah:</strong> Keperwiraan & sedia berjuang.</p>
          <p><strong>Hijau:</strong> Alam sekitar & ketahanan diri.</p>
          <p><strong>Kuning:</strong> Kedaulatan Raja-Raja Melayu.</p>
          <p><strong>Putih:</strong> Kesucian jiwa & peribadi mulia.</p>
        </div>
      </div>
      <div className="mt-4">
        <SectionHeader title="5. Lagu & Ikrar" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px] sm:text-xs whitespace-pre-line">
          <div className="bg-slate-50 p-4 italic border border-slate-200">
            {STATIC_CONTENT.lagu}
            <div className="mt-4 print:hidden">
              <audio controls className="w-full h-8"><source src={KRS_AUDIO_URL} type="audio/mpeg" /></audio>
            </div>
          </div>
          <div className="bg-slate-50 p-4 font-semibold border border-slate-200">{STATIC_CONTENT.ikrar}</div>
        </div>
      </div>
    </div>,
    <OrganizationPage data={data} />,
    <div className="h-full flex flex-col justify-between">
      <div>
        <SectionHeader title="7. Peraturan" />
        <div className="text-xs space-y-2">
          {STATIC_CONTENT.rules.slice(0, 2).map((rule, idx) => (
            <div key={idx} className="mb-2">
              <strong className="block font-bold text-slate-700 mb-0.5">{rule.title}</strong>
              <ul className="list-disc list-inside pl-2">
                {rule.items.slice(0, 3).map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4">
        <SectionHeader title="8. Aktiviti Tahunan" />
        <div className="overflow-x-auto">
          <table className="w-full text-[10px] border border-collapse border-slate-400">
            <thead><tr className="bg-slate-100"><th className="border p-1">Minggu</th><th className="border p-1">Aktiviti</th><th className="border p-1">Tempat</th></tr></thead>
            <tbody>{data.schedule.slice(0, 6).map(s => <tr key={s.id}><td className="border p-1">{s.date}</td><td className="border p-1">{s.activity}</td><td className="border p-1">{s.place}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>,
    <PrintLogs logs={data.logs} />,
    <div>
      <SectionHeader title="10. Kemahiran" />
      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] sm:text-xs mb-6">
        {Object.entries(data.skills).slice(0, 14).map(([k, v]) => (<div key={k} className="flex gap-1"><span>{v ? '[ / ]' : '[ ]'}</span><span className="capitalize truncate">{k}</span></div>))}
      </div>
      <SectionHeader title="11. Pencapaian" />
      <div className="overflow-x-auto">
        <table className="w-full text-[10px] border-collapse border border-slate-400 mt-2">
          <thead><tr className="bg-slate-100"><th className="border p-1">Bil</th><th className="border p-1">Penyertaan</th><th className="border p-1">Tahap</th><th className="border p-1">Hasil</th></tr></thead>
          <tbody>{data.achievements.length > 0 ? data.achievements.slice(0, 5).map((item, i) => (<tr key={item.id}><td className="border p-1 text-center">{i + 1}</td><td className="border p-1 truncate max-w-[100px]">{item.name}</td><td className="border p-1 text-center">{item.level}</td><td className="border p-1 text-center">{item.result}</td></tr>)) : (<tr><td colSpan={4} className="border p-2 text-center italic text-slate-400">Tiada rekod.</td></tr>)}</tbody>
        </table>
      </div>
    </div>,
    <div className="h-full flex flex-col">
      <SectionHeader title="12. Penutup" />
      <div className="space-y-4 text-xs flex-grow">
        <p><strong>Rumusan:</strong></p><p className="border p-2 min-h-[80px] rounded-md text-[11px] leading-tight">{data.studentSummary || "..................."}</p>
        <p><strong>Ulasan Guru:</strong></p><p className="border p-2 min-h-[80px] rounded-md bg-slate-50 text-[11px] leading-tight italic">{data.teacherComment || "..................."}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 mt-8 text-center text-[10px]">
        <div className="flex flex-col items-center"><p className="font-bold underline mb-1 truncate w-full">{data.studentName}</p><div className="font-bold uppercase text-slate-400">Tandatangan Murid</div></div>
        <div className="flex flex-col items-center"><p className="font-bold underline mb-1">{getTeacherName(data.teacher) || '................'}</p><div className="font-bold uppercase text-slate-400">Tandatangan Guru</div></div>
      </div>
    </div>
  ];

  if (isInitialLoading) return (
    <div className="min-h-screen bg-green-900 flex flex-col items-center justify-center p-4">
      <Loader2 className="animate-spin text-white mb-4" size={48} />
      <p className="text-white font-bold animate-pulse">Menghubungkan ke Awan...</p>
    </div>
  );

  if (!selectedRole && !user) return (
    <div className="min-h-screen bg-green-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
      </div>
      <div className="z-10 text-center mb-12 animate-in fade-in duration-700">
        <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="w-24 mx-auto mb-4 drop-shadow-2xl" />
        <h1 className="text-3xl font-black text-white tracking-tight">BUKU LOG DIGITAL KRS</h1>
        <p className="text-green-400 font-bold uppercase text-xs tracking-widest mt-2">Sila Pilih Peranan Anda</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl z-10">
        <button onClick={() => setSelectedRole('murid')} className="group bg-white/10 hover:bg-white/20 border border-white/20 p-8 rounded-3xl text-left transition-all hover:scale-105 active:scale-95 shadow-xl">
          <UserIcon className="text-green-400 mb-4 group-hover:scale-110 transition" size={48} />
          <h2 className="text-2xl font-black text-white">Kadet (Murid)</h2>
          <p className="text-green-100/60 text-sm mt-2 leading-relaxed">Isi biodata, kemahiran, dan laporan mingguan anda di sini.</p>
        </button>
        <button onClick={() => setSelectedRole('guru')} className="group bg-white/10 hover:bg-white/20 border border-white/20 p-8 rounded-3xl text-left transition-all hover:scale-105 active:scale-95 shadow-xl">
          <Shield className="text-yellow-400 mb-4 group-hover:scale-110 transition" size={48} />
          <h2 className="text-2xl font-black text-white">Pegawai (Guru)</h2>
          <p className="text-green-100/60 text-sm mt-2 leading-relaxed">Pantau, semak dan berikan ulasan kepada kadet seliaan anda.</p>
        </button>
      </div>
    </div>
  );

  if (!user) return (
    <div className="min-h-screen bg-green-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
      </div>
      <Toast notification={toast} onClose={() => setToast(null)} />
      <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-2xl border-t-8 border-yellow-400 z-10 animate-in fade-in zoom-in duration-300 relative">
        <button onClick={() => setSelectedRole(null)} className="absolute top-4 left-4 text-slate-400 hover:text-green-700 transition" title="Tukar Peranan"><ArrowLeft size={20} /></button>
        <div className="text-center mb-6">
          <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="w-20 mx-auto mb-2" alt="KRS Logo" />
          <h1 className="text-2xl font-bold text-green-900">Log Masuk {selectedRole === 'murid' ? 'Kadet' : 'Pegawai'}</h1>
          <p className="text-sm text-slate-500 font-medium">Sistem Pengurusan Rekod Ahli</p>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1 mb-6">
          {(['login', 'register'] as const).map(m => (
            <button
              key={m}
              onClick={() => { setAuthMode(m); setRegName(''); showToast(`Mod ${m === 'login' ? 'Log Masuk' : 'Daftar Baru'} dipilih`, 'success'); }}
              className={`flex-1 py-2 text-sm font-bold rounded-md transition-all capitalize ${authMode === m ? 'bg-white shadow text-green-800' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {m === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          ))}
        </div>
        <form onSubmit={handleAuth} className="space-y-4">
          {authMode === 'register' && (
            <>
              <Input
                name="name"
                placeholder="Nama Penuh"
                required
                value={regName}
                onChange={(val) => setRegName(val.replace(/\b\w/g, l => l.toUpperCase()))}
              />
              {selectedRole === 'murid' && (
                <div className="mb-3">
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Kelas</label>
                  <select name="form" required className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-green-500 outline-none text-sm bg-white">
                    <option value="">-- Pilih Kelas --</option>
                    {CLASS_LIST.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
          <Input name="email" type="email" placeholder="Email DELIMA (moe-dl.edu.my)" required />
          {/* Note: ID remains "ic" for compatibility with backend logic, but displays as Password for Teachers */}
          <Input name="ic" placeholder={selectedRole === 'murid' ? "No. Kad Pengenalan (12 Digit)" : "Kata Laluan"} required />
          <button disabled={loading} className="w-full bg-green-800 text-white py-3 rounded-lg font-bold hover:bg-green-700 active:scale-[0.98] transition flex justify-center items-center gap-2">
            {loading ? <Loader2 className="animate-spin" /> : (authMode === 'login' ? 'Masuk Sekarang' : 'Daftar Sekarang')}
          </button>
        </form>
        <p className="mt-6 text-[10px] text-center text-slate-400 uppercase font-black tracking-widest">KRS Malaysia • Ilmu Iman Amal</p>
      </div>
    </div>
  );

  if (viewMode === 'teacher_dashboard' && (user?.role === 'guru' || user?.role === 'admin')) {
    return (
      <>
        <Toast notification={toast} onClose={() => setToast(null)} />
        <TeacherDashboard
          user={user}
          students={myStudents}
          onLogout={handleLogout}
          onRefresh={() => user.role === 'admin' ? fetchAdminData() : fetchTeacherStudents(user.email)}
          loading={loading}
          allTeachers={allTeachers} // Pass teacher data if admin
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans print:bg-white pb-20 md:pb-0">
      <Toast notification={toast} onClose={() => setToast(null)} />

      <header className="bg-green-900 text-white p-2 md:p-4 shadow-lg sticky top-0 z-50 print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">

          <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
            <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="w-8 h-10 md:w-10 md:h-12 object-contain" alt="Logo" />
            <div className="flex flex-col">
              <h1 className="font-bold text-sm md:text-lg leading-tight hidden sm:block">Buku Log KRS</h1>
              <p className="text-[10px] md:text-xs text-green-200 font-medium truncate max-w-[100px] md:max-w-none">Ahli: {user.name}</p>
            </div>
          </div>

          <div className="flex bg-green-800/80 rounded-lg p-0.5 border border-green-700/50">
            <button title="Sunting" onClick={() => setViewMode('edit')} className={`px-2 md:px-4 py-1.5 text-xs md:text-sm font-bold rounded-md transition-all ${viewMode === 'edit' ? 'bg-white text-green-900 shadow-sm' : 'text-green-100 hover:text-white'}`}><div className="flex items-center gap-2"><Edit size={14} /><span className="hidden xs:inline">Sunting</span></div></button>
            <button title="Lihat" onClick={() => setViewMode('preview')} className={`px-2 md:px-4 py-1.5 text-xs md:text-sm font-bold rounded-md transition-all ${viewMode === 'preview' ? 'bg-white text-green-900 shadow-sm' : 'text-green-100 hover:text-white'}`}><div className="flex items-center gap-2"><Eye size={14} /><span className="hidden xs:inline">Lihat</span></div></button>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            <div className="hidden xs:flex items-center gap-1.5 px-2 py-1 rounded bg-green-800/40 border border-green-700/30">
              {saveStatus === 'saving' || loading || isPrinting ? <Loader2 size={14} className="animate-spin text-yellow-400" /> : saveStatus === 'saved' ? <CheckCircle size={14} className="text-green-400" /> : <div className="w-3.5 h-3.5 rounded-full border-2 border-green-500/20" />}
            </div>

            <div className="flex items-center bg-green-800/80 rounded-lg p-0.5 border border-green-700/50">
              <button onClick={() => saveDataToCloud(false)} disabled={saveStatus === 'saving' || loading} className="p-1.5 md:p-2 text-green-100 hover:bg-white hover:text-green-900 rounded-md transition disabled:opacity-30" title="Simpan"><Save size={16} /></button>
              <button onClick={handlePrint} disabled={isPrinting} className="p-1.5 md:p-2 text-green-100 hover:bg-white hover:text-green-900 rounded-md transition disabled:opacity-30" title="Cetak"><Printer size={16} /></button>
              <button onClick={handleRefresh} disabled={loading} className="p-1.5 md:p-2 text-green-100 hover:bg-white hover:text-green-900 rounded-md transition disabled:opacity-30" title="Refresh"><RotateCw size={16} className={loading ? "animate-spin" : ""} /></button>
            </div>
            <button onClick={handleLogout} className="bg-red-500 hover:bg-red-600 text-white p-1.5 md:p-2 rounded-lg transition-all shadow-md active:scale-90" title="Keluar"><LogOut size={16} /></button>
          </div>
        </div>
      </header>

      <div className={`max-w-7xl mx-auto ${viewMode === 'preview' ? 'p-0 sm:p-6' : 'p-4 md:p-6'}`}>
        {viewMode === 'edit' && (
          <div className="flex flex-col md:flex-row gap-6">
            <aside className="hidden md:block w-64 flex-shrink-0 bg-white rounded-xl shadow h-fit sticky top-24 print:hidden overflow-hidden border border-slate-200">
              <nav className="p-2 space-y-1">
                {SECTIONS.map(sec => (
                  <button key={sec.id} onClick={() => setActiveSection(sec.id)} className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition text-left ${activeSection === sec.id ? 'bg-green-50 text-green-700 border-l-4 border-green-600' : 'text-slate-600 hover:bg-slate-50'}`}>
                    <div className="flex items-center gap-3"><sec.icon size={16} className="flex-shrink-0 text-slate-400" /><span className="leading-snug">{sec.label}</span></div>
                    {activeSection === sec.id && <ChevronRight size={14} className="flex-shrink-0 ml-2" />}
                  </button>
                ))}
              </nav>
            </aside>

            <div className="block md:hidden space-y-2 mb-6" onBlur={() => handleAutoSave(2000)}>
              {SECTIONS.map(sec => (
                <div key={sec.id} className={`overflow-hidden rounded-xl border transition-all ${activeSection === sec.id ? 'border-green-600 bg-white shadow-md' : 'border-slate-200 bg-white shadow-sm'}`}>
                  <button onClick={() => setActiveSection(activeSection === sec.id ? '' : sec.id)} className={`w-full flex items-center justify-between px-4 py-4 text-sm font-bold transition-colors ${activeSection === sec.id ? 'bg-green-50 text-green-700' : 'text-slate-700'}`}>
                    <div className="flex items-center gap-3"><sec.icon size={20} className={activeSection === sec.id ? 'text-green-600' : 'text-slate-400'} /><span>{sec.label}</span></div>
                    {activeSection === sec.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {activeSection === sec.id && (
                    <div className="p-4 border-t border-slate-100 animate-in slide-in-from-top-2 duration-200">
                      <EditorContent activeSection={sec.id} setActiveSection={setActiveSection} data={data} setData={setData} updateData={updateData} updateNested={updateNested} showToast={showToast} handleAutoSave={handleAutoSave} teachersList={teachersList} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <main className="hidden md:block flex-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6" onBlur={() => handleAutoSave(2000)}>
              <EditorContent activeSection={activeSection} setActiveSection={setActiveSection} data={data} setData={setData} updateData={updateData} updateNested={updateNested} showToast={showToast} handleAutoSave={handleAutoSave} teachersList={teachersList} />
            </main>
          </div>
        )}

        {viewMode === 'preview' && (
          <main className="w-full flex flex-col items-center">
            <div
              className="block sm:hidden w-full h-[calc(100vh-140px)] flex items-center justify-center bg-slate-800/90 overflow-hidden relative touch-pan-y"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="transition-transform duration-300 origin-center animate-in fade-in slide-in-from-right-4"
                key={previewPageIndex}
                style={{ transform: `scale(${Math.min(1, (window.innerWidth - 32) / 794)})` }}
              >
                <A4Page>{previewPages[previewPageIndex]}</A4Page>
              </div>

              <div className="absolute inset-y-0 left-0 w-12 flex items-center justify-center pointer-events-none">
                <button disabled={previewPageIndex === 0} onClick={() => setPreviewPageIndex(p => Math.max(0, p - 1))} className="bg-black/20 text-white p-2 rounded-full disabled:opacity-0 transition-opacity active:scale-95 pointer-events-auto"><ChevronLeft size={24} /></button>
              </div>
              <div className="absolute inset-y-0 right-0 w-12 flex items-center justify-center pointer-events-none">
                <button disabled={previewPageIndex === previewPages.length - 1} onClick={() => setPreviewPageIndex(p => Math.min(previewPages.length - 1, p + 1))} className="bg-black/20 text-white p-2 rounded-full disabled:opacity-0 transition-opacity active:scale-95 pointer-events-auto"><ChevronRight size={24} /></button>
              </div>
            </div>

            <div className="hidden sm:block w-full max-w-5xl mx-auto print-area space-y-8 print:space-y-0">
              <A4Page><CoverPage data={data} /></A4Page>
              <A4Page>
                <BiodataPage data={data} teachersList={teachersList} />
                <div className="mt-8 border-t-2 border-dashed border-slate-300 pt-8">
                  <SectionHeader title="3. Visi & Misi" />
                  <div className="space-y-4">
                    <div className="bg-green-50 p-4 border-l-4 border-green-600"><h3 className="font-bold">VISI</h3><p className="text-sm">{STATIC_CONTENT.visi}</p></div>
                    <div className="bg-blue-50 p-4 border-l-4 border-blue-600"><h3 className="font-bold">MISI</h3><p className="text-sm">{STATIC_CONTENT.misi}</p></div>
                  </div>
                </div>
              </A4Page>

              <A4Page>
                <div className="h-full flex flex-col justify-between">
                  <div>
                    <SectionHeader title="4. Logo & Bendera" />
                    <div className="grid grid-cols-2 gap-4 sm:gap-8 mb-4">
                      <div className="flex flex-col items-center">
                        <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="h-20 sm:h-32 object-contain" alt="Logo KRS" />
                        <span className="text-[9px] font-bold mt-1 uppercase text-green-900">Logo KRS</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Bendera%20KRS.png" className="h-20 sm:h-32 object-contain border border-black" alt="Bendera KRS" />
                        <span className="text-[9px] font-bold mt-1 uppercase text-green-900">Bendera KRS</span>
                      </div>
                    </div>
                    <div className="text-[8px] sm:text-[10px] space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-tight">
                      <p><strong>Merah:</strong> Keperwiraan & sedia berjuang.</p>
                      <p><strong>Hijau:</strong> Alam sekitar & ketahanan diri.</p>
                      <p><strong>Kuning:</strong> Kedaulatan Raja-Raja Melayu.</p>
                      <p><strong>Putih:</strong> Kesucian jiwa & peribadi mulia.</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <SectionHeader title="5. Lagu & Ikrar" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px] sm:text-xs whitespace-pre-line">
                      <div className="bg-slate-50 p-4 italic border border-slate-200">
                        {STATIC_CONTENT.lagu}
                        <div className="mt-4 print:hidden">
                          <audio controls className="w-full h-8"><source src={KRS_AUDIO_URL} type="audio/mpeg" /></audio>
                        </div>
                      </div>
                      <div className="bg-slate-50 p-4 font-semibold border border-slate-200">{STATIC_CONTENT.ikrar}</div>
                    </div>
                  </div>
                </div>
              </A4Page>

              <A4Page><OrganizationPage data={data} /></A4Page>

              <A4Page>
                <div className="h-full flex flex-col justify-between">
                  <div>
                    <SectionHeader title="7. Peraturan" />
                    <div className="text-xs space-y-2">
                      {STATIC_CONTENT.rules.slice(0, 2).map((rule, idx) => (
                        <div key={idx} className="mb-2">
                          <strong className="block font-bold text-slate-700 mb-0.5">{rule.title}</strong>
                          <ul className="list-disc list-inside pl-2">
                            {rule.items.slice(0, 3).map((item, i) => <li key={i}>{item}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4">
                    <SectionHeader title="8. Aktiviti Tahunan" />
                    <div className="overflow-x-auto">
                      <table className="w-full text-[10px] border border-collapse border-slate-400">
                        <thead><tr className="bg-slate-100"><th className="border p-1">Minggu</th><th className="border p-1">Aktiviti</th><th className="border p-1">Tempat</th></tr></thead>
                        <tbody>{data.schedule.slice(0, 6).map(s => <tr key={s.id}><td className="border p-1">{s.date}</td><td className="border p-1">{s.activity}</td><td className="border p-1">{s.place}</td></tr>)}</tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </A4Page>

              <PrintLogs logs={data.logs} />

              <A4Page>
                <div>
                  <SectionHeader title="10. Kemahiran" />
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] sm:text-xs mb-6">
                    {Object.entries(data.skills).slice(0, 14).map(([k, v]) => (<div key={k} className="flex gap-1"><span>{v ? '[ / ]' : '[ ]'}</span><span className="capitalize truncate">{k}</span></div>))}
                  </div>
                  <SectionHeader title="11. Pencapaian" />
                  <div className="overflow-x-auto">
                    <table className="w-full text-[10px] border-collapse border border-slate-400 mt-2">
                      <thead><tr className="bg-slate-100"><th className="border p-1">Bil</th><th className="border p-1">Penyertaan</th><th className="border p-1">Tahap</th><th className="border p-1">Hasil</th></tr></thead>
                      <tbody>{data.achievements.length > 0 ? data.achievements.slice(0, 5).map((item, i) => (<tr key={item.id}><td className="border p-1 text-center">{i + 1}</td><td className="border p-1 truncate max-w-[100px]">{item.name}</td><td className="border p-1 text-center">{item.level}</td><td className="border p-1 text-center">{item.result}</td></tr>)) : (<tr><td colSpan={4} className="border p-2 text-center italic text-slate-400">Tiada rekod.</td></tr>)}</tbody>
                    </table>
                  </div>
                </div>
              </A4Page>

              <A4Page>
                <div className="h-full flex flex-col">
                  <SectionHeader title="12. Penutup" />
                  <div className="space-y-4 text-xs flex-grow">
                    <p><strong>Rumusan:</strong></p><p className="border p-2 min-h-[80px] rounded-md text-[11px] leading-tight">{data.studentSummary || "..................."}</p>
                    <p><strong>Ulasan Guru:</strong></p><p className="border p-2 min-h-[80px] rounded-md bg-slate-50 text-[11px] leading-tight italic">{data.teacherComment || "..................."}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-8 text-center text-[10px] items-end">
                    <div className="flex flex-col items-center relative justify-end h-full">
                      <p className="font-bold underline mb-1 truncate w-full">{data.studentName}</p>
                      <div className="font-bold uppercase text-slate-400">Tandatangan Murid</div>
                    </div>
                    <div className="flex flex-col items-center relative justify-end h-full">
                      <div className="h-16 w-32 flex items-center justify-center mb-1 relative">
                        {data.teacherSignature && (
                          <img src={data.teacherSignature} className="max-h-full max-w-full object-contain" alt="Tandatangan Guru" />
                        )}
                      </div>
                      <p className="font-bold underline mb-1 relative z-10">{getTeacherName(data.teacher) || '................'}</p>
                      <div className="font-bold uppercase text-slate-400">Tandatangan Guru</div>
                    </div>
                  </div>
                </div>
              </A4Page>
            </div>

            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex items-center justify-between z-[60] sm:hidden shadow-2xl">
              <button onClick={() => setViewMode('edit')} className="flex items-center gap-1.5 bg-slate-100 text-slate-700 px-3 py-2 rounded-lg text-xs font-bold"><ArrowLeft size={14} /> Kembali</button>
              <div className="flex items-center gap-2">
                <button disabled={previewPageIndex === 0} onClick={() => setPreviewPageIndex(p => Math.max(0, p - 1))} className="p-1 disabled:opacity-30"><ChevronLeft size={20} /></button>
                <span className="text-[10px] font-black bg-green-100 text-green-800 px-2 py-1 rounded-full uppercase">Muka {previewPageIndex + 1} / {previewPages.length}</span>
                <button disabled={previewPageIndex === previewPages.length - 1} onClick={() => setPreviewPageIndex(p => Math.min(previewPages.length - 1, p + 1))} className="p-1 disabled:opacity-30"><ChevronRight size={20} /></button>
              </div>
              <button onClick={handlePrint} className="bg-green-700 text-white p-2 rounded-lg shadow-md"><Printer size={16} /></button>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

const EditorContent: React.FC<{
  activeSection: string;
  setActiveSection: (section: string) => void;
  data: AppData;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  updateData: (field: keyof AppData, val: any) => void;
  updateNested: (parent: 'skills', field: string, val: any) => void;
  showToast: (msg: string, type?: string) => void;
  handleAutoSave: (delay?: number) => void;
  teachersList: Teacher[];
}> = ({ activeSection, setActiveSection, data, setData, updateData, updateNested, showToast, handleAutoSave, teachersList }) => {
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean, id: number | null }>({ isOpen: false, id: null });
  const [profileImgLoading, setProfileImgLoading] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const currentTime = new Date().toTimeString().slice(0, 5);

  const [logForm, setLogForm] = useState<WeeklyLog>({
    id: 0, date: today, time: currentTime, place: '', type: '', objective: '',
    content: '', reflection: '', img1: '', img2: '', attendance: ''
  });

  const [schedForm, setSchedForm] = useState({ date: '', activity: '', place: '' });

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async (event) => {
      const base64 = (event.target?.result as string).split(',')[1];
      setProfileImgLoading(true);
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          body: JSON.stringify({
            action: "uploadImage",
            data: { mimeType: file.type, filename: `profile_${Date.now()}`, base64: base64 }
          })
        });
        const result = await res.json();
        if (result.status === 'success') {
          updateData('profileImage', result.url);
          showToast("Gambar profil berjaya dimuat naik!", "success");
          setTimeout(() => handleAutoSave(0), 100);
        } else {
          showToast(result.message || "Upload Gagal", "error");
        }
      } catch (err) {
        showToast("Ralat Upload: Sambungan terputus", "error");
      } finally {
        setProfileImgLoading(false);
      }
    };
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, imgIndex: 1 | 2) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async (event) => {
      const base64 = (event.target?.result as string).split(',')[1];
      const loadingField = imgIndex === 1 ? 'img1_loading' : 'img2_loading';
      setLogForm(prev => ({ ...prev, [loadingField]: true }));
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          body: JSON.stringify({
            action: "uploadImage",
            data: { mimeType: file.type, filename: `log_${Date.now()}_${imgIndex}`, base64: base64 }
          })
        });
        const result = await res.json();
        if (result.status === 'success') {
          setLogForm(prev => ({ ...prev, [`img${imgIndex}`]: result.url, [loadingField]: false }));
          showToast("Gambar lampiran berjaya dimuat naik!", "success");
        } else {
          showToast(result.message || "Upload Gagal", "error");
          setLogForm(prev => ({ ...prev, [loadingField]: false }));
        }
      } catch (err) {
        showToast("Ralat Upload: Sambungan terputus", "error");
        setLogForm(prev => ({ ...prev, [loadingField]: false }));
      }
    };
  };

  const handleSaveLog = () => {
    if (!logForm.date) return showToast("Sila isi tarikh!", "error");
    let newLogs = logForm.id ? data.logs.map(l => l.id === logForm.id ? { ...logForm } : l) : [...data.logs, { ...logForm, id: Date.now() }];
    setData(p => ({ ...p, logs: newLogs }));
    setLogForm({ id: 0, date: today, time: currentTime, place: '', type: '', objective: '', content: '', reflection: '', img1: '', img2: '', attendance: '' });
    showToast(logForm.id ? "Laporan dikemaskini!" : "Laporan ditambah!", "success");
    handleAutoSave(500);
  };

  const handleDeleteItem = (type: 'achievements' | 'schedule', id: number) => {
    setData(p => ({ ...p, [type]: (p[type] as any[]).filter(i => i.id !== id) }));
    handleAutoSave(500);
  };

  switch (activeSection) {
    case 'cover': return (
      <div className="space-y-4 max-w-lg">
        <h2 className="text-xl font-bold mb-4 hidden md:block">1. Kulit Hadapan</h2>
        <Input label="Nama Sekolah" value={data.schoolName} onChange={(v: string) => updateData('schoolName', v)} />
        <Input label="Nama Murid" value={data.studentName} onChange={(v: string) => updateData('studentName', v)} />

        <div className="mb-3">
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Kelas</label>
          <select
            value={data.form}
            onChange={(e) => updateData('form', e.target.value)}
            className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-green-500 outline-none text-sm bg-white"
          >
            <option value="">-- Pilih Kelas --</option>
            {CLASS_LIST.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <Input label="No. Keahlian KRS" value={data.memberId} readOnly={true} className="bg-slate-100 cursor-not-allowed" />
      </div>
    );
    case 'biodata': return (
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-4">
        <div className="md:col-span-2 flex justify-between items-center mb-4 hidden md:flex"><h2 className="text-xl font-bold">2. Maklumat Peribadi</h2></div>
        <div className="space-y-4">
          <Input label="No. KP" value={data.ic} readOnly={true} className="bg-slate-50" />
          <Input label="Tarikh Lahir" type="date" value={data.dob} onChange={(v: string) => updateData('dob', v)} />
          <Input label="No. Telefon" value={data.phone} onChange={(v: string) => updateData('phone', v)} />
          <Input label="Nama Penjaga" value={data.guardian} onChange={(v: string) => updateData('guardian', v)} />
        </div>
        <div className="flex flex-col items-center">
          <label className="text-xs font-bold uppercase text-slate-500 mb-2 block w-full text-left">Gambar Murid</label>
          <div className="border-2 border-dashed border-slate-300 rounded-xl h-56 w-44 flex flex-col items-center justify-center relative bg-slate-50 overflow-hidden shadow-inner group">
            {data.profileImage ? (
              <>
                <img src={data.profileImage} className="h-full w-full object-cover" alt="Profil" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                  <label className="cursor-pointer bg-white/20 hover:bg-white/40 p-2 rounded-full backdrop-blur-sm transition"><Edit size={16} className="text-white" /><input type="file" className="hidden" accept="image/*" onChange={handleProfileImageUpload} /></label>
                  <button onClick={() => { updateData('profileImage', ''); handleAutoSave(500); }} className="bg-red-500/80 hover:bg-red-500 p-2 rounded-full backdrop-blur-sm transition"><X size={16} className="text-white" /></button>
                </div>
              </>
            ) : profileImgLoading ? (
              <span className="text-xs text-blue-500 flex flex-col items-center gap-2"><Loader2 className="animate-spin" /> Muat Naik...</span>
            ) : (
              <label className="cursor-pointer flex flex-col items-center w-full h-full justify-center hover:bg-slate-100 transition">
                <Camera className="text-slate-400 mb-2" size={32} />
                <span className="text-[10px] text-slate-500 font-bold px-4 text-center">Muat Naik Gambar</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleProfileImageUpload} />
              </label>
            )}
          </div>
        </div>
        <div className="md:col-span-2"><label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Alamat</label><textarea className="w-full border p-2 rounded text-sm outline-none focus:ring-2 focus:ring-green-500" rows={3} value={data.address} onChange={e => updateData('address', e.target.value)}></textarea></div>
        <div className="md:col-span-1">
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Guru Penasihat</label>
          <select
            value={data.teacher || ""}
            onChange={(e) => updateData('teacher', e.target.value)}
            className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-green-500 outline-none text-sm bg-white"
          >
            <option value="">-- Pilih Guru Penasihat --</option>
            {teachersList.map((t) => (
              <option key={t.email} value={t.email}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>
    );
    case 'info': return (
      <div className="space-y-6">
        <SectionHeader title="3. Visi & Misi" />
        <div className="bg-green-50 p-6 rounded-xl border-l-4 border-green-600 shadow-sm">
          <h3 className="font-bold text-green-900 mb-2 tracking-widest uppercase text-xs">VISI</h3>
          <p className="text-sm leading-relaxed text-slate-700">{STATIC_CONTENT.visi}</p>
        </div>
        <div className="bg-blue-50 p-6 rounded-xl border-l-4 border-blue-600 shadow-sm">
          <h3 className="font-bold text-blue-900 mb-2 tracking-widest uppercase text-xs">MISI</h3>
          <p className="text-sm leading-relaxed text-slate-700">{STATIC_CONTENT.misi}</p>
        </div>
        <div className="bg-yellow-50 p-6 rounded-xl border-l-4 border-yellow-600 shadow-sm">
          <h3 className="font-bold text-yellow-900 mb-2 tracking-widest uppercase text-xs">MOTO Pasukan</h3>
          <p className="text-sm font-bold tracking-[0.2em] text-slate-800 italic uppercase">{STATIC_CONTENT.moto}</p>
        </div>
      </div>
    );
    case 'logo': return (
      <div className="space-y-8">
        <SectionHeader title="4. Logo & Bendera" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          <div className="flex flex-col items-center p-6 border border-slate-100 rounded-2xl bg-slate-50/50 shadow-inner">
            <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Logo%20KRS%20Stroke.png" className="h-48 object-contain mb-4 drop-shadow-md" alt="Logo KRS" />
            <span className="text-xs font-black uppercase text-green-900 tracking-widest">Logo Rasmi KRS</span>
          </div>
          <div className="flex flex-col items-center p-6 border border-slate-100 rounded-2xl bg-slate-50/50 shadow-inner">
            <img src="https://raw.githubusercontent.com/firdaushadi442/cloud/refs/heads/main/Bendera%20KRS.png" className="h-48 object-contain border border-slate-300 mb-4 shadow-sm" alt="Bendera KRS" />
            <span className="text-xs font-black uppercase text-green-900 tracking-widest">Bendera Rasmi KRS</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-slate-600 border-b pb-2 uppercase tracking-wider">Huraian Warna & Simbol</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
            <div className="space-y-2">
              <p><strong>Perisai:</strong> Benteng pertahanan diri daripada gejala tidak sihat.</p>
              <p><strong>Bulan & Bintang:</strong> Agama Islam sebagai agama rasmi Persekutuan Malaysia.</p>
            </div>
            <div className="space-y-2">
              <p><strong>Dua tangkai padi:</strong> Melambangkan kematangan dan jati diri.</p>
              <p><strong>Buku & Meja:</strong> Melambangkan peranan institusi pendidikan.</p>
            </div>
          </div>
        </div>
      </div>
    );
    case 'song': return (
      <div className="space-y-8">
        <SectionHeader title="5. Lagu & Ikrar" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-green-800 mb-4 flex items-center gap-2 uppercase text-xs tracking-widest border-b pb-2"><Music size={16} /> Lagu KRS</h3>
            <pre className="text-[11px] sm:text-xs whitespace-pre-line leading-relaxed italic text-slate-700 font-medium">{STATIC_CONTENT.lagu}</pre>
            <div className="mt-6 pt-6 border-t border-slate-200">
              <audio controls className="w-full h-10"><source src={KRS_AUDIO_URL} type="audio/mpeg" /></audio>
            </div>
          </div>
          <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-green-800 mb-4 uppercase text-xs tracking-widest border-b pb-2">Ikrar KRS</h3>
            <pre className="text-[11px] sm:text-xs whitespace-pre-line leading-relaxed font-semibold text-slate-700">{STATIC_CONTENT.ikrar}</pre>
          </div>
        </div>
      </div>
    );
    case 'org': return (
      <div className="space-y-4 max-w-2xl">
        <SectionHeader title="6. Carta Organisasi" />
        <Input label="Penaung (Pengetua)" value={data.principal} onChange={(v: string) => updateData('principal', v)} />
        <Input label="Guru Penasihat" value={data.teacherAdvisor} onChange={(v: string) => updateData('teacherAdvisor', v)} />
        <Input label="Pengerusi" value={data.chairman} onChange={(v: string) => updateData('chairman', v)} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Setiausaha" value={data.secretary} onChange={(v: string) => updateData('secretary', v)} />
          <Input label="Bendahari" value={data.treasurer} onChange={(v: string) => updateData('treasurer', v)} />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Ahli Jawatankuasa (AJK)</label>
          <textarea
            className="w-full border border-slate-300 p-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-500 bg-white"
            rows={6}
            placeholder="Senaraikan AJK dan jawatan mereka..."
            value={data.committee}
            onChange={e => updateData('committee', e.target.value)}
          ></textarea>
        </div>
      </div>
    );
    case 'rules': return (
      <div className="space-y-6">
        <SectionHeader title="7. Peraturan Pasukan" />
        {STATIC_CONTENT.rules.map((rule, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-800 text-[11px] sm:text-xs uppercase tracking-wider">{rule.title}</h3>
            </div>
            <div className="p-4">
              <ul className="space-y-2.5">
                {rule.items.map((item, i) => (
                  <li key={i} className="flex gap-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-green-600 flex-shrink-0"></div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    );
    case 'schedule': return (
      <div>
        <SectionHeader title="8. Perancangan Aktiviti" />
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 mb-8 shadow-sm">
          <h3 className="font-bold text-xs text-slate-700 mb-4 uppercase tracking-widest border-b pb-2">Tambah Aktiviti Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Minggu / Tarikh" value={schedForm.date} onChange={(v) => setSchedForm(p => ({ ...p, date: v }))} />
            <Input label="Aktiviti" value={schedForm.activity} onChange={(v) => setSchedForm(p => ({ ...p, activity: v }))} />
            <Input label="Tempat" value={schedForm.place} onChange={(v) => setSchedForm(p => ({ ...p, place: v }))} />
          </div>
          <button
            onClick={() => {
              if (schedForm.date && schedForm.activity) {
                setData(p => ({ ...p, schedule: [...p.schedule, { id: Date.now(), ...schedForm }] }));
                setSchedForm({ date: '', activity: '', place: '' });
                handleAutoSave(500);
                showToast("Jadual ditambah!");
              }
            }}
            className="mt-4 bg-green-800 text-white px-6 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-green-700 transition"
          >
            Tambah ke Jadual
          </button>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold text-slate-700 uppercase text-[10px]">Tarikh/Minggu</th>
                <th className="px-4 py-3 font-bold text-slate-700 uppercase text-[10px]">Aktiviti</th>
                <th className="px-4 py-3 font-bold text-slate-700 uppercase text-[10px]">Tempat</th>
                <th className="px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.schedule.length > 0 ? data.schedule.map(s => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-bold">{s.date}</td>
                  <td className="px-4 py-3">{s.activity}</td>
                  <td className="px-4 py-3">{s.place}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleDeleteItem('schedule', s.id)} className="text-red-400 p-1.5"><Trash2 size={16} /></button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400 italic">Tiada perancangan direkodkan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
    case 'logs': return (
      <div>
        <h2 className="text-xl font-bold mb-4 hidden md:block">9. Log Laporan Mingguan</h2>
        <div className="bg-blue-50 p-6 rounded-xl border border-blue-200 mb-8 shadow-sm">
          <h3 className="font-bold text-lg text-blue-900 mb-4">{logForm.id ? "Kemaskini Laporan" : "Tambah Laporan Baru"}</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Input label="Tarikh" type="date" value={logForm.date} onChange={(v: string) => setLogForm({ ...logForm, date: v })} />
            <Input label="Masa" type="time" value={logForm.time} onChange={(v: string) => setLogForm({ ...logForm, time: v })} />
          </div>
          <Input label="Tempat" value={logForm.place} onChange={(v: string) => setLogForm({ ...logForm, place: v })} />
          <Input label="Jenis Aktiviti" value={logForm.type} onChange={(v: string) => setLogForm({ ...logForm, type: v })} />
          <Input label="Objektif" value={logForm.objective} onChange={(v: string) => setLogForm({ ...logForm, objective: v })} />
          <div className="mt-3"><label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Ringkasan Aktiviti</label><textarea className="w-full border border-slate-300 p-2 rounded text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" rows={3} value={logForm.content} onChange={e => setLogForm({ ...logForm, content: e.target.value })}></textarea></div>
          <div className="mt-3"><label className="text-xs font-bold uppercase text-slate-500 mb-1 block">Refleksi Diri</label><textarea className="w-full border border-slate-300 p-2 rounded text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" rows={2} value={logForm.reflection} onChange={e => setLogForm({ ...logForm, reflection: e.target.value })}></textarea></div>
          <div className="mt-6"><label className="text-xs font-bold uppercase text-slate-500 mb-2 block">Muat Naik Gambar</label>
            <div className="grid grid-cols-2 gap-4">
              {([1, 2] as const).map(n => (
                <div key={n} className="border-2 border-dashed border-slate-300 rounded-lg h-32 flex flex-col items-center justify-center relative bg-white shadow-inner">
                  {logForm[`img${n}`] ? (
                    <>
                      <img src={logForm[`img${n}`]} className="h-full w-full object-cover rounded-lg" />
                      <button onClick={() => setLogForm(p => ({ ...p, [`img${n}`]: '' }))} className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow-lg"><X size={14} /></button>
                    </>
                  ) : logForm[`img${n}_loading`] ? (
                    <div className="flex flex-col items-center gap-1">
                      <Loader2 className="animate-spin text-blue-500" size={24} />
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center w-full h-full justify-center hover:bg-slate-50 transition">
                      <Camera className="text-slate-400 mb-1" size={24} />
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, n)} />
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>
          <button onClick={handleSaveLog} className="w-full mt-6 bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition"><Save size={18} /> Simpan Laporan</button>
        </div>
        <div className="space-y-4">
          {data.logs.map((log, idx) => (
            <div key={log.id} className="border border-slate-200 p-4 rounded-xl bg-white flex justify-between items-center shadow-sm">
              <div className="flex gap-4 items-center">
                <div className="bg-slate-100 w-10 h-10 rounded-full flex items-center justify-center font-bold text-slate-500">{data.logs.length - idx}</div>
                <div><h4 className="font-bold text-slate-800">{log.type || "Tanpa Tajuk"}</h4><p className="text-[10px] text-slate-500">{formatDateStr(log.date)}</p></div>
              </div>
              <div className="flex gap-1"><button onClick={() => setLogForm({ ...log, date: formatDateStr(log.date), time: formatTimeStr(log.time) })} className="text-blue-600 p-2 hover:bg-blue-50 rounded-lg"><Edit size={16} /></button><button onClick={() => setDeleteModal({ isOpen: true, id: log.id })} className="text-red-400 p-2 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button></div>
            </div>
          ))}
        </div>
        <DeleteModal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ isOpen: false, id: null })} onConfirm={() => { if (deleteModal.id) { setData(p => ({ ...p, logs: p.logs.filter(l => l.id !== deleteModal.id) })); setDeleteModal({ isOpen: false, id: null }); handleAutoSave(500); } }} />
      </div>
    );
    case 'skills': return (
      <div>
        <h2 className="text-xl font-bold mb-4 hidden md:block">10. Kemahiran</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
          {Object.keys(data.skills).map(key => (<label key={key} className={`flex items-center gap-3 cursor-pointer border p-3 rounded-xl transition shadow-sm ${data.skills[key] ? 'border-green-600 bg-green-50 text-green-900' : 'border-slate-200 bg-white'}`}><input type="checkbox" checked={data.skills[key]} onChange={(e) => { updateNested('skills', key, e.target.checked); handleAutoSave(500); }} className="w-4 h-4 text-green-600 rounded" /><span className="text-xs font-bold capitalize">{key}</span></label>))}
        </div>
        <textarea className="w-full border border-slate-300 p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500 bg-white" rows={4} placeholder="Catatan kemahiran..." value={data.skillsNotes} onChange={e => updateData('skillsNotes', e.target.value)}></textarea>
      </div>
    );
    case 'achievement': return (
      <div>
        <h2 className="text-xl font-bold mb-4 hidden md:block">11. Pencapaian</h2>
        <div className="bg-slate-100 p-6 rounded-2xl border border-slate-200 mb-6 shadow-inner">
          <Input id="ach_name" label="Penyertaan" />
          <div className="grid grid-cols-2 gap-4">
            <select id="ach_level" className="p-2 border border-slate-300 rounded text-sm bg-white">{ACH_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</select>
            <select id="ach_res" className="p-2 border border-slate-300 rounded text-sm bg-white">{ACH_RESULTS.map(r => <option key={r} value={r}>{r}</option>)}</select>
          </div>
          <button onClick={() => {
            const nameEl = document.getElementById('ach_name') as HTMLInputElement;
            const levelEl = document.getElementById('ach_level') as HTMLSelectElement;
            const resEl = document.getElementById('ach_res') as HTMLSelectElement;
            if (nameEl.value) {
              updateData('achievements', [...data.achievements, { id: Date.now(), name: nameEl.value, level: levelEl.value, result: resEl.value }]);
              nameEl.value = '';
              handleAutoSave(500);
            }
          }} className="mt-4 w-full bg-green-700 text-white py-2.5 rounded-lg text-sm font-bold">Tambah Rekod</button>
        </div>
        <div className="space-y-3">
          {data.achievements.map((item) => (
            <div key={item.id} className="flex justify-between items-center bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
              <div><h4 className="font-bold text-sm">{item.name}</h4><p className="text-[10px] text-slate-400 uppercase font-black">{item.level} • {item.result}</p></div>
              <button onClick={() => handleDeleteItem('achievements', item.id)} className="text-red-400 p-2"><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
      </div>
    );
    case 'closing': return (
      <div className="space-y-8">
        <h2 className="text-xl font-bold mb-4 hidden md:block">12. Penutup</h2>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <label className="block text-xs font-black uppercase text-slate-500 mb-3 border-b pb-2">Rumusan Murid</label>
          <textarea className="w-full border border-slate-300 p-4 rounded-xl text-sm outline-none focus:ring-2 focus:ring-green-500 bg-slate-50/30" rows={8} value={data.studentSummary} onChange={e => updateData('studentSummary', e.target.value)}></textarea>
        </div>
        <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-300">
          <label className="block text-xs font-black uppercase text-slate-400 mb-3 border-b border-slate-200 pb-2">Ulasan Guru</label>
          <div className="p-4 bg-white rounded-lg border border-slate-200 min-h-[100px] text-sm text-slate-600 italic">
            {data.teacherComment || "Menunggu semakan guru..."}
          </div>
        </div>
      </div>
    );
    default: return (
      <div className="p-20 flex flex-col items-center justify-center text-slate-300 italic">
        <AlertTriangle size={48} className="mb-4 opacity-20" />
        <p>Bahagian ini sedang dalam pembinaan.</p>
        <button onClick={() => setActiveSection('cover')} className="mt-4 text-green-700 font-bold underline text-sm">Kembali</button>
      </div>
    );
  }
}
