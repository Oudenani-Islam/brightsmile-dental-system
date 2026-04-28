-- ============================================================
-- BrightSmile Dental Clinic - Seed Data
-- ============================================================

USE brightsmile_dental;

-- ============================================================
-- Clinic Settings
-- ============================================================
INSERT INTO clinic_settings (clinic_name, logo_url) VALUES (
  'BrightSmile Dental Clinic',
  'https://st3.depositphotos.com/7109552/14075/v/450/depositphotos_140755790-stock-illustration-dental-dentist-logo-design.jpg'
) ON DUPLICATE KEY UPDATE id = id;

-- ============================================================
-- Admin User (password: 1234, bcrypt hashed)
-- ============================================================
INSERT INTO admin_users (username, password_hash) VALUES (
  'dr123',
  '$2b$10$rQZ9uAVSX2L7mK3dK1vPOuGxQnZ8tYwE1kJhF5mN2pR6sL0vA7iCe'
) ON DUPLICATE KEY UPDATE id = id;

-- ============================================================
-- Doctors
-- ============================================================
INSERT INTO doctors (name, specialization, phone, email, working_days, work_start_time, work_end_time) VALUES
('Dr Mohammed', 'General Dentistry', '+966-50-001-0001', 'mohammed@brightsmile.com', '["Sunday","Monday","Tuesday","Wednesday","Thursday"]', '09:00:00', '17:00:00'),
('Dr Ahmed', 'Orthodontics', '+966-50-001-0002', 'ahmed@brightsmile.com', '["Sunday","Monday","Tuesday","Wednesday","Thursday"]', '09:00:00', '17:00:00'),
('Dr Sara', 'Oral Surgery', '+966-50-001-0003', 'sara@brightsmile.com', '["Sunday","Monday","Tuesday","Wednesday","Thursday"]', '09:00:00', '17:00:00');

-- ============================================================
-- Patients
-- ============================================================
INSERT INTO patients (full_name, phone, email, gender, notes) VALUES
('Mohammed Abdullah', '+966-55-100-0001', 'mohammed.a@email.com', 'Male', 'Regular checkups, no allergies'),
('Fatima Hassan', '+966-55-100-0002', 'fatima.h@email.com', 'Female', 'Sensitive teeth, use mild products'),
('Khalid Ibrahim', '+966-55-100-0003', 'khalid.i@email.com', 'Male', 'Requires X-ray before procedures'),
('Noura Saeed', '+966-55-100-0004', 'noura.s@email.com', 'Female', 'Dental anxiety, needs extra care');

-- ============================================================
-- Services
-- ============================================================
INSERT INTO services (name, price, default_duration, description) VALUES
('Teeth Cleaning', 150.00, 30, 'Professional dental cleaning and polishing'),
('Tooth Filling', 250.00, 45, 'Composite resin tooth filling'),
('Tooth Extraction', 350.00, 60, 'Simple or surgical tooth extraction'),
('Dental Implant', 2500.00, 90, 'Full dental implant placement procedure');

-- ============================================================
-- Future Appointments (Sunday-Thursday, 9AM-5PM)
-- Using dates relative to future dates
-- Note: Replace these dates with actual future dates before running
-- ============================================================

-- Week 1 appointments
INSERT INTO appointments (patient_id, doctor_id, service_id, appointment_date, start_time, end_time, duration, status, notes) VALUES
(1, 1, 1, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 1 DAY), '09:00:00', '09:30:00', 30, 'Scheduled', 'Regular cleaning appointment'),
(2, 2, 2, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 1 DAY), '10:00:00', '10:45:00', 45, 'Scheduled', 'Filling for upper molar'),
(3, 3, 3, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 2 DAY), '09:00:00', '10:00:00', 60, 'Scheduled', 'Wisdom tooth extraction'),
(4, 1, 4, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 2 DAY), '11:00:00', '12:30:00', 90, 'Scheduled', 'Implant placement consultation');

-- Week 2 appointments
INSERT INTO appointments (patient_id, doctor_id, service_id, appointment_date, start_time, end_time, duration, status, notes) VALUES
(2, 1, 1, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 7 DAY), '09:00:00', '09:30:00', 30, 'Scheduled', 'Follow-up cleaning'),
(1, 2, 2, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 7 DAY), '10:00:00', '10:45:00', 45, 'Scheduled', 'Second filling session'),
(3, 3, 4, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 8 DAY), '13:00:00', '14:30:00', 90, 'Scheduled', 'Implant procedure'),
(4, 2, 3, DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 9 DAY), '14:00:00', '15:00:00', 60, 'Scheduled', 'Molar extraction');

-- Tomorrow's appointments for widget
INSERT INTO appointments (patient_id, doctor_id, service_id, appointment_date, start_time, end_time, duration, status, notes) VALUES
(1, 1, 1, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00', '09:30:00', 30, 'Scheduled', 'Tomorrow cleaning'),
(3, 2, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '10:45:00', 45, 'Scheduled', 'Tomorrow filling');

-- ============================================================
-- Sample Invoices (for existing appointments)
-- ============================================================
INSERT INTO invoices (appointment_id, patient_id, service_id, amount, amount_paid, payment_method, status, invoice_date) VALUES
(1, 1, 1, 150.00, 150.00, 'Cash', 'Paid', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 1 DAY)),
(2, 2, 2, 250.00, 0.00, 'Cash', 'Unpaid', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 1 DAY)),
(3, 3, 3, 350.00, 200.00, 'Cash', 'Partial', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 2 DAY)),
(4, 4, 4, 2500.00, 2500.00, 'Cash', 'Paid', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 2 DAY)),
(5, 2, 1, 150.00, 150.00, 'Cash', 'Paid', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 7 DAY)),
(6, 1, 2, 250.00, 100.00, 'Cash', 'Partial', DATE_ADD(CURDATE(), INTERVAL (8 - WEEKDAY(CURDATE()) + 7) % 7 + 7 DAY));
