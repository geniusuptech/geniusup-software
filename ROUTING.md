# GeniusUp Dashboard - Routing Structure

## Overview

The application now uses React Router for proper URL-based navigation instead of state-based routing. This provides:

- ✅ URL synchronization with application state
- ✅ Browser back/forward button support
- ✅ Bookmarkable URLs
- ✅ Direct link sharing
- ✅ Better user experience

## Route Structure

### Root Routes
```
/ - Dashboard selector (choose between coordinator, student, partner)
/coordinator/* - Coordinator dashboard routes
/student/* - Student dashboard routes  
/partner/* - Partner dashboard routes
```

### Coordinator Routes
```
/coordinator/login - Coordinator login page
/coordinator/dashboard - Main coordinator dashboard
/coordinator/students - Student management
/coordinator/tutors - Partner/tutor management
/coordinator/reports - Reports and analytics
/coordinator/support - Support requests
/coordinator/settings - Settings page
```

### Student Routes
```
/student/login - Student login page
/student/dashboard - Student main dashboard
/student/courses - Course information
/student/settings - Student settings
```

### Partner Routes
```
/partner/login - Partner login page
/partner/dashboard - Partner main dashboard
/partner/assignments - Current assignments
/partner/messages - Messaging interface
/partner/log-support - Log support sessions
/partner/reports - Generate reports
/partner/settings - Partner settings
```

## Implementation Details

### Authentication Flow
1. User visits `/` and selects dashboard type
2. Redirected to appropriate `/[type]/login` route
3. After successful login, redirected to `/[type]/dashboard`
4. Protected routes check authentication status
5. Unauthorized users redirected to login

### Navigation Components
- **Sidebar**: Uses React Router `Link` components instead of button clicks
- **StudentSidebar**: Updated to use URL-based active state detection
- **PartnerApp**: Navigation items use `Link` with proper route paths

### Key Changes Made

1. **App.tsx**: 
   - Wrapped with `BrowserRouter`
   - Split into separate components for each dashboard type
   - Implemented proper route structure

2. **Component Updates**:
   - Replaced state-based navigation with `useNavigate()` and `useLocation()`
   - Updated sidebar components to use `Link` instead of buttons
   - Active state detection based on URL path

3. **Authentication**:
   - Login/logout now navigate to appropriate routes
   - Protected route checks redirect to login when needed

## Benefits

- **SEO Friendly**: Each page has a unique URL
- **User Experience**: Browser navigation works as expected
- **Development**: Easier debugging with URL state visibility
- **Maintenance**: Standard React Router patterns
- **Scalability**: Easy to add new routes and nested routing

## Usage

Navigate directly to any route:
- `http://localhost:3000/` - Dashboard selector
- `http://localhost:3000/coordinator/dashboard` - Coordinator dashboard
- `http://localhost:3000/student/courses` - Student courses
- `http://localhost:3000/partner/assignments` - Partner assignments

The application will handle authentication redirects automatically.