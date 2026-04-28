// ============================================================
// BrightSmile Dental Clinic - Appointment Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * Helper: Convert time string to minutes
 */
const timeToMinutes = (time) => {
  const parts = time.split(':');
  return parseInt(parts[0]) * 60 + parseInt(parts[1]);
};

/**
 * Helper: Calculate end time from start + duration
 */
const calculateEndTime = (startTime, durationMin) => {
  const totalMinutes = timeToMinutes(startTime) + parseInt(durationMin);
  const h = Math.floor(totalMinutes / 60).toString().padStart(2, '0');
  const m = (totalMinutes % 60).toString().padStart(2, '0');
  return `${h}:${m}:00`;
};

/**
 * Helper: Check for appointment overlap (strict prevention)
 */
const checkOverlap = async (doctorId, date, startTime, endTime, excludeId = null) => {
  let query = `
    SELECT id FROM appointments 
    WHERE doctor_id = ? 
    AND appointment_date = ? 
    AND status != 'Cancelled'
    AND (
      (start_time < ? AND end_time > ?)
      OR (start_time >= ? AND start_time < ?)
      OR (end_time > ? AND end_time <= ?)
    )
  `;
  const params = [doctorId, date, endTime, startTime, startTime, endTime, startTime, endTime];

  if (excludeId) {
    query += ' AND id != ?';
    params.push(excludeId);
  }

  const [rows] = await pool.execute(query, params);
  return rows.length > 0;
};

/**
 * GET /api/appointments
 * Get all appointments with filters
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const { start, end, doctor_id, patient_id, status } = req.query;

    let query = `
      SELECT 
        a.id, a.appointment_date, a.start_time, a.end_time, a.duration,
        a.status, a.notes, a.created_at,
        p.id as patient_id, p.full_name as patient_name, p.phone as patient_phone,
        d.id as doctor_id, d.name as doctor_name,
        s.id as service_id, s.name as service_name, s.price as service_price,
        i.id as invoice_id, i.status as invoice_status, i.amount, i.amount_paid
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN doctors d ON a.doctor_id = d.id
      JOIN services s ON a.service_id = s.id
      LEFT JOIN invoices i ON a.id = i.appointment_id
      WHERE 1=1
    `;
    const params = [];

    if (start) {
      query += ' AND a.appointment_date >= ?';
      params.push(start);
    }
    if (end) {
      query += ' AND a.appointment_date <= ?';
      params.push(end);
    }
    if (doctor_id) {
      query += ' AND a.doctor_id = ?';
      params.push(doctor_id);
    }
    if (patient_id) {
      query += ' AND a.patient_id = ?';
      params.push(patient_id);
    }
    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    query += ' ORDER BY a.appointment_date ASC, a.start_time ASC';

    const [rows] = await pool.execute(query, params);

    // Format for FullCalendar
    const events = rows.map((row) => ({
      id: row.id.toString(),
      title: `${row.patient_name} - ${row.service_name}`,
      start: `${row.appointment_date.toISOString().split('T')[0]}T${row.start_time}`,
      end: `${row.appointment_date.toISOString().split('T')[0]}T${row.end_time}`,
      extendedProps: {
        patient_id: row.patient_id,
        patient_name: row.patient_name,
        patient_phone: row.patient_phone,
        doctor_id: row.doctor_id,
        doctor_name: row.doctor_name,
        service_id: row.service_id,
        service_name: row.service_name,
        service_price: row.service_price,
        status: row.status,
        notes: row.notes,
        duration: row.duration,
        invoice_id: row.invoice_id,
        invoice_status: row.invoice_status,
        amount: row.amount,
        amount_paid: row.amount_paid,
        appointment_date: row.appointment_date,
        start_time: row.start_time,
        end_time: row.end_time,
      },
      backgroundColor: getStatusColor(row.status),
      borderColor: getStatusColor(row.status),
      textColor: '#ffffff',
    }));

    res.json({
      success: true,
      data: events,
      raw: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/:id
 * Get single appointment
 */
const getAppointmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        a.*, 
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price,
        i.id as invoice_id, i.status as invoice_status, i.amount, i.amount_paid
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       LEFT JOIN invoices i ON a.id = i.appointment_id
       WHERE a.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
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
 * POST /api/appointments
 * Create new appointment with strict overlap prevention
 */
