// ============================================================
// BrightSmile Dental Clinic - Appointments Module
// ============================================================

let calendar = null;
let currentAppointmentId = null;
let patients = [];
let doctors = [];
let services = [];

document.addEventListener('DOMContentLoaded', async () => {
  await loadDropdownData();
  initCalendar();
  loadClinicSettings();
  
  // Form submission
  document.getElementById('appointmentForm').addEventListener('submit', handleFormSubmit);
  
  // Service change - auto-set duration
  document.getElementById('serviceId').addEventListener('change', (e) => {
    const service = services.find(s => s.id == e.target.value);
    if (service) {
      document.getElementById('duration').value = service.default_duration;
    }
  });
});

// Load dropdown data
async function loadDropdownData() {
  try {
    const [patientsData, doctorsData, servicesData] = await Promise.all([
      apiRequest('/patients'),
      apiRequest('/doctors'),
      apiRequest('/services')
    ]);
    
    patients = patientsData?.data || [];
    doctors = doctorsData?.data || [];
    services = servicesData?.data || [];
    
    populateSelect('patientId', patients, 'full_name');
    populateSelect('doctorId', doctors.filter(d => d.is_active), 'name');
    populateSelect('serviceId', services.filter(s => s.is_active), 'name', (item) => `${item.name} (${item.default_duration} min)`);
  } catch (error) {
    console.error('Error loading dropdown data:', error);
  }
}

function populateSelect(id, items, textField, formatFn = null) {
  const select = document.getElementById(id);
  const currentValue = select.value;
  select.innerHTML = `<option value="">Select ${id.replace('Id', '').toLowerCase()}</option>`;
  
  items.forEach(item => {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = formatFn ? formatFn(item) : item[textField];
    select.appendChild(option);
  });
  
  select.value = currentValue;
}

// Initialize FullCalendar
function initCalendar() {
  const calendarEl = document.getElementById('calendar');
  
  calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'timeGridWeek',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    slotMinTime: '08:00:00',
    slotMaxTime: '19:00:00',
    allDaySlot: false,
    height: '100%',
    editable: true,
    selectable: true,
    selectMirror: true,
    nowIndicator: true,
    businessHours: {
      daysOfWeek: [0, 1, 2, 3, 4], // Sunday-Thursday
      startTime: '09:00',
      endTime: '17:00'
    },
    events: fetchEvents,
    eventClick: handleEventClick,
    eventDrop: handleEventDrop,
    select: handleDateSelect,
    eventContent: function(arg) {
      return {
        html: `
          <div class="fc-event-main-frame">
            <div class="fc-event-title-container">
              <div class="fc-event-title font-medium">${arg.event.title}</div>
            </div>
            <div class="fc-event-time text-xs opacity-80">${arg.timeText}</div>
          </div>
        `
      };
    }
  });
  
  calendar.render();
}

// Fetch events for calendar
async function fetchEvents(info, successCallback, failureCallback) {
  try {
    const data = await apiRequest(`/appointments?start=${info.startStr.split('T')[0]}&end=${info.endStr.split('T')[0]}`);
    if (data && data.success) {
      successCallback(data.data);
    } else {
      successCallback([]);
    }
  } catch (error) {
    failureCallback(error);
  }
}

// Handle event click
function handleEventClick(info) {
  currentAppointmentId = info.event.id;
  const props = info.event.extendedProps;
  
  const content = document.getElementById('viewContent');
  const statusColors = {
    'Scheduled': 'bg-blue-100 text-blue-700',
    'Completed': 'bg-green-100 text-green-700',
    'Cancelled': 'bg-red-100 text-red-700',
    'No Show': 'bg-amber-100 text-amber-700'
  };
  
  content.innerHTML = `
    <div class="flex items-center gap-4 pb-4 border-b border-gray-100">
      <div class="w-14 h-14 bg-gradient-to-br from-primary-100 to-dental-100 rounded-xl flex items-center justify-center">
        <span class="text-2xl font-bold text-primary-700">${props.patient_name.charAt(0)}</span>
      </div>
      <div>
        <h4 class="font-semibold text-gray-800 text-lg">${props.patient_name}</h4>
        <p class="text-sm text-gray-500">${props.patient_phone || 'No phone'}</p>
      </div>
      <span class="ml-auto px-3 py-1 rounded-full text-sm font-medium ${statusColors[props.status] || 'bg-gray-100'}">
        ${props.status}
      </span>
    </div>
    
    <div class="grid grid-cols-2 gap-4 text-sm">
      <div>
        <p class="text-gray-500 mb-1">Service</p>
        <p class="font-medium text-gray-800">${props.service_name}</p>
      </div>
      <div>
        <p class="text-gray-500 mb-1">Doctor</p>
        <p class="font-medium text-gray-800">${props.doctor_name}</p>
      </div>
      <div>
        <p class="text-gray-500 mb-1">Date</p>
        <p class="font-medium text-gray-800">${formatDate(props.appointment_date)}</p>
      </div>
      <div>
        <p class="text-gray-500 mb-1">Time</p>
        <p class="font-medium text-gray-800">${formatTime(props.start_time)} - ${formatTime(props.end_time)}</p>
      </div>
      <div>
        <p class="text-gray-500 mb-1">Duration</p>
        <p class="font-medium text-gray-800">${props.duration} minutes</p>
      </div>
      <div>
        <p class="text-gray-500 mb-1">Invoice</p>
        <p class="font-medium ${props.invoice_status === 'Paid' ? 'text-green-600' : props.invoice_status === 'Partial' ? 'text-amber-600' : 'text-red-600'}">
          ${props.invoice_status || 'Unpaid'}
        </p>
      </div>
    </div>
    
    ${props.notes ? `
      <div class="bg-gray-50 rounded-xl p-4">
        <p class="text-gray-500 text-sm mb-1">Notes</p>
        <p class="text-gray-800 text-sm">${props.notes}</p>
      </div>
    ` : ''}
  `;
  
  document.getElementById('viewModal').classList.remove('hidden');
}

