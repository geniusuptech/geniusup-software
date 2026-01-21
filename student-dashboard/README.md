# Student Dashboard

A comprehensive student portal interface built with React and TypeScript, designed to complement the GeniusUp dashboard system.

## 🎓 Features

### Core Functionality
- **Student Authentication** - Secure login with demo credentials
- **Dashboard Overview** - Academic stats, progress tracking, and quick actions
- **Course Management** - View enrolled courses, progress, and schedules
- **Assignment Tracking** - Upcoming assignments, submissions, and deadlines
- **Grade Monitoring** - Academic performance and GPA tracking
- **Schedule Management** - Class schedules and calendar integration
- **Notifications** - Important announcements and reminders
- **Messages** - Communication with instructors and peers

### Design Features
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- **Consistent Branding** - Matches GeniusUp color scheme (`#1E71B8`)
- **Modern UI** - Clean, intuitive interface with Tailwind CSS
- **Accessibility** - WCAG compliant with keyboard navigation support

## 🚀 Quick Start

### Demo Credentials
- **Email**: Any valid email address
- **Password**: `Student-123`

### Using in Your Project

```tsx
import { StudentApp } from './student-dashboard';

function App() {
  return <StudentApp />;
}
```

### Individual Components

```tsx
import { 
  StudentDashboardPage, 
  CourseCard, 
  AssignmentCard,
  studentApi 
} from './student-dashboard';

// Use components individually
const MyCourses = () => {
  return (
    <CourseCard
      title="Advanced Mathematics"
      instructor="Dr. Johnson"
      progress={85}
      nextClass="Mon, 2:00 PM"
    />
  );
};
```

## 📁 Project Structure

```
student-dashboard/
├── components/
│   ├── common/              # Reusable UI components
│   │   ├── CourseCard.tsx
│   │   ├── AssignmentCard.tsx
│   │   └── StudentStatCard.tsx
│   ├── layout/              # Layout components
│   │   ├── StudentSidebar.tsx
│   │   └── StudentHeader.tsx
│   └── student/             # Student-specific components
├── pages/                   # Page components
│   ├── StudentDashboardPage.tsx
│   ├── StudentCoursesPage.tsx
│   └── StudentLoginPage.tsx
├── services/                # API services
│   └── studentApiService.ts
├── types.ts                 # TypeScript definitions
├── StudentApp.tsx           # Main application component
└── index.ts                 # Exports
```

## 🛠 Technical Stack

- **React 19+** - Modern React with hooks
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Lucide React** - Beautiful icons
- **Vite** - Fast build tool
- **Mock API** - Simulated backend for demo

## 🎨 Design System

### Colors
- **Primary Blue**: `#1E71B8` - Main brand color for buttons and accents
- **Light Blue**: `#DCE6F2` - Subtle backgrounds and borders
- **Status Colors**: Green (success), Orange (warning), Red (error)
- **Neutral Grays**: For text and subtle UI elements

### Components
- **Cards**: Consistent rounded corners and subtle shadows
- **Buttons**: Primary blue with hover states and active animations
- **Forms**: Clean inputs with focus states and validation
- **Navigation**: Clear hierarchy with active state indicators

## 🔧 Customization

### Adding New Pages

1. Create your page component in `pages/`
2. Add the page type to `StudentPageID` in `types.ts`
3. Update the sidebar navigation in `StudentSidebar.tsx`
4. Add routing logic in `StudentApp.tsx`

### Extending the API

The mock API service (`studentApiService.ts`) can be easily replaced with real API calls:

```tsx
// Replace mock implementation with real API
class RealStudentApiService implements StudentApiService {
  async login(email: string, password: string) {
    const response = await fetch('/api/student/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return response.json();
  }
  // ... other methods
}
```

### Custom Themes

Update Tailwind classes to match your branding:

```tsx
// Replace #1E71B8 with your brand color
className="bg-[#YOUR_COLOR] text-white"
```

## 📊 Data Flow

1. **Authentication**: Login credentials validated through `studentApi.login()`
2. **Session Management**: User data stored in localStorage for persistence
3. **Page Navigation**: Controlled through `StudentApp` state management
4. **Data Fetching**: Each page fetches required data using service methods
5. **Real-time Updates**: Mock notifications and live assignment tracking

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Integration
The student dashboard can be:
- **Standalone Application** - Deploy as separate student portal
- **Integrated Module** - Import components into existing app
- **Micro-frontend** - Load dynamically in larger system

## 🔐 Security Considerations

- Input validation on all forms
- Secure session management
- Protected routes requiring authentication
- XSS protection through React's built-in escaping
- CSRF token support (when integrated with real backend)

## 📱 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 🎯 Future Enhancements

- **Real-time Chat** - Live messaging with instructors
- **Study Groups** - Collaborative learning features
- **Progress Analytics** - Detailed performance insights
- **Mobile App** - Native iOS/Android companion
- **Offline Mode** - Work without internet connection
- **Accessibility** - Enhanced screen reader support

## 🤝 Contributing

When adding features:
1. Follow the existing component structure
2. Use TypeScript for type safety
3. Maintain consistent design patterns
4. Add appropriate mock data for demos
5. Update this README with new features

## 📄 License

This student dashboard is part of the GeniusUp system and follows the same licensing terms as the main project.

---

**Note**: This is a demonstration interface with mock data. For production use, integrate with your actual student information system and implement proper authentication and authorization.