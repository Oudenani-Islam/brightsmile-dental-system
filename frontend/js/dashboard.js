// ============================================================
// BrightSmile Dental Clinic - Dashboard Module
// ============================================================

let revenueChartInstance = null;

// Load all dashboard data
async function loadDashboardData() {
  await Promise.all([
    loadStats(),
    loadTomorrowAppointments(),
    loadTodaySchedule(),
    loadRevenueChart()
  ]);
}

// Load dashboard statistics
async function loadStats() {
  try {
    const data = await apiRequest('/dashboard/stats');
    if (!data || !data.success) return;
    
    const stats = data.data;
    
    // Animate numbers
    animateNumber('totalPatients', stats.totalPatients || 0);
    animateNumber('todayAppointments', stats.todayAppointments || 0);
    document.getElementById('todayRevenue').textContent = formatCurrency(stats.todayRevenue || 0);
    document.getElementById('monthlyRevenue').textContent = formatCurrency(stats.monthlyRevenue || 0);
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Animate number counter
function animateNumber(elementId, targetValue) {
  const element = document.getElementById(elementId);
  const duration = 1000;
  const start = 0;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const current = Math.floor(start + (targetValue - start) * easeOut);
    
    element.textContent = current.toLocaleString();
    
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  
  requestAnimationFrame(update);
}

// Load tomorrow's appointments for widget
async function loadTomorrowAppointments() {
  try {
    const data = await apiRequest('/appointments/tomorrow');
    if (!data || !data.success) return;
    
    const appointments = data.data || [];
    const listContainer = document.getElementById('tomorrowAppointmentsList');
    const dateEl = document.getElementById('tomorrowDate');
    const badgeEl = document.getElementById('tomorrowBadge');
    
    // Update badge
    if (appointments.length > 0) {
      badgeEl.textContent = appointments.length;
      badgeEl.classList.remove('hidden');
    }
    
    // Update date
    if (data.date) {
      const date = new Date(data.date);
      dateEl.textContent = date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    }
    
    // Render list
    if (appointments.length === 0) {
      listContainer.innerHTML = `
        <div class="text-center py-8 text-gray-400">
          <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
          </svg>
          <p>No appointments scheduled</p>
        </div>
      `;
      return;
    }
    
    listContainer.innerHTML = appointments.slice(0, 5).map(appt => `
      <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
        <div class="w-10 h-10 bg-gradient-to-br from-primary-100 to-dental-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <span class="text-sm font-semibold text-primary-700">${appt.patient_name.charAt(0)}</span>
        </div>
        <div class="flex-1 min-w-0">
          <p class="font-medium text-gray-800 text-sm truncate">${appt.patient_name}</p>
          <p class="text-xs text-gray-500">${appt.service_name}</p>
        </div>
        <div class="text-right">
          <p class="text-sm font-medium text-gray-700">${formatTime(appt.start_time)}</p>
          <p class="text-xs text-gray-500">${appt.doctor_name}</p>
        </div>
      </div>
    `).join('');
    
    if (appointments.length > 5) {
      listContainer.innerHTML += `
        <p class="text-center text-sm text-gray-500 pt-2">
          +${appointments.length - 5} more appointments
        </p>
      `;
    }
  } catch (error) {
    console.error('Error loading tomorrow appointments:', error);
  }
}

// Load today's schedule
async function loadTodaySchedule() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const data = await apiRequest(`/appointments?start=${today}&end=${today}`);
    if (!data || !data.success) return;
    
    const appointments = data.raw || [];
    const tbody = document.getElementById('todaySchedule');
    
    if (appointments.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-8 text-center text-gray-400">
            No appointments scheduled for today
          </td>
        </tr>
      `;
      return;
    }
    
    const statusColors = {
      'Scheduled': 'bg-blue-100 text-blue-700',
      'Completed': 'bg-green-100 text-green-700',
      'Cancelled': 'bg-red-100 text-red-700',
      'No Show': 'bg-amber-100 text-amber-700'
    };
    
    tbody.innerHTML = appointments.slice(0, 5).map(appt => `
      <tr class="border-b border-gray-50 hover:bg-gray-50 transition-colors">
        <td class="py-3 pr-4">
          <span class="font-medium text-gray-800">${formatTime(appt.start_time)}</span>
          <span class="text-gray-400 text-xs ml-1">- ${formatTime(appt.end_time)}</span>
        </td>
        <td class="py-3 pr-4">
          <div class="font-medium text-gray-800">${appt.patient_name}</div>
          <div class="text-xs text-gray-500">${appt.patient_phone || ''}</div>
        </td>
        <td class="py-3 pr-4 text-gray-600">${appt.service_name}</td>
        <td class="py-3 pr-4 text-gray-600">${appt.doctor_name}</td>
        <td class="py-3">
          <span class="px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[appt.status] || 'bg-gray-100 text-gray-700'}">
            ${appt.status}
          </span>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    console.error('Error loading today schedule:', error);
  }
}

// Load revenue chart
async function loadRevenueChart() {
  try {
    const months = 6;
    const data = await apiRequest(`/dashboard/revenue?months=${months}`);
    if (!data || !data.success) return;
    
    const chartData = data.data || [];
    
    const labels = chartData.map(d => {
      const date = new Date(d.month + '-01');
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    });
    
    const revenues = chartData.map(d => d.revenue || 0);
    
    const ctx = document.getElementById('revenueChart').getContext('2d');
    
    if (revenueChartInstance) {
      revenueChartInstance.destroy();
    }
    
    revenueChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Revenue (SAR)',
          data: revenues,
          backgroundColor: 'rgba(14, 165, 233, 0.8)',
          borderColor: 'rgba(14, 165, 233, 1)',
          borderWidth: 0,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context) {
                return formatCurrency(context.parsed.y);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)',
              drawBorder: false
            },
            ticks: {
              callback: function(value) {
                return 'SAR ' + (value / 1000) + 'K';
              },
              font: { size: 11 }
            }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        }
      }
    });
  } catch (error) {
    console.error('Error loading revenue chart:', error);
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  loadDashboardData();
  
  // Chart period selector
  const chartPeriod = document.getElementById('chartPeriod');
  if (chartPeriod) {
    chartPeriod.addEventListener('change', loadRevenueChart);
  }
  
  // Load clinic settings
  loadClinicSettings();
});

// Load clinic settings for sidebar
async function loadClinicSettings() {
  try {
    const data = await apiRequest('/settings');
    if (data && data.success && data.data) {
      const settings = data.data;
      if (settings.clinic_name) {
        document.getElementById('sidebarClinicName').textContent = settings.clinic_name.split(' ')[0] || 'BrightSmile';
      }
      if (settings.logo_url) {
        document.getElementById('sidebarLogo').src = settings.logo_url;
      }
    }
  } catch (error) {
    console.error('Error loading clinic settings:', error);
  }
}
