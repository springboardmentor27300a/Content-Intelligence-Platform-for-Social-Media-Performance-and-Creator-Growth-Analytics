# CreatorIQ: UI Wireframes & User Navigation Flow

## 1. Overall Application Information Architecture & Route Flow

```mermaid
flowchart TD
    Start([Visitor Landing]) --> AuthCheck{Authenticated?}
    AuthCheck -->|No| LoginScreen["/login\n(Email & Password Login)"]
    AuthCheck -->|No| RegisterScreen["/register\n(Role Selection & Sign Up)"]
    LoginScreen --> PostLoginCheck{Role Assessment}
    RegisterScreen --> PostLoginCheck

    PostLoginCheck -->|Creator| CreatorDash["/dashboard\n(Creator Overview & KPIs)"]
    PostLoginCheck -->|Agency| AgencyDash["/agency/dashboard\n(Multi-Creator Portfolio)"]
    PostLoginCheck -->|Marketing Team| MktgDash["/marketing/benchmarks\n(Campaign & Benchmarks)"]
    PostLoginCheck -->|Administrator| AdminDash["/admin/system\n(System Stats & RBAC Mgmt)"]

    subgraph AuthenticatedApp ["Role-Aware Navigation Shell"]
        CreatorDash <--> ContentAnalytics["/analytics/content\n(Top Content & Media Matrix)"]
        CreatorDash <--> AudienceInsights["/analytics/audience\n(Demographics & Geo Breakdown)"]
        CreatorDash <--> SettingsPage["/settings/profile\n(Profile, Niche, Connections)"]
        CreatorDash <--> SystemHealth["/system/health\n(Live Service Connectivity Monitor)"]
    end
```

---

## 2. Screen-by-Screen Wireframes & Specifications

### Screen 1: Registration & Role Selection (`/register`)

```
+-------------------------------------------------------------------------------+
|                               CreatorIQ                                       |
|                  Empowering Creators with Unified Intelligence                |
+-------------------------------------------------------------------------------+
|                                                                               |
|                     [ Create Your CreatorIQ Account ]                         |
|                                                                               |
|   Full Name:       [ Jane Doe                                       ]         |
|   Email Address:   [ jane@creatorstudio.com                         ]         |
|   Password:        [ ••••••••••••••••                               ]         |
|                                                                               |
|   Select Your Role:                                                           |
|   +-------------------+  +-------------------+  +-------------------+         |
|   | (•) Creator       |  | ( ) Agency        |  | ( ) Marketing     |         |
|   | Solo influencer & |  | Multi-creator &   |  | Brand benchmarks  |         |
|   | personal metrics  |  | talent management |  | & campaign reach  |         |
|   +-------------------+  +-------------------+  +-------------------+         |
|                          +-------------------+                                |
|                          | ( ) Administrator |                                |
|                          | System governance |                                |
|                          +-------------------+                                |
|                                                                               |
|   [ Create Account Button ]                                                   |
|                                                                               |
|   Already have an account? [ Sign In ]                                        |
+-------------------------------------------------------------------------------+
```

---

### Screen 2: Login Screen (`/login`)

```
+-------------------------------------------------------------------------------+
|                               CreatorIQ                                       |
+-------------------------------------------------------------------------------+
|                                                                               |
|                       [ Welcome Back to CreatorIQ ]                           |
|                    Sign in to access your unified analytics                   |
|                                                                               |
|   Email:      [ jane@creatorstudio.com                              ]         |
|   Password:   [ ••••••••••••••••                                    ]         |
|                                                                               |
|   [ Remember Me ]                             [ Forgot Password? ]            |
|                                                                               |
|   [ Sign In ]                                                                 |
|                                                                               |
|   Quick Demo Profiles (One-Click Fill):                                       |
|   [ Creator Demo ]  [ Agency Demo ]  [ Marketing Demo ]  [ Admin Demo ]       |
|                                                                               |
|   Don't have an account yet? [ Create Account ]                               |
+-------------------------------------------------------------------------------+
```

