# 🦷 BrightSmile Dental Clinic Management System

A comprehensive dental clinic management web application built with Node.js, Express, MySQL, and a modern vanilla JavaScript frontend.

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
- Database: MySQL (Render or external provider)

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

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- MySQL 8.0+ installed and running
- Git

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd BrightSmile-Dental-System
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```
   PORT=5000
   NODE_ENV=development
   
   # MySQL Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=brightsmile_dental
   
   # JWT Secret (generate a strong random string)
   JWT_SECRET=your_super_secret_jwt_key_min_32_chars
   
   # CORS - Frontend URL
   FRONTEND_URL=http://localhost:3000
   ```

4. **Create the database**
   ```bash
   mysql -u root -p < database/schema.sql
   ```

5. **Seed the database**
   ```bash
   mysql -u root -p < database/seed.sql
   ```

6. **Start the backend server**
   ```bash
   npm start
   # or for development with auto-restart
   npm run dev
   ```

7. **Access the application**
   - Backend API: http://localhost:5000
   - Frontend: Open `frontend/index.html` in a browser or serve with a local server
   - Default login: `dr123` / `1234`

## 🌐 Deployment

### Backend Deployment (Render)

1. **Create a MySQL database on Render** or use an external provider like PlanetScale

2. **Create a new Web Service on Render**
   - Connect your GitHub repository
   - Select the `BrightSmile-Dental-System` folder as the root
   - Build Command: `npm install`
   - Start Command: `npm start`

3. **Add Environment Variables in Render Dashboard**
   ```
   NODE_ENV=production
   PORT=5000
   DB_HOST=your-mysql-host
   DB_PORT=3306
   DB_USER=your-db-user
   DB_PASSWORD=your-db-password
   DB_NAME=brightsmile_dental
   JWT_SECRET=your-super-secret-jwt-key
   FRONTEND_URL=https://your-netlify-site.netlify.app
   ```

4. **Deploy the service**

### Frontend Deployment (Netlify)

1. **Prepare the frontend**
   - Ensure all API calls in `frontend/js/auth.js` point to your Render backend URL
   - Update the `API_URL` variable if needed

2. **Deploy to Netlify**
   - Drag and drop the `frontend` folder to Netlify
   - Or connect your GitHub repo and set build settings:
     - Build command: (leave empty, it's static HTML)
     - Publish directory: `frontend`

3. **Configure environment in Settings page**
   - After first login, go to Settings
   - Update "API Base URL" to your Render backend URL

## 🔐 Default Login Credentials

- **Username:** `dr123`
- **Password:** `1234`

The password is hashed in the database using bcrypt.

## 🗄️ Database Schema

The system uses the following tables:

- `clinic_settings` - Clinic name and logo
- `admin_users` - Admin authentication
- `doctors` - Doctor profiles and working hours
- `patients` - Patient records
- `services` - Dental services and pricing
- `appointments` - Appointment scheduling
- `invoices` - Payment tracking

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Dashboard
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/revenue?months=6` - Monthly revenue data

### Appointments
- `GET /api/appointments` - List appointments
- `GET /api/appointments/tomorrow` - Tomorrow's appointments
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Delete appointment

### Patients
- `GET /api/patients` - List patients
- `POST /api/patients` - Create patient
- `PUT /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient

### Doctors
- `GET /api/doctors` - List doctors
- `POST /api/doctors` - Create doctor
- `PUT /api/doctors/:id` - Update doctor
- `DELETE /api/doctors/:id` - Delete doctor

### Services
- `GET /api/services` - List services
- `POST /api/services` - Create service
- `PUT /api/services/:id` - Update service
- `DELETE /api/services/:id` - Delete service

### Invoices
- `GET /api/invoices` - List invoices
- `PUT /api/invoices/:id/payment` - Update payment

### Settings
- `GET /api/settings` - Get clinic settings
- `PUT /api/settings` - Update clinic settings

## 🎯 Business Rules

- **Working Days:** Sunday - Thursday (configurable per doctor)
- **Working Hours:** 9:00 AM - 5:00 PM (configurable per doctor)
- **Appointment Overlap:** Strict prevention - no double booking
- **Past Bookings:** Cannot create appointments in the past
- **Invoices:** Auto-generated after appointment creation
- **Payment Methods:** Cash only
- **Session Expiry:** 6 hours

## 🔧 Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check `.env` credentials match your MySQL configuration
- Ensure the database `brightsmile_dental` exists

### CORS Errors
- Update `FRONTEND_URL` in backend `.env` to match your frontend URL
- For local development, use `FRONTEND_URL=*`

### Session Expired Quickly
- JWT tokens expire after 6 hours by default
- Check server time is synchronized

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 📝 License

MIT License - feel free to use and modify for your dental clinic.

## 🤝 Support

For issues or questions, please check the troubleshooting section or create an issue in the repository.

---

Built with ❤️ for dental clinics everywhere.
