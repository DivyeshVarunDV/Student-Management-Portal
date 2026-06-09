# Smart Classroom Management System

A comprehensive full-stack web application for intelligent classroom management, built with React frontend and Express.js backend.

## Features

- Modern React frontend with Tailwind CSS
- Express.js REST API backend with real-time capabilities
- Responsive design with mobile-first approach
- Smart attendance tracking with facial recognition
- Interactive digital whiteboard and screen sharing
- Real-time student engagement analytics
- Automated assignment distribution and grading
- Live polling and quiz management
- Classroom environment monitoring (temperature, lighting)
- AI-powered learning recommendations
- Clean and intuitive user interface

## Tech Stack

### Frontend
- React 19.1.0
- Tailwind CSS 4.1.11
- React Router DOM 7.6.3
- Vite (build tool)

### Backend
- Node.js
- Express.js 5.1.0
- CORS enabled for cross-origin requests

## Project Structure

```
SmartClassroomManagement/
├── frontend/                 # React frontend application
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── classroom/   # Classroom management components
│   │   │   ├── analytics/   # Analytics and reporting
│   │   │   ├── tools/       # Smart classroom tools
│   │   │   ├── Header.jsx   # Navigation header
│   │   │   └── BottomNav.jsx # Mobile navigation
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   ├── package.json
│   └── vite.config.js
├── backend/                  # Express.js backend
│   ├── server.js            # Main server file
│   ├── controllers/         # API controllers
│   ├── models/             # Data models
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd SmartClassroomManagement
```

2. Install backend dependencies
```bash
cd backend
npm install
```

3. Install frontend dependencies
```bash
cd ../frontend
npm install
```

### Running the Application

1. Start the backend server
```bash
cd backend
npm start
# or for development with auto-reload
npm run dev
```

2. Start the frontend development server
```bash
cd frontend
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173` (or the port shown in terminal)

## API Endpoints

### Student Management
- `GET /api/students` - Get all students
- `POST /api/students` - Add a new student
- `GET /api/students/:id` - Get a specific student
- `PUT /api/students/:id` - Update a student
- `DELETE /api/students/:id` - Delete a student

### Classroom Management
- `GET /api/classrooms` - Get all classrooms
- `POST /api/classrooms` - Create a new classroom
- `GET /api/classrooms/:id/status` - Get classroom status
- `PUT /api/classrooms/:id/environment` - Update environment settings

### Attendance & Analytics
- `POST /api/attendance/checkin` - Smart attendance check-in
- `GET /api/attendance/:classId` - Get attendance data
- `GET /api/analytics/engagement` - Get engagement metrics
- `GET /api/analytics/performance` - Get performance analytics

### Interactive Tools
- `POST /api/polls` - Create live poll
- `GET /api/polls/:id/results` - Get poll results
- `POST /api/assignments` - Distribute assignments
- `GET /api/whiteboard/:sessionId` - Get whiteboard session

## Development

### Frontend Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Backend Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the ISC License.