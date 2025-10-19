# Frontend Improvement Todo List

## Issues Identified:
- [x] Navigation issues: Some pages redirect to login when they shouldn't
- [x] Login errors: Authentication system has problems
- [x] Layout inconsistencies: Protected routes missing Layout wrapper
- [x] Duplicate navigation items in Layout.jsx
- [x] **Critical: After login/register, empty page or redirect to login, dashboard not opening.**
- [ ] **Backend expects `name` for registration, frontend sends `username`.**
- [ ] **Backend expects `username` for login (OAuth2PasswordRequestForm), frontend sends `email` in `api.login`.**

## Improvements Needed:
- [ ] Fix authentication flow and token handling
- [x] Wrap all protected routes with Layout component
- [x] Remove duplicate navigation items
- [ ] Enhance design consistency across all pages
- [ ] Add missing pages and components
- [ ] Improve error handling and user feedback
- [ ] Add loading states and better UX
- [ ] Implement responsive design improvements
- [ ] Add animations and modern UI elements
- [ ] Create comprehensive component library

## Pages to Review/Improve:
- [x] Landing page (keep existing design)
- [x] Login page (fix authentication)
- [x] Register page
- [ ] Dashboard page
- [ ] Courses page
- [ ] Tasks page
- [ ] Schedule page
- [ ] Analytics page
- [ ] Goals page

## Components to Create/Improve:
- [x] Layout component (fix navigation)
- [ ] Navigation component
- [ ] Loading components
- [ ] Error boundary components
- [ ] Form components
- [ ] Data display components

## Current Focus:
- Correcting the `api.js` file to match backend expectations for `register` and `login` payloads.


