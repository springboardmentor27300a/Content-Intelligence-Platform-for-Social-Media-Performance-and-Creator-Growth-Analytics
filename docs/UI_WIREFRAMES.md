# UI Wireframes and Dashboard Planning

## 1. Login / registration
```text
+------------------------------------------+
|                 CreatorIQ                |
|          CREATOR ANALYTICS               |
|                                          |
|              Welcome back                |
|  Email address  [____________________]   |
|  Password       [____________________]   |
|                                          |
|             [       Sign in       ]      |
|       New to CreatorIQ? Register         |
+------------------------------------------+
```

## 2. Creator dashboard
```text
+------------------+-----------------------------------------------+
| CreatorIQ        | Overview                 User / Role  Sign out|
|                  +-----------------------------------------------+
| WORKSPACE        | Welcome back, Creator                         |
| > Overview       | Track content, understand audience...         |
|   Content        +-----------------------------------------------+
|   Audience       | Performance snapshot                           |
|   Growth         | +-----------+ +-----------+ +----------------+ |
|                  | | Views     | | Likes     | | Comments       | |
|                  | +-----------+ +-----------+ +----------------+ |
|                  | +-----------+                                  |
|                  | | Engagement|                                  |
|                  | +-----------+                                  |
|                  | Views overview chart | Engagement trend chart |
|                  |                                               |
|                  | Top content table                              |
+------------------+-----------------------------------------------+
```

## 3. Visual design
- Dark navy navigation rail for workspace identity.
- Light neutral content background to preserve chart readability.
- Purple accent for primary actions and views; teal for engagement.
- KPI cards first, trend charts second, content-level detail third.
- Responsive layout collapses navigation and chart columns on smaller screens.

## 4. Implemented screens
- Login.
- Registration with role selection.
- Authenticated creator overview.
- KPI cards, weekly illustrative charts and top content table.
