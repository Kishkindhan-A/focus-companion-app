# Implementation Plan - UI Overhaul & Feature Expansion

This plan aims to elevate the app's UI to a professional level, add key productivity features, and fix the sign-up process (email validation).

## User Review Required

- **UI Style**: Proposing a "Modern Glassmorphism" look with better typography and spacing.
- **Features**: Adding "Daily Quests", "Focus Streaks", and "Social Leaderboard".
- **Authentication**: Implementing strict email regex validation.

## Proposed Changes

### [Core UI & Styling]

#### [index.css](file:///C:/Users/kkish/OneDrive/Desktop/gamify%20focus/src/index.css)

- Update CSS variables for a more sophisticated color palette.
- Implement Glassmorphism effects (backdrop-filter).
- Improve button and input field designs with better transitions and shadows.
- Add "Pro" typography (Inter/Outfit).

#### [App.jsx](file:///C:/Users/kkish/OneDrive/Desktop/gamify%20focus/src/App.jsx)

- **AuthScreen**:
    - Modernize the layout.
    - **Fix**: Add email regex validation to the sign-up form.
- **MainApp / Tabs**:
    - Update spacing and layout for a "Pro" feel.
    - Implement a "Daily Quest" widget on the Home tab.
    - Enhance the "Analytics" tab with a "Focus Streak" counter.
    - Add a "Leaderboard" mock feature to the Stats tab.
    - Improve the "HelpBot" UI.

### [New Features]

- **Daily Quests**: Simple daily goals (e.g., "Focus for 1 hour") that give bonus OP.
- **Focus Streaks**: Visual representation of consecutive days focused.
- **Leaderboard**: Mock global leaderboard to encourage competition.

---

## Verification Plan

### Automated Tests
- None currently planned (manual verification preferred for UI).

### Manual Verification
1.  **Email Validation**: Try signing up with `invalid-email` and verify it's blocked.
2.  **UI Consistency**: Check all tabs (Home, Shop, Stats, Profile) for the new "Pro" look.
3.  **New Features**:
    - Verify Daily Quests display and "claim" logic.
    - Verify Focus Streak counter updates correctly in Stats.
    - Verify Leaderboard shows mock data.
4.  **Mobile Feel**: Run `npx cap sync android` and test on the phone to ensure touch targets and responsiveness are professional.