---

### Screen 3: Creator Overview Dashboard (`/dashboard`)

```
+-------------------------------------------------------------------------------+
| [Logo] CreatorIQ   | Search posts... | [Platform: All ▼] [Range: 30d ▼] | [User Avatar] Jane (Creator)|
+-------------------------------------------------------------------------------+
| [SIDEBAR]     |                                                               |
| - Overview    |  [ KPI SUMMARY CARDS ]                                        |
| - Content     |  +----------------+  +----------------+  +----------------+  |
| - Audience    |  | Total Followers|  | Total Views    |  | Avg Engagement |  |
| - Settings    |  | 1,248,500      |  | 8,420,100      |  | 5.84%          |  |
| - Health      |  | ▲ +12.4%       |  | ▲ +18.2%       |  | ▲ +0.7%        |  |
|               |  +----------------+  +----------------+  +----------------+  |
| [Log Out]     |  +----------------+                                           |
|               |  | Est. Revenue   |                                           |
|               |  | $24,850.00     |                                           |
|               |  | ▲ +15.3%       |                                           |
|               |  +----------------+                                           |
|               |                                                               |
|               |  [ CHARTS ROW 1 ]                                             |
|               |  +-----------------------------------+  +-------------------+ |
|               |  | Engagement & Reach Trends (Area)  |  | Platform Share    | |
|               |  | [ Views | Reach | Likes | Shares ]|  | (Donut Chart)     | |
|               |  |    /\        /\                   |  |      /---\        | |
|               |  |   /  \  /\  /  \                  |  |     | 45% | YT    | |
|               |  | _/    \/  \/    \                 |  |      \---/  IG,TT | |
|               |  +-----------------------------------+  +-------------------+ |
|               |                                                               |
|               |  [ CHARTS ROW 2 ]                                             |
|               |  +----------------------------------------------------------+ |
|               |  | Cross-Platform Performance Comparison (Bar Chart)        | |
|               |  |   YouTube   [██████████████████████████] Views / Eng     | |
|               |  |   Instagram [████████████████]                           | |
|               |  |   TikTok    [████████████████████]                       | |
|               |  |   LinkedIn  [████████]                                   | |
|               |  +----------------------------------------------------------+ |
|               |                                                               |
|               |  [ TOP PERFORMING CONTENT TABLE ]                             |
|               |  +----------------------------------------------------------+ |
|               |  | Thumbnail | Title & Type | Platform | Views | Likes | ER | |
|               |  | [IMG]     | System Design| YouTube  | 482k  | 32.1k | 8% | |
|               |  | [IMG]     | React 19 Tips| IG Reel  | 310k  | 28.5k | 9% | |
|               |  +----------------------------------------------------------+ |
+-------------------------------------------------------------------------------+
```

---

### Screen 4: Content Analytics View (`/analytics/content`)
- Granular post-level inspection with rich filters (by Platform: YouTube, Instagram, TikTok, X, LinkedIn; by format: Video, Reel, Short, Text, Carousel).
- Sortable metrics table: Views, Likes, Comments, Shares, Virality Index, and Revenue attribution.

### Screen 5: Audience Insights View (`/analytics/audience`)
- Demographic breakdowns: Age distribution bar chart (18-24, 25-34, 35-44, etc.).
- Gender proportion donut chart (Female, Male, Other).
- Geographic heatmap / country table (Top Countries: US, IN, UK, DE, CA).
- Peak audience engagement time-of-day matrix.

### Screen 6: Profile & Account Settings (`/settings/profile`)
- Form to edit Profile Handle, Display Name, Bio, Niche category (e.g. Technology, Lifestyle, Fitness).
- Platform account connection status (Connect/Disconnect toggles for YouTube, Instagram, TikTok, X, LinkedIn).
- Revenue target configuration and agency affiliation details.
