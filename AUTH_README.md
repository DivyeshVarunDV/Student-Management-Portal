# Authentication System

This application uses a proper faculty authentication system.

## How to Login

1. Navigate to `/login` or you'll be automatically redirected if not logged in
2. Enter your faculty credentials:
   - **Email**: Your college email address
   - **Employee ID**: Your faculty employee ID
   - **Password**: Any password (temporary - will be proper password validation in production)

## Test Credentials

For testing purposes, you can use any of the faculty members from the faculty database:

### Example Faculty Login:

- **Email**: `ramaranjini@skcet.ac.in`
- **Employee ID**: `FAC001`
- **Password**: `test123` (or any password)

## Features

- **Session Persistence**: Login state is saved in localStorage
- **Session Verification**: Backend verification on app startup
- **Protected Routes**: All pages except login require authentication
- **Automatic Redirect**: Unauthenticated users are redirected to login
- **Faculty Data**: Full faculty profile loaded after successful login

## Security Notes

- Currently accepts any password for development
- In production, implement proper password hashing and verification
- Add JWT tokens for session management
- Implement proper session timeout
- Add password reset functionality

## Backend API

The authentication uses these endpoints:

- `POST /api/auth/login` - Faculty login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/verify` - Session verification
