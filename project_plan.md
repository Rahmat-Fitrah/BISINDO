# SignTo3D — Project Plan

## Overview
AI-Powered Sign Language to 3D Avatar Animator — a platform to translate text into 3D avatar sign language animations.

## Architecture

```mermaid
graph TD
    A[Browser - Frontend] -->|HTTP/AJAX| B[PHP Backend]
    B -->|PDO| C[MySQL Database]
    A -->|Three.js| D[3D Avatar Renderer]
    D -->|Load| E[GLB/GLTF Models]
    B -->|Text Processing| F[Translation Engine]
    F -->|Lookup| G[Sign Dictionary]
    G -->|Maps to| E
```

## Project Structure
```
d:\3d Avatar\
├── index.html              # Landing page
├── studio.html             # Translation studio
├── dictionary.html         # Sign language dictionary
├── history.html            # Translation history
├── login.html              # Login page
├── register.html           # Registration page
├── about.html              # About page
├── css/
│   └── style.css           # Main stylesheet
├── js/
│   ├── app.js              # Main application logic
│   ├── avatar.js           # Three.js avatar controller
│   ├── translator.js       # Text-to-sign translation engine
│   ├── timeline.js         # Animation timeline controller
│   ├── auth.js             # Authentication handlers
│   └── history.js          # History management
├── api/
│   ├── config.php          # Database configuration
│   ├── db.php              # Database connection
│   ├── auth.php            # Authentication endpoints
│   ├── translate.php       # Translation endpoints
│   ├── dictionary.php      # Dictionary endpoints
│   ├── history.php         # History endpoints
│   └── user.php            # User management
├── models/
│   ├── avatar.glb          # Main avatar model
│   └── animations/         # Sign language animation files
├── assets/
│   ├── icons/              # UI icons
│   └── images/             # UI images
├── sql/
│   └── database.sql        # Database schema + seed data
├── includes/
│   ├── session.php         # Session management
│   └── helpers.php         # Helper functions
└── docs/
    └── INSTALL.md          # Installation guide
```

## Database Tables
1. **users** - User accounts
2. **sign_languages** - Language types (BISINDO, SIBI)
3. **sign_dictionary** - Word/phrase to animation mapping
4. **animations** - Animation file metadata
5. **translation_history** - User translation records
6. **translation_items** - Individual items in a translation

## Pages
1. **Beranda** (index.html) - Landing page with hero, features, how it works
2. **Studio** (studio.html) - Main translation workspace with 3D avatar
3. **Kamus** (dictionary.html) - Browse sign language dictionary
4. **Riwayat** (history.html) - View past translations
5. **Login/Register** (login.html, register.html) - Authentication
6. **Tentang** (about.html) - About the application

## Color Palette
- Primary Blue: `#2563EB` → `#3B82F6`
- Light Purple: `#8B5CF6` → `#A78BFA`
- White/Light: `#F8FAFC`, `#FFFFFF`
- Dark accents: `#1E293B`, `#0F172A`
- Gradients: Blue to Purple

## Key Technologies
- Three.js (CDN) for 3D rendering
- PHP 8+ with PDO for backend
- MySQL 8+ for database
- GLB format for 3D models
- CSS Grid/Flexbox for layout
- Fetch API for AJAX calls
