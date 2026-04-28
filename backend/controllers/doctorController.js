// ============================================================
// BrightSmile Dental Clinic - Doctor Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/doctors
 * Get all doctors
 */
const getAllDoctors = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT * FROM doctors ORDER BY name ASC`
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/doctors/:id
 * Get single doctor
 */
const getDoctorById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/doctors
 * Create new doctor
 */
const createDoctor = async (req, res, next) => {
  try {
    const {
      name,
      specialization,
      phone,
      email,
      working_days,
      work_start_time,
      work_end_time,
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Doctor name is required.',
      });
    }

    const workingDays = working_days || ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
    const startTime = work_start_time || '09:00:00';
    const endTime = work_end_time || '17:00:00';

    const [result] = await pool.execute(
      `INSERT INTO doctors (name, specialization, phone, email, working_days, work_start_time, work_end_time)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        specialization || null,
        phone || null,
        email || null,
        JSON.stringify(workingDays),
        startTime,
        endTime,
      ]
    );

    const [newDoctor] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Doctor created successfully.',
      data: newDoctor[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/doctors/:id
 * Update doctor
 */
const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      specialization,
      phone,
      email,
      working_days,
      work_start_time,
      work_end_time,
      is_active,
    } = req.body;

    const [existing] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    await pool.execute(
      `UPDATE doctors SET 
        name = ?, specialization = ?, phone = ?, email = ?,
        working_days = ?, work_start_time = ?, work_end_time = ?, is_active = ?
       WHERE id = ?`,
      [
        name || existing[0].name,
        specialization !== undefined ? specialization : existing[0].specialization,
        phone !== undefined ? phone : existing[0].phone,
        email !== undefined ? email : existing[0].email,
        working_days ? JSON.stringify(working_days) : existing[0].working_days,
        work_start_time || existing[0].work_start_time,
        work_end_time || existing[0].work_end_time,
        is_active !== undefined ? is_active : existing[0].is_active,
        id,
      ]
    );

    const [updated] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Doctor updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/doctors/:id
 * Delete doctor
 */
const deleteDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    // Check if doctor has future appointments
    const [futureAppts] = await pool.execute(
      `SELECT COUNT(*) as count FROM appointments 
       WHERE doctor_id = ? AND appointment_date >= CURDATE() AND status = 'Scheduled'`,
      [id]
    );

    if (futureAppts[0].count > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete doctor. They have ${futureAppts[0].count} upcoming appointment(s).`,
      });
    }

    await pool.execute('DELETE FROM doctors WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Doctor deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/doctors/:id/available-slots
 * Get available time slots for a doctor on a given date
 */
const getAvailableSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, duration } = req.query;

    if (!date || !duration) {
      return res.status(400).json({
        success: false,
        message: 'Date and duration are required.',
      });
    }

    const appointmentDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (appointmentDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book appointments in the past.',
      });
    }

    // Get doctor info
    const [doctors] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ? AND is_active = 1',
      [id]
    );

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or inactive.',
      });
    }

    const doctor = doctors[0];
    const workingDays = typeof doctor.working_days === 'string'
      ? JSON.parse(doctor.working_days)
      : doctor.working_days;

    // Check if the date is a working day
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[appointmentDate.getDay()];

    if (!workingDays.includes(dayName)) {
      return res.json({
        success: true,
        data: [],
        message: `Doctor does not work on ${dayName}s.`,
      });
    }

    // Get existing appointments for this doctor on this date
    const [existingAppointments] = await pool.execute(
      `SELECT start_time, end_time FROM appointments 
       WHERE doctor_id = ? AND appointment_date = ? AND status != 'Cancelled'
       ORDER BY start_time ASC`,
      [id, date]
    );

    // Generate time slots
    const durationMin = parseInt(duration);
    const startHour = parseInt(doctor.work_start_time.split(':')[0]);
    const startMin = parseInt(doctor.work_start_time.split(':')[1]);
    const endHour = parseInt(doctor.work_end_time.split(':')[0]);
    const endMin = parseInt(doctor.work_end_time.split(':')[1]);

    const workStartMinutes = startHour * 60 + startMin;
    const workEndMinutes = endHour * 60 + endMin;

    const slots = [];

    for (let currentMin = workStartMinutes; currentMin + durationMin <= workEndMinutes; currentMin += 15) {
      const slotEndMin = currentMin + durationMin;

      // Check overlap with existing appointments
      const startTime = minutesToTime(currentMin);
      const endTime = minutesToTime(slotEndMin);

      const hasOverlap = existingAppointments.some((appt) => {
        const apptStart = timeToMinutes(appt.start_time);
        const apptEnd = timeToMinutes(appt.end_time);
        return currentMin < apptEnd && slotEndMin > apptStart;
      });

      if (!hasOverlap) {
        slots.push({
          start_time: startTime,
          end_time: endTime,
          label: `${formatTime12h(startTime)} - ${formatTime12h(endTime)}`,
        });
      }
    }

    res.json({
      success: true,
      data: slots,
    });
  } catch (error) {
    next(error);
  }
};

// Helper functions
const timeToMinutes = (time) => {
  const parts = time.split(':');
  return parseInt(parts[0]) * 60 + parseInt(parts[1]);
};

const minutesToTime = (minutes) => {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}:00`;
};

const formatTime12h = (time) => {
  const [h, m] = time.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getAvailableSlots,
};
