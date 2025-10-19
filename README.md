# 🎓 Smart Study Planner - Enhanced Edition

A comprehensive, full-stack study planning application that revolutionizes how students organize and manage their academic journey. Built with modern technologies and enhanced with AI-powered features, gamification, and advanced analytics.

![Smart Study Planner](frontend/src/assets/hero-image.png)

## 🚀 Features

### 🔐 Authentication & Security
- **JWT-based Authentication**: Secure user registration and login
- **Password Security**: Bcrypt hashing with strength validation
- **Protected Routes**: Role-based access control

### 📚 Course Management
- **Course Creation**: Add courses with custom colors and descriptions
- **Progress Tracking**: Monitor study time and completion rates
- **Exam Scheduling**: Set and track important exam dates

### ✅ Advanced Task Management
- **Smart Prioritization**: Four-level priority system (low, medium, high, urgent)
- **Deadline Tracking**: Visual deadline indicators and alerts
- **Progress Monitoring**: Track estimated vs actual time spent
- **Course Integration**: Link tasks to specific courses

### 📅 Intelligent Scheduling
- **AI-Powered Generation**: Automatic schedule creation based on priorities
- **Adaptive Planning**: Considers deadlines, course hours, and user preferences
- **Weekly Views**: Comprehensive schedule visualization
- **Time Slot Management**: Flexible time block allocation

### 📊 Advanced Analytics
- **Study Statistics**: Comprehensive tracking of study hours and patterns
- **Progress Visualization**: Charts and graphs showing academic progress
- **Performance Insights**: Detailed analytics on productivity and focus
- **Goal Tracking**: Set and monitor academic goals

### 🎮 Gamification Elements
- **Achievement System**: Unlock badges for study milestones
- **Streak Tracking**: Monitor daily study consistency
- **Points & Levels**: Earn points and level up through studying
- **Progress Rewards**: Celebrate academic achievements

### ⏱️ Study Session Tracking
- **Real-time Timers**: Built-in Pomodoro-style study sessions
- **Focus Scoring**: Rate and track focus levels during study
- **Session Notes**: Add notes and reflections to study sessions
- **Automatic Logging**: Track actual vs planned study time

### 📈 Performance Dashboard
- **Real-time Stats**: Live updates on study progress
- **Weekly Analytics**: Detailed weekly performance reports
- **Course Progress**: Individual course completion tracking
- **Productivity Metrics**: Focus scores and efficiency tracking

## 🛠️ Technology Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **SQLAlchemy**: Powerful ORM for database operations
- **SQLite**: Lightweight database for development
- **Pydantic**: Data validation and settings management
- **JWT**: Secure authentication tokens
- **Bcrypt**: Password hashing and security

### Frontend
- **React 19**: Latest React with modern features
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Beautiful, accessible UI components
- **Lucide Icons**: Consistent icon system
- **React Router**: Client-side routing
- **Vite**: Fast build tool and development server

### Development Tools
- **Python 3.11**: Modern Python features
- **Node.js 22**: Latest Node.js runtime
- **pnpm**: Fast, efficient package manager
- **ESLint**: Code linting and quality
- **Git**: Version control

## 📁 Project Structure

```
smart-study-planner-enhanced/
├── backend/                    # FastAPI backend application
│   ├── app/
│   │   ├── routers/           # API route handlers
│   │   │   ├── auth.py        # Authentication endpoints
│   │   │   ├── users.py       # User management
│   │   │   ├── courses.py     # Course operations
│   │   │   ├── tasks.py       # Task management
│   │   │   ├── schedule.py    # Schedule generation
│   │   │   ├── analytics.py   # Analytics and stats
│   │   │   └── study_sessions.py # Study session tracking
│   │   ├── services/          # Business logic
│   │   │   └── scheduler.py   # AI scheduling algorithm
│   │   ├── models.py          # Database models
│   │   ├── schemas.py         # Pydantic schemas
│   │   ├── auth.py           # Authentication logic
│   │   ├── deps.py           # Dependencies
│   │   ├── db.py             # Database configuration
│   │   └── main.py           # FastAPI application
│   └── requirements.txt       # Python dependencies
├── frontend/                  # React frontend application
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   ├── ui/           # shadcn/ui components
│   │   │   └── Layout.jsx    # Main layout component
│   │   ├── pages/            # Page components
│   │   │   ├── Landing.jsx   # Landing page
│   │   │   ├── Login.jsx     # Login page
│   │   │   ├── Register.jsx  # Registration page
│   │   │   └── Dashboard.jsx # Main dashboard
│   │   ├── lib/              # Utility libraries
│   │   │   ├── api.js        # API client
│   │   │   └── auth.jsx      # Authentication context
│   │   ├── assets/           # Static assets
│   │   └── App.jsx           # Main application component
│   ├── package.json          # Node.js dependencies
│   └── vite.config.js        # Vite configuration
└── README.md                 # This file
```

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 22+
- pnpm (recommended) or npm

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the backend server**
   ```bash
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

   The API will be available at `http://localhost:8000`
   API documentation at `http://localhost:8000/docs`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install Node.js dependencies**
   ```bash
   pnpm install
   ```

