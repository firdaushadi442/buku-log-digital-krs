
import React from 'react';
import { 
  Book, User, Shield, Music, Flag, Users, 
  FileText, Calendar, Award, PenTool, LogOut 
} from 'lucide-react';

export const API_URL = "https://script.google.com/macros/s/AKfycbwWk4TvniHWgrbMXhNdZGDwSzihZ1qyexlNqF2iyDxXb1O4X5-0TjbPTMW8jrt_LcVo/exec";

export const CLASS_LIST = ['1 Arif', '2 Arif', '3 Arif', '4 Arif', '5 Arif'];

export const ACH_LEVELS = ['Sekolah', 'Daerah', 'Negeri', 'Kebangsaan', 'Antarabangsa'];
export const ACH_RESULTS = ['Johan', 'Naib Johan', 'Tempat Ketiga', 'Tempat Keempat', 'Tempat Kelima', 'Saguhati', 'Penyertaan'];

export const SECTIONS = [
  { id: 'cover', label: '1. Kulit Hadapan', icon: Book },
  { id: 'biodata', label: '2. Maklumat Peribadi', icon: User },
  { id: 'info', label: '3. Visi & Misi', icon: Shield },
  { id: 'logo', label: '4. Logo & Bendera', icon: Flag },
  { id: 'song', label: '5. Lagu & Ikrar', icon: Music },
  { id: 'org', label: '6. Organisasi', icon: Users },
  { id: 'rules', label: '7. Peraturan', icon: FileText },
  { id: 'schedule', label: '8. Perancangan Aktiviti', icon: Calendar },
  { id: 'logs', label: '9. Log Mingguan', icon: PenTool },
  { id: 'skills', label: '10. Kemahiran', icon: Award },
  { id: 'achievement', label: '11. Pencapaian', icon: Award },
  { id: 'closing', label: '12. Penutup', icon: LogOut },
] as const;

export const STATIC_CONTENT = {
  visi: "Melahirkan pelajar cemerlang yang beriman, berakhlak mulia, berilmu dan berketrampilan guna tenaga mahir ke arah kecemerlangan negara.",
  misi: "Mewujudkan wadah pembinaan generasi pelajar melalui pelbagai aktiviti yang terancang dan bersistematik.",
  moto: "ILMU, IMAN DAN AMAL",
  ikrar: `Bahawasanya kami,\nKadet Remaja Sekolah Malaysia,\nBerjanji dan bersetia,\nAkan menyemai semangat patriotik,\nTetap berdisiplin, berakhlak mulia,\nBerilmu, beriman dan beramal.\nKami juga akan memupuk semangat,\nKasih sayang, hormat menghormati,\nSerta bersatu padu bersaudara,\nWawasan cita-cita kami,\nDemi agama, bangsa dan negara.`,
  lagu: `KADET REMAJA SEKOLAH\n\nKadet Remaja Sekolah\nMenuju satu ikatan bersaudara\nBersatu menjulang keamanan negara\nMenjayakan ilmu, iman dan amal\n\nMarilah kita membina peribadi\nMembentuk insan yang kreatif\nKe arah kecemerlangan diri\nSepanjang masa yang berterusan\n\nRemaja, sambutlah cabaran\nMenjadi bangsa Malaysia\nMaju dan cemerlang\nRemaja berwawasan\nJangan kita lupa kepada Pencipta\n\nRemaja, hayati budaya\nIlmu, iman dan amal\nKekalkan di hati dan jiwamu\nWawasan Kadet Remaja Sekolah`,
  rules: [
    {
      title: "1. Etika Pemakaian & Penampilan",
      items: [
        "Wajib memakai pakaian seragam yang lengkap and kemas (Uniform No. 3 atau No. 4) semasa perjumpaan rasmi.",
        "Memakai beret berwarna 'Sherwood Dark Green' dengan lencana di sebelah kanan.",
        "Baju dan seluar mestilah berwarna 'Sherwood Dark Green'. Baju hendaklah dimasukkan ke dalam seluar (tuck-in).",
        "Kasut kulit/PVC hitam atau but spike (spike boot) dipakai bersama stokin hitam.",
        "Rambut pelajar lelaki mestilah pendek dan kemas (Smart Cut). Pelajar perempuan mestilah bertudung hijau (Sherwood Dark Green).",
        "Pemakaian aksesori seperti rantai, gelang, dan cincin adalah dilarang sama sekali."
      ]
    },
    {
      title: "2. Kehadiran & Masa",
      items: [
        "Kehadiran adalah wajib bagi setiap perjumpaan kokurikulum dan aktiviti yang dijadualkan.",
        "Ahli dikehendaki berada di tempat perjumpaan sekurang-kurangnya 10 minit sebelum aktiviti bermula.",
        "Sebarang ketidakhadiran mestilah dimaklumkan kepada guru penasihat beserta surat tunjuk sebab atau sijil sakit yang sah."
      ]
    },
    {
      title: "3. Tatatertib & Disiplin",
      items: [
        "Sentiasa menghormati guru, pegawai kanan, dan rakan-rakan kadet lain.",
        "Wajib memberi tabik hormat kepada pegawai atasan semasa berpakaian seragam.",
        "Mematuhi segala arahan yang diberikan oleh ketua platun dan guru penasihat.",
        "Dilarang merokok, bergaduh, membuli, atau terlibat dengan sebarang gejala sosial yang mencemarkan nama baik pasukan.",
        "Sentiasa menjaga tingkah laku, bersopan santun, and mengamalkan nilai-nilai murni."
      ]
    }
  ]
};
