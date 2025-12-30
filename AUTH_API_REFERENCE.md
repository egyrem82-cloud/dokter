# 🔐 Role Detection API Reference

Quick reference guide for using role detection features in Dyraadoc.

---

## Global Auth Object

Available globally as `window.Auth` after `api.js` loads.

### Methods

#### `Auth.getUser()`
Returns the user object from localStorage.

```javascript
const user = Auth.getUser();
// Returns: {
//   id: "uuid-...",
//   email: "user@example.com",
//   nama_lengkap: "John Doe",
//   role: "admin",
//   foto_profile: "...",
//   ...
// }
```

#### `Auth.getRole()`
Returns the current user's role as lowercase string.

```javascript
const role = Auth.getRole();
// Returns: 'admin' | 'dokter' | 'user'
```

#### `Auth.hasRole(role)`
Checks if user has a specific role.

```javascript
Auth.hasRole('admin')  // true | false
Auth.hasRole('dokter') // true | false
Auth.hasRole('user')   // true | false
```

#### `Auth.isAdmin()`
Convenience method to check if user is admin.

```javascript
if (Auth.isAdmin()) {
  // Show admin features
}
```

#### `Auth.isDokter()`
Convenience method to check if user is doctor.

```javascript
if (Auth.isDokter()) {
  // Show doctor features
}
```

#### `Auth.isAuthenticated()`
Checks if user is currently logged in.

```javascript
if (!Auth.isAuthenticated()) {
  window.location.href = 'login.html';
}
```

#### `Auth.getToken()`
Returns the JWT token from localStorage.

```javascript
const token = Auth.getToken();
// Token is automatically added to API headers by api.js
```

#### `Auth.logout()`
Clears authentication data and redirects to login.

```javascript
Auth.logout();
// Clears localStorage, redirects to login.html
```

---

## Usage Examples

### Protect a Page (Role-Agnostic)
```javascript
// At top of admin-only page
document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.isAuthenticated()) {
    window.location.href = 'login.html';
    return;
  }
  // Page content loads...
});
```

### Protect a Page (Admin Only)
```javascript
document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.isAdmin()) {
    alert('❌ Halaman ini hanya untuk admin');
    window.location.href = 'dashboard.html';
    return;
  }
  // Admin content loads...
});
```

### Protect a Page (Doctor Only)
```javascript
document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.isDokter()) {
    alert('❌ Halaman ini hanya untuk dokter');
    window.location.href = 'dashboard.html';
    return;
  }
  // Doctor content loads...
});
```

### Show/Hide UI Elements by Role
```html
<div id="admin-section" style="display: none;">
  <h2>Admin Controls</h2>
  <!-- admin-only UI -->
</div>

<script>
  if (Auth.isAdmin()) {
    document.getElementById('admin-section').style.display = 'block';
  }
</script>
```

### Conditional Menu Items
```javascript
const createMenu = () => {
  const items = [
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: 'Konsultasi', href: 'pilih-dokter.html', requires: 'user' },
    { label: 'Jadwal Saya', href: 'jadwal-saya.html', requires: 'dokter' },
    { label: 'Kelola Dokter', href: 'kelola-dokter.html', requires: 'admin' },
    { label: 'Laporan', href: 'laporan.html', requires: 'admin' }
  ];
  
  const currentRole = Auth.getRole();
  return items.filter(item => !item.requires || item.requires === currentRole);
};

// Usage
const menuItems = createMenu();
menuItems.forEach(item => {
  // Render menu item
});
```

### API Call with Role Check
```javascript
async function loadAdminStats() {
  if (!Auth.isAdmin()) {
    console.error('Admin access required');
    return;
  }
  
  try {
    const result = await API.get('/admin/stats');
    // Use result...
  } catch (err) {
    console.error('Error:', err);
  }
}
```

### Log User Info
```javascript
const user = Auth.getUser();
console.log(`Logged in as: ${user.nama_lengkap}`);
console.log(`Email: ${user.email}`);
console.log(`Role: ${Auth.getRole().toUpperCase()}`);
console.log(`Admin: ${Auth.isAdmin()}`);
console.log(`Doctor: ${Auth.isDokter()}`);
```

---

## Backend Integration

### Check Role in Backend
In backend route handlers:

```javascript
// From JWT token (set by auth middleware)
if (req.user.role !== 'admin') {
  return res.status(403).json({ error: 'Admin access required' });
}
```

### Create Role Middleware
```javascript
// middleware/roleCheck.js
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        required: roles,
        current: req.user.role
      });
    }
    next();
  };
};

// Usage
app.get('/api/admin/stats', requireRole(['admin']), (req, res) => {
  // Only admins can access
});

app.get('/api/doctor/schedule', requireRole(['dokter']), (req, res) => {
  // Only doctors can access
});
```

---

## Debugging

### Test in Console
```javascript
// Copy-paste this into browser console on any authenticated page

console.log('Current role:', Auth.getRole());
console.log('Is admin:', Auth.isAdmin());
console.log('Is doctor:', Auth.isDokter());
console.log('User:', Auth.getUser());
console.log('Authenticated:', Auth.isAuthenticated());
console.log('Token:', Auth.getToken().substring(0, 50) + '...');
```

### Common Issues

**Problem**: `Auth is not defined`
- **Solution**: Ensure `api.js` is loaded before using Auth
- **Check**: `<script src="assets/js/api.js"></script>` before other scripts

**Problem**: `Auth.getRole() returns 'user'` for admin
- **Solution**: Check database — user's role field may not be set to 'admin'
- **Debug**: `console.log(Auth.getUser());` to see stored role

**Problem**: UI doesn't change after login
- **Solution**: Ensure role is returned from backend login endpoint
- **Check**: Login response includes `user.role` field

**Problem**: Auth helper returns null/undefined
- **Solution**: User not logged in or localStorage cleared
- **Debug**: `console.log(localStorage.getItem('user'));`

---

## Role Hierarchy

| Role | Level | Permissions |
|------|-------|-------------|
| `admin` | 3 | Full system access, manage users, view reports |
| `dokter` | 2 | View own schedule, manage patients, respond to consultations |
| `user` | 1 | View own data, schedule appointments, chat with doctors |

---

## Login Flow

```
User submits login form
        ↓
Backend validates credentials
        ↓
Backend returns JWT + user object with role
        ↓
Frontend stores user + token in localStorage
        ↓
Console logs: "👤 User Role: admin"
        ↓
Frontend redirects to dashboard
        ↓
Dashboard calls renderDashboard(role)
        ↓
Sidebar + content render based on role
```

---

## Files Involved

| File | Purpose |
|------|---------|
| `server/controllers/authController.js` | Returns role in login response |
| `public/login.html` | Detects role, logs to console |
| `public/dashboard.html` | Renders UI based on role |
| `public/assets/js/api.js` | Provides Auth helper object |
| `server/database.sql` | Users table has role field |

---

## Quick Checklist

- [ ] User logged in
- [ ] Auth object accessible: `console.log(Auth)`
- [ ] Role detected: `console.log(Auth.getRole())`
- [ ] UI shows correct sidebar menu
- [ ] Dashboard content matches role
- [ ] Protected pages redirect if wrong role

---

## Support

For role detection issues:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Run: `console.log(TEST_RESULTS)` (if TEST_ROLE_DETECTION.js loaded)
4. Check localStorage: `console.log(localStorage)`
5. Verify backend returns role: Check Network tab during login

---

Generated: 2024
Feature Status: ✅ COMPLETE
