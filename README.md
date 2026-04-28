# 🦷 BrightSmile Dental Clinic Management System

![BrightSmile Dental](https://st3.depositphotos.com/7109552/14075/v/450/depositphotos_140755790-stock-illustration-dental-dentist-logo-design.jpg)

## ✨ Features

- **Dashboard** - Overview with key metrics, revenue charts, and tomorrow's appointments
- **Appointment Management** - FullCalendar integration with drag & drop rescheduling
- **Patient Management** - Complete CRUD with searchable list
- **Doctor Management** - Working hours and days configuration
- **Services Management** - Pricing and duration settings
- **Invoice System** - Automatic invoice generation with payment tracking
- **Authentication** - JWT-based with 6-hour session expiry
- **Clinic Settings** - Customizable clinic name and logo

## 🛠️ Tech Stack

**Backend:**
- Node.js
- Express.js
- MySQL2
- JWT Authentication
- Bcrypt.js

**Frontend:**
- HTML5
- Tailwind CSS
- Vanilla JavaScript
- FullCalendar
- Chart.js

**Deployment:**
- Backend: Render
- Frontend: Netlify
- Database: MySQL 
## 📁 Project Structure

```
BrightSmile-Dental-System/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection config
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── doctorController.js
│   │   ├── invoiceController.js
│   │   ├── patientController.js
│   │   ├── serviceController.js
│   │   └── settingsController.js
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── appointments.js
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   ├── doctors.js
│   │   ├── invoices.js
│   │   ├── patients.js
│   │   ├── services.js
│   │   └── settings.js
│   ├── seed/
│   │   └── seedAdmin.js         # Admin user seeder
│   └── server.js                # Main entry point
├── database/
│   ├── schema.sql               # Database schema
│   └── seed.sql                 # Sample data
├── frontend/
│   ├── index.html               # Login page
│   ├── pages/
│   │   ├── dashboard.html
│   │   ├── appointments.html
│   │   ├── tomorrow.html
│   │   ├── patients.html
│   │   ├── doctors.html
│   │   ├── services.html
│   │   ├── invoices.html
│   │   └── settings.html
│   ├── js/
│   │   ├── auth.js              # Auth utilities
│   │   ├── dashboard.js
│   │   └── appointments.js
│   ├── assets/                  # Static assets
│   └── css/                     # Additional styles
├── .env.example                 # Environment variables template
└── package.json
```

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 📝 License

MIT License - feel free to use and modify for your dental clinic.

Built with ❤️ for dental clinics everywhere.
