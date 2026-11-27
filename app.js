const STORAGE_KEY = "sapa_tech_unm_reports";

function getReports() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function generateAccessCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = (len) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `SAPA-${part(4)}-${part(4)}`;
}

function getLevelRecommendation(level) {
  const map = {
    "1": {
      label: "Level 1 — Verbal & Ringan",
      tindakan: "Edukasi & pengawasan internal via HMJ / BEM Fakultas serta konsultasi awal."
    },
    "2": {
      label: "Level 2 — Siber & Kontak Fisik",
      tindakan: "Pendampingan awal, Peer Support, dan layanan psikologis melalui PLP UNM."
    },
    "3": {
      label: "Level 3 — Relasi Kuasa & Ancaman Akademik",
      tindakan: "Penanganan resmi Satgas PPKS UNM, perlindungan hak akademik, dan advokasi hukum LBH Makassar."
    },
    "4": {
      label: "Level 4 — Kondisi Darurat",
      tindakan: "Prioritas medis/visum cepat, penyediaan Safe House, dan pendampingan darurat terpadu."
    }
  };
  return map[level] || map["1"];
}

// 1. Verifikasi NIM (NIM tidak disimpan ke laporan)
const formVerifikasi = document.getElementById("form-verifikasi");
const hasilKode = document.getElementById("hasil-kode");

formVerifikasi.addEventListener("submit", (e) => {
  e.preventDefault();
  const nimInput = document.getElementById("nim");
  const kontakInput = document.getElementById("kontak-aman");
  const cleanNim = nimInput.value.trim();

  if (!/^\d{9,12}$/.test(cleanNim)) {
    hasilKode.classList.remove("hidden");
    hasilKode.innerHTML = "<strong>Format NIM belum sesuai.</strong> Masukkan 9–12 digit angka NIM.";
    return;
  }

  const kodeUnik = generateAccessCode();
  // NIM direset/dihapus dari variabel kerja agar tidak ikut tersimpan
  nimInput.value = "";
  const kontakAman = kontakInput.value.trim() ? "Terdaftar (opsional)" : "Tidak dicantumkan";

  hasilKode.classList.remove("hidden");
  hasilKode.innerHTML = `
    <p><strong>Verifikasi Berhasil (NIM tidak disimpan).</strong></p>
    <p>Kode Akses Unik Anda: <strong>${kodeUnik}</strong></p>
    <p>Status Kontak Aman: ${kontakAman}</p>
    <p>Simpan kode ini untuk melapor dan memantau status aduan secara anonim.</p>
  `;

  document.getElementById("kode-akses-lapor").value = kodeUnik;
  document.getElementById("cari-kode").value = kodeUnik;
});

// Saran otomatis Level berdasarkan kata kunci di kronologi
const kronologiEl = document.getElementById("kronologi");
const levelSelectEl = document.getElementById("level-kasus");

kronologiEl.addEventListener("input", () => {
  const text = kronologiEl.value.toLowerCase();
  if (text.includes("ancaman jiwa") || text.includes("darurat") || text.includes("kekerasan berat") || text.includes("luka")) {
    levelSelectEl.value = "4";
  } else if (text.includes("nilai") || text.includes("skripsi") || text.includes("dosen") || text.includes("paksaan")) {
    levelSelectEl.value = "3";
  } else if (text.includes("chat") || text.includes("wa") || text.includes("pesan") || text.includes("raba") || text.includes("sentuh")) {
    levelSelectEl.value = "2";
  } else if (text.includes("catcalling") || text.includes("siulan") || text.includes("komentar")) {
    levelSelectEl.value = "1";
  }
});

// 2. Kirim Laporan
const formLapor = document.getElementById("form-lapor");
const rekomendasiTriage = document.getElementById("rekomendasi-triage");

formLapor.addEventListener("submit", (e) => {
  e.preventDefault();
  const kode = document.getElementById("kode-akses-lapor").value.trim().toUpperCase();
  const lokasi = document.getElementById("lokasi-kampus").value;
  const level = levelSelectEl.value;
  const kronologi = kronologiEl.value.trim();
  const fileInput = document.getElementById("bukti-file");
  const namaBukti = fileInput.files.length > 0 ? fileInput.files[0].name : "Tidak ada lampiran";

  const rec = getLevelRecommendation(level);
  const reports = getReports().filter((r) => r.kode !== kode);
  const newReport = {
    kode,
    lokasi,
    level,
    levelLabel: rec.label,
    tindakan: rec.tindakan,
    namaBukti,
    waktu: new Date().toLocaleString("id-ID"),
    status: "Diterima & Diklasifikasi Otomatis"
  };

  reports.push(newReport);
  saveReports(reports);

  rekomendasiTriage.classList.remove("hidden");
  rekomendasiTriage.innerHTML = `
    <p><strong>Laporan Tercatat dengan Kode: ${kode}</strong></p>
    <p><strong>Klasifikasi:</strong> ${rec.label}</p>
    <p><strong>Lokasi:</strong> ${lokasi} | <strong>Bukti:</strong> ${namaBukti}</p>
    <p><strong>Rekomendasi Penanganan:</strong> ${rec.tindakan}</p>
  `;

  formLapor.reset();
  document.getElementById("kode-akses-lapor").value = kode;
});

// 3. Pantau Status Aduan
const btnCari = document.getElementById("btn-cari");
const statusLaporan = document.getElementById("status-laporan");

btnCari.addEventListener("click", () => {
  const kodeCari = document.getElementById("cari-kode").value.trim().toUpperCase();
  const found = getReports().find((r) => r.kode === kodeCari);

  if (!found) {
    statusLaporan.innerHTML = `Tidak ditemukan laporan dengan kode <strong>${kodeCari || "-"}</strong>.`;
    return;
  }

  statusLaporan.innerHTML = `
    <p><strong>Kode Akses:</strong> ${found.kode}</p>
    <p><strong>Status:</strong> ${found.status}</p>
    <p><strong>Klasifikasi:</strong> ${found.levelLabel}</p>
    <p><strong>Area:</strong> ${found.lokasi} (${found.waktu})</p>
    <p><strong>Alur Tindak Lanjut:</strong> ${found.tindakan}</p>
  `;
});

// 4. Peta GIS Area UNM Makassar (Leaflet + Esri World Imagery)
const map = L.map("map").setView([-5.1846, 119.4317], 15);

L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri"
}).addTo(map);

// Penanda utama Kampus UNM
L.marker([-5.1846, 119.4317])
  .addTo(map)
  .bindPopup("<strong>Kampus UNM Makassar</strong><br/>Pusat pemetaan titik rawan & deteksi dini.");

const hotspots = [
  { name: "Hotspot: Area Fakultas Teknik", coords: [-5.1835, 119.4325], radius: 95, color: "#dc2626" },
  { name: "Titik Rawan: Lorong & Parkiran Minim Cahaya", coords: [-5.1862, 119.4302], radius: 85, color: "#ea580c" },
  { name: "Deteksi Dini: Area Perpustakaan & Sekitarnya", coords: [-5.1850, 119.4342], radius: 80, color: "#f59e0b" }
];

hotspots.forEach((spot) => {
  L.circle(spot.coords, {
    color: spot.color,
    fillColor: spot.color,
    fillOpacity: 0.35,
    radius: spot.radius
  })
    .addTo(map)
    .bindPopup(`<strong>${spot.name}</strong><br/>Pemetaan deteksi dini area kampus.`);
});