// Handle drag & drop rescheduling
async function handleEventDrop(info) {
  const event = info.event;
  const props = event.extendedProps;
  
  try {
    const response = await apiRequest(`/appointments/${event.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        patient_id: props.patient_id,
        doctor_id: props.doctor_id,
        service_id: props.service_id,
        appointment_date: event.start.toISOString().split('T')[0],
        start_time: event.toISOString().split('T')[1].substring(0, 5),
        duration: props.duration,
        status: props.status,
        notes: props.notes
      })
    });
    
    if (!response || !response.success) {
      info.revert();
      alert(response?.message || 'Failed to reschedule');
    }
  } catch (error) {
    info.revert();
    alert('Error rescheduling appointment');
  }
}

// Handle date select
function handleDateSelect(info) {
  const date = info.start.toISOString().split('T')[0];
  const time = info.start.toISOString().split('T')[1].substring(0, 5);
  
  document.getElementById('appointmentId').value = '';
  document.getElementById('modalTitle').textContent = 'New Appointment';
  document.getElementById('appointmentDate').value = date;
  document.getElementById('startTime').value = time;
  document.getElementById('duration').value = 30;
  document.getElementById('status').value = 'Scheduled';
  document.getElementById('notes').value = '';
  document.getElementById('patientId').value = '';
  document.getElementById('doctorId').value = '';
  document.getElementById('serviceId').value = '';
  document.getElementById('formError').classList.add('hidden');
  
  document.getElementById('appointmentModal').classList.remove('hidden');
  calendar.unselect();
}

// Open appointment modal
function openAppointmentModal() {
  document.getElementById('appointmentId').value = '';
  document.getElementById('modalTitle').textContent = 'New Appointment';
  document.getElementById('appointmentForm').reset();
  document.getElementById('appointmentDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('status').value = 'Scheduled';
  document.getElementById('formError').classList.add('hidden');
  document.getElementById('appointmentModal').classList.remove('hidden');
}

// Close appointment modal
function closeAppointmentModal() {
  document.getElementById('appointmentModal').classList.add('hidden');
}

// Close view modal
function closeViewModal() {
  document.getElementById('viewModal').classList.add('hidden');
  currentAppointmentId = null;
}

// Edit current appointment
async function editCurrentAppointment() {
  if (!currentAppointmentId) return;
  
  closeViewModal();
  
  try {
    const data = await apiRequest(`/appointments/${currentAppointmentId}`);
    if (!data || !data.success) return;
    
    const appt = data.data;
    
    document.getElementById('appointmentId').value = appt.id;
    document.getElementById('modalTitle').textContent = 'Edit Appointment';
    document.getElementById('patientId').value = appt.patient_id;
    document.getElementById('doctorId').value = appt.doctor_id;
    document.getElementById('serviceId').value = appt.service_id;
    document.getElementById('appointmentDate').value = appt.appointment_date.split('T')[0];
    document.getElementById('startTime').value = appt.start_time.substring(0, 5);
    document.getElementById('duration').value = appt.duration;
    document.getElementById('status').value = appt.status;
    document.getElementById('notes').value = appt.notes || '';
    document.getElementById('formError').classList.add('hidden');
    
    document.getElementById('appointmentModal').classList.remove('hidden');
  } catch (error) {
    console.error('Error loading appointment:', error);
  }
}

// Delete current appointment
async function deleteCurrentAppointment() {
  if (!currentAppointmentId) return;
  
  if (!confirm('Are you sure you want to delete this appointment?')) return;
  
  try {
    const data = await apiRequest(`/appointments/${currentAppointmentId}`, {
      method: 'DELETE'
    });
    
    if (data && data.success) {
      closeViewModal();
      calendar.refetchEvents();
    } else {
      alert(data?.message || 'Failed to delete appointment');
    }
  } catch (error) {
    console.error('Error deleting appointment:', error);
  }
}

// Handle form submission
async function handleFormSubmit(e) {
  e.preventDefault();
  
  const formData = {
    patient_id: parseInt(document.getElementById('patientId').value),
    doctor_id: parseInt(document.getElementById('doctorId').value),
    service_id: parseInt(document.getElementById('serviceId').value),
    appointment_date: document.getElementById('appointmentDate').value,
    start_time: document.getElementById('startTime').value,
    duration: parseInt(document.getElementById('duration').value),
    status: document.getElementById('status').value,
    notes: document.getElementById('notes').value
  };
  
  const appointmentId = document.getElementById('appointmentId').value;
  const isUpdate = !!appointmentId;
  
  try {
    const data = await apiRequest(`/appointments${isUpdate ? '/' + appointmentId : ''}`, {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(formData)
    });
    
    if (data && data.success) {
      closeAppointmentModal();
      calendar.refetchEvents();
    } else {
      const errorEl = document.getElementById('formError');
      errorEl.textContent = data?.message || 'Failed to save appointment';
      errorEl.classList.remove('hidden');
    }
  } catch (error) {
    const errorEl = document.getElementById('formError');
    errorEl.textContent = 'Error saving appointment';
    errorEl.classList.remove('hidden');
  }
}

// Load clinic settings
async function loadClinicSettings() {
  try {
    const data = await apiRequest('/settings');
    if (data?.data) {
      if (data.data.clinic_name) {
        document.getElementById('sidebarClinicName').textContent = data.data.clinic_name.split(' ')[0];
      }
      if (data.data.logo_url) {
        document.getElementById('sidebarLogo').src = data.data.logo_url;
      }
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}