3. **Start the development server**
   ```bash
   pnpm run dev --host
   ```

   The application will be available at `http://localhost:5173`

### Full Application Access

Once both servers are running:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 📖 Usage Guide

### Getting Started

1. **Registration**: Create a new account with email and secure password
2. **Dashboard**: Access your personalized study dashboard
3. **Add Courses**: Create courses with custom colors and descriptions
4. **Create Tasks**: Add assignments with deadlines and priorities
5. **Generate Schedule**: Use AI to create optimized study schedules
6. **Track Progress**: Monitor your study sessions and analytics

### Key Features

#### Study Sessions
- Click "Start Studying" to begin a timed study session
- Track focus levels and add session notes
- Automatic time logging and progress updates

#### Smart Scheduling
- Generate weekly schedules based on your courses and tasks
- AI considers deadlines, priorities, and available time
- Adaptive scheduling that learns from your patterns

#### Analytics Dashboard
- View comprehensive study statistics
- Track streaks, hours studied, and task completion
- Monitor course progress and performance trends

#### Goal Setting
- Set SMART academic goals
- Track progress with visual indicators
- Celebrate achievements and milestones

## 🔧 API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login-email` - User login
- `GET /users/me` - Get current user

### Courses
- `GET /courses` - List user courses
- `POST /courses` - Create new course
- `PUT /courses/{id}` - Update course
- `DELETE /courses/{id}` - Delete course

### Tasks
- `GET /tasks` - List user tasks
- `POST /tasks` - Create new task
- `PUT /tasks/{id}` - Update task
- `DELETE /tasks/{id}` - Delete task

### Study Sessions
- `POST /study-sessions` - Start study session
- `PUT /study-sessions/{id}/end` - End study session
- `GET /study-sessions/active` - Get active session

### Analytics
- `GET /analytics/stats` - User statistics
- `GET /analytics/weekly` - Weekly analytics
- `GET /analytics/courses` - Course progress

### Schedule
- `POST /schedule/generate` - Generate AI schedule
- `GET /schedule/week` - Get weekly schedule

## 🎨 Design System

### Color Palette
- **Primary**: Blue to Purple gradient (#3B82F6 to #8B5CF6)
- **Success**: Green (#10B981)
- **Warning**: Orange (#F59E0B)
- **Error**: Red (#EF4444)
- **Neutral**: Gray scale (#F9FAFB to #111827)

### Typography
- **Headings**: Inter font family, bold weights
- **Body**: Inter font family, regular weights
- **Code**: Monospace font family

### Components
- **Cards**: Elevated surfaces with subtle shadows
- **Buttons**: Gradient backgrounds with hover effects
- **Forms**: Clean inputs with validation states
- **Navigation**: Sidebar layout with active states

## 🔒 Security Features

### Authentication
- JWT tokens with expiration
- Secure password hashing with bcrypt
- Protected API routes
- Client-side route protection

### Data Protection
- Input validation and sanitization
- SQL injection prevention
- CORS configuration
- Secure headers

## 📊 Database Schema

### Users
- Personal information and authentication
- Study statistics and gamification data
- Preferences and settings

### Courses
- Course details and metadata
- Study time tracking
- Progress monitoring

### Tasks
- Task information and priorities
- Deadline management
- Completion tracking

### Study Sessions
- Time tracking and focus scores
- Session notes and metadata
- Performance analytics

### Schedule Entries
- AI-generated time blocks
- Course and task assignments
- Completion status

## 🚀 Deployment

### Production Setup

1. **Environment Variables**
   ```bash
   # Backend
   SECRET_KEY=your-production-secret-key
   DATABASE_URL=your-production-database-url
   
   # Frontend
   VITE_API_URL=your-production-api-url
   ```

2. **Database Migration**
   ```bash
   # Setup production database
   python -m alembic upgrade head
   ```

3. **Build Frontend**
   ```bash
   cd frontend
   pnpm run build
   ```

4. **Deploy Backend**
   ```bash
   # Using gunicorn for production
   gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
   ```

### Docker Deployment

```dockerfile
# Backend Dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# Frontend Dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "run", "preview"]
```

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **FastAPI**: For the excellent web framework
- **React**: For the powerful frontend library
- **Tailwind CSS**: For the utility-first CSS framework
- **shadcn/ui**: For the beautiful UI components
- **Lucide**: For the consistent icon system

## 📞 Support

For support, email support@smartstudyplanner.com or join our Discord community.

## 🔮 Roadmap

### Phase 1 (Current)
- ✅ Core functionality
- ✅ Authentication system
- ✅ Basic analytics
- ✅ Study session tracking

### Phase 2 (Next)
- 🔄 Mobile application (React Native)
- 🔄 Advanced AI features
- 🔄 Collaboration tools
- 🔄 Integration with external calendars

### Phase 3 (Future)
- 📅 Machine learning recommendations
- 📅 Social features and study groups
- 📅 Advanced gamification
- 📅 Enterprise features

---

**Built with ❤️ for students who want to excel academically**

