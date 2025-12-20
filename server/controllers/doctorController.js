// controllers/doctorController.js
const { Pool } = require('pg');

// ✅ Config DB (pakai env biar aman)
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'dyraadoc_klinik',
  password: process.env.DB_PASS || '',
  port: process.env.DB_PORT || 5432,
});

// ✅ Helper: hari dalam bahasa Indonesia
function getHariIndonesia(date = new Date()) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[date.getDay()];
}

// ✅ Helper: cek jam dalam rentang
function isWithinTime(now, jamMulai, jamSelesai) {
  const [h1, m1] = jamMulai.split(':').map(Number);
  const [h2, m2] = jamSelesai.split(':').map(Number);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h1, m1, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h2, m2, 0);
  return now >= start && now <= end;
}

// ✅ Helper: cek libur nasional — fallback lokal
async function isLiburNasional(date = new Date()) {
  const y = date.getFullYear();
  const fixedHolidays = [
    `${y}-01-01`, `${y}-03-29`, `${y}-04-18`,
    `${y}-05-01`, `${y}-06-01`, `${y}-08-17`, `${y}-12-25`
  ];
  return fixedHolidays.includes(date.toISOString().split('T')[0]);
}

// ✅ Ambil semua dokter + jadwal dari DB
async function getDoctorsFromDB() {
  const client = await pool.connect();
  try {
    const res = await client.query(`
      SELECT d.id, d.nama, d.spesialis,
             JSON_AGG(
               JSON_BUILD_OBJECT(
                 'hari', s.hari::TEXT,
                 'jamMulai', TO_CHAR(s.jam_mulai, 'HH24:MI'),
                 'jamSelesai', TO_CHAR(s.jam_selesai, 'HH24:MI')
               ) ORDER BY s.hari, s.jam_mulai
             ) AS jadwal
      FROM doctors d
      LEFT JOIN schedules s ON d.id = s.doctor_id
      WHERE d.is_active = true
      GROUP BY d.id, d.nama, d.spesialis
      ORDER BY d.id;
    `);
    return res.rows.map(row => ({
      ...row,
      jadwal: row.jadwal.filter(j => j.hari) // filter null
    }));
  } finally {
    client.release();
  }
}

// ✅ Ambil dokter aktif hari ini & sekarang (real-time)
async function getActiveDoctors(doctors, now = new Date()) {
  const hariIni = getHariIndonesia(now);
  const isHoliday = await isLiburNasional(now);
  return doctors.filter(d =>
    d.jadwal?.some(j =>
      (j.hari === hariIni || (isHoliday && j.hari === 'Libur Nasional')) &&
      isWithinTime(now, j.jamMulai, j.jamSelesai)
    )
  );
}

// ✅ Ambil dokter jadwal hari ini
function getDoctorsToday(doctors, now = new Date()) {
  const hariIni = getHariIndonesia(now);
  return doctors.filter(d =>
    d.jadwal?.some(j => j.hari === hariIni || j.hari === 'Libur Nasional')
  );
}

// 🎯 GET /api/doctors/schedule
exports.getSchedule = async (req, res) => {
  try {
    const { mode } = req.query;
    const now = new Date();

    let doctors;
    try {
      doctors = await getDoctorsFromDB();
    } catch (dbErr) {
      console.error('❌ DB error → fallback hardcode');
      // ✅ Fallback hardcode (dari controller.js lama)
      const fallbackDoctors = [
        { id: 1, nama: "dr. Sad Omega Kencanawaty", spesialis: "Umum", jadwal: [{ hari: "Sabtu", jamMulai: "13:00", jamSelesai: "17:00" }, /* ... */ ] },
        { id: 2, nama: "dr. Haryo Hadiatho", spesialis: "Umum", jadwal: [{ hari: "Senin", jamMulai: "07:30", jamSelesai: "12:30" }, /* ... */ ] },
        // ... tambahkan semua 5 dokter
      ];
      doctors = fallbackDoctors;
    }

    let result = {
      success: true,
      timestamp: now.toISOString(),
      server: 'Dyraadoc v2.1 (PG + fallback)',
      source: doctors === fallbackDoctors ? 'fallback' : 'database'
    };

    switch (mode) {
      case 'active':
        const activeDoctors = await getActiveDoctors(doctors, now);
        const fallbackDoctors = activeDoctors.length === 0 
          ? getDoctorsToday(doctors, now)
          : null;
        return res.json({
          ...result,
          mode: 'active',
          hari: getHariIndonesia(now),
          waktu: now.toTimeString().slice(0, 5),
          count: activeDoctors.length,
          doctors: activeDoctors,
          ...(fallbackDoctors && { 
            fallback: true,
            message: "Tidak ada dokter sedang praktik. Menampilkan jadwal hari ini.",
            doctors: fallbackDoctors 
          })
        });

      case 'today':
        const todayDoctors = getDoctorsToday(doctors, now);
        return res.json({
          ...result,
          mode: 'today',
          hari: getHariIndonesia(now),
          count: todayDoctors.length,
          doctors: todayDoctors
        });

      default:
        return res.json({
          ...result,
          mode: 'all',
          count: doctors.length,
          doctors
        });
    }
  } catch (err) {
    console.error('❌ getSchedule error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Gagal memuat jadwal'
    });
  }
};

// 🎯 GET /api/doctors/schedule/:id
exports.getDoctorById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ success: false, error: 'ID dokter harus berupa angka positif' });
    }

    const client = await pool.connect();
    try {
      const resDB = await client.query(
        `SELECT d.id, d.nama, d.spesialis,
                JSON_AGG(
                  JSON_BUILD_OBJECT(
                    'hari', s.hari::TEXT,
                    'jamMulai', TO_CHAR(s.jam_mulai, 'HH24:MI'),
                    'jamSelesai', TO_CHAR(s.jam_selesai, 'HH24:MI')
                  ) ORDER BY s.hari, s.jam_mulai
                ) AS jadwal
         FROM doctors d
         LEFT JOIN schedules s ON d.id = s.doctor_id
         WHERE d.id = $1 AND d.is_active = true
         GROUP BY d.id, d.nama, d.spesialis`,
        [id]
      );
      if (resDB.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Dokter tidak ditemukan' });
      }
      const row = resDB.rows[0];
      const doctor = {
        ...row,
        jadwal: row.jadwal.filter(j => j.hari)
      };

      // Hitung status aktif real-time
      const now = new Date();
      const isActive = doctor.jadwal.some(j => {
        const isToday = j.hari === getHariIndonesia(now);
        return isToday && isWithinTime(now, j.jamMulai, j.jamSelesai);
      });

      res.json({
        success: true,
        timestamp: now.toISOString(),
        doctor: { ...doctor, isActive }
      });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ getDoctorById error:', err.message);
    res.status(500).json({ success: false, error: 'Gagal memuat data dokter' });
  }
};