const createAppointment = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      patient_id,
      doctor_id,
      service_id,
      appointment_date,
      start_time,
      duration,
      notes,
    } = req.body;

    // Validate required fields
    if (!patient_id || !doctor_id || !service_id || !appointment_date || !start_time || !duration) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'All fields are required: patient, doctor, service, date, start time, duration.',
      });
    }

    // Prevent past bookings
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const apptDate = new Date(appointment_date);

    if (apptDate < today) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cannot book appointments in the past.',
      });
    }

    // Get doctor info and validate working day/hours
    const [doctors] = await connection.execute(
      'SELECT * FROM doctors WHERE id = ? AND is_active = 1',
      [doctor_id]
    );

    if (doctors.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or inactive.',
      });
    }

    const doctor = doctors[0];
    const workingDays = typeof doctor.working_days === 'string'
      ? JSON.parse(doctor.working_days)
      : doctor.working_days;

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = dayNames[apptDate.getDay()];

    if (!workingDays.includes(dayName)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Doctor does not work on ${dayName}s. Working days: ${workingDays.join(', ')}.`,
      });
    }

    // Calculate end time
    const endTime = calculateEndTime(start_time, duration);

    // Validate within working hours
    const workStart = timeToMinutes(doctor.work_start_time);
    const workEnd = timeToMinutes(doctor.work_end_time);
    const apptStart = timeToMinutes(start_time);
    const apptEnd = timeToMinutes(endTime);

    if (apptStart < workStart || apptEnd > workEnd) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Appointment must be within doctor working hours (${doctor.work_start_time} - ${doctor.work_end_time}).`,
      });
    }

    // Strict overlap prevention check
    const hasOverlap = await checkOverlap(doctor_id, appointment_date, start_time, endTime);

    if (hasOverlap) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked. Please choose a different time.',
      });
    }

    // Get service price
    const [services] = await connection.execute(
      'SELECT * FROM services WHERE id = ?',
      [service_id]
    );

    if (services.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Service not found.',
      });
    }

    // Create appointment
    const [apptResult] = await connection.execute(
      `INSERT INTO appointments 
        (patient_id, doctor_id, service_id, appointment_date, start_time, end_time, duration, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?)`,
      [patient_id, doctor_id, service_id, appointment_date, start_time, endTime, parseInt(duration), notes || null]
    );

    const appointmentId = apptResult.insertId;

    // Auto-create invoice
    await connection.execute(
      `INSERT INTO invoices 
        (appointment_id, patient_id, service_id, amount, amount_paid, payment_method, status, invoice_date)
       VALUES (?, ?, ?, ?, 0.00, 'Cash', 'Unpaid', ?)`,
      [appointmentId, patient_id, service_id, services[0].price, appointment_date]
    );

    await connection.commit();

    // Fetch the created appointment with full details
    const [newAppt] = await pool.execute(
      `SELECT a.*, 
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       WHERE a.id = ?`,
      [appointmentId]
    );

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully. Invoice generated automatically.',
      data: newAppt[0],
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * PUT /api/appointments/:id
 * Update appointment (supports drag & drop rescheduling)
 */
const updateAppointment = async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const {
      patient_id,
      doctor_id,
      service_id,
      appointment_date,
      start_time,
      duration,
      status,
      notes,
    } = req.body;

    // Fetch existing
    const [existing] = await connection.execute(
      'SELECT * FROM appointments WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const appt = existing[0];
    const newDate = appointment_date || appt.appointment_date.toISOString().split('T')[0];
    const newDoctorId = doctor_id || appt.doctor_id;
    const newStartTime = start_time || appt.start_time;
    const newDuration = duration || appt.duration;
    const newEndTime = calculateEndTime(newStartTime, newDuration);

    // Prevent past bookings if rescheduling
    if (appointment_date || start_time) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const apptDate = new Date(newDate);

      if (apptDate < today) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Cannot reschedule to a past date.',
        });
      }
    }

    // Validate doctor working days/hours if rescheduling
    if (appointment_date || doctor_id || start_time) {
      const [doctors] = await connection.execute(
        'SELECT * FROM doctors WHERE id = ?',
        [newDoctorId]
      );

      if (doctors.length > 0) {
        const doctor = doctors[0];
        const workingDays = typeof doctor.working_days === 'string'
          ? JSON.parse(doctor.working_days)
          : doctor.working_days;

        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = dayNames[new Date(newDate).getDay()];

        if (!workingDays.includes(dayName)) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: `Doctor does not work on ${dayName}s.`,
          });
        }

        // Check working hours
        const workStart = timeToMinutes(doctor.work_start_time);
        const workEnd = timeToMinutes(doctor.work_end_time);
        const apptStart = timeToMinutes(newStartTime);
        const apptEnd = timeToMinutes(newEndTime);

        if (apptStart < workStart || apptEnd > workEnd) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: `Appointment must be within doctor working hours (${doctor.work_start_time} - ${doctor.work_end_time}).`,
          });
        }
      }

      // Check overlap (exclude current appointment)
      const hasOverlap = await checkOverlap(newDoctorId, newDate, newStartTime, newEndTime, id);

      if (hasOverlap) {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'This time slot conflicts with another appointment.',
        });
      }
    }

    await connection.execute(
      `UPDATE appointments SET 
        patient_id = ?, doctor_id = ?, service_id = ?,
        appointment_date = ?, start_time = ?, end_time = ?,
        duration = ?, status = ?, notes = ?
       WHERE id = ?`,
      [
        patient_id || appt.patient_id,
        newDoctorId,
        service_id || appt.service_id,
        newDate,
        newStartTime,
        newEndTime,
        parseInt(newDuration),
        status || appt.status,
        notes !== undefined ? notes : appt.notes,
        id,
      ]
    );

    // Update invoice date if rescheduling
    if (appointment_date) {
      await connection.execute(
        'UPDATE invoices SET invoice_date = ? WHERE appointment_id = ?',
        [newDate, id]
      );
    }

    // Update invoice if service changed
    if (service_id && service_id !== appt.service_id) {
      const [newService] = await connection.execute(
        'SELECT price FROM services WHERE id = ?',
        [service_id]
      );
      if (newService.length > 0) {
        await connection.execute(
          'UPDATE invoices SET service_id = ?, amount = ? WHERE appointment_id = ?',
          [service_id, newService[0].price, id]
        );
      }
    }

    await connection.commit();

    const [updated] = await pool.execute(
      `SELECT a.*, 
        p.full_name as patient_name,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       WHERE a.id = ?`,
      [id]
    );

    res.json({
      success: true,
      message: 'Appointment updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * DELETE /api/appointments/:id
 * Cancel/delete appointment
 */
const deleteAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(
      'SELECT * FROM appointments WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    // Check if invoice is paid
    const [invoice] = await pool.execute(
      'SELECT * FROM invoices WHERE appointment_id = ?',
      [id]
    );

    if (invoice.length > 0 && invoice[0].status === 'Paid') {
      // Just cancel, don't delete
      await pool.execute(
        "UPDATE appointments SET status = 'Cancelled' WHERE id = ?",
        [id]
      );

      return res.json({
        success: true,
        message: 'Appointment cancelled (invoice was paid, record preserved).',
      });
    }

    await pool.execute('DELETE FROM appointments WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Appointment deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/appointments/tomorrow
 * Get tomorrow's appointments
 */
const getTomorrowAppointments = async (req, res, next) => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const [rows] = await pool.execute(
      `SELECT 
        a.id, a.start_time, a.end_time, a.status, a.duration,
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       WHERE a.appointment_date = ? AND a.status != 'Cancelled'
       ORDER BY a.start_time ASC`,
      [tomorrowStr]
    );

    res.json({
      success: true,
      data: rows,
      date: tomorrowStr,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper: Get color by status
 */
const getStatusColor = (status) => {
  const colors = {
    Scheduled: '#3B82F6',
    Completed: '#10B981',
    Cancelled: '#EF4444',
    'No Show': '#F59E0B',
  };
  return colors[status] || '#6B7280';
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  getTomorrowAppointments,
};
