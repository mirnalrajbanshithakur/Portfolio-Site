# Mirnal Chaudhary - Portfolio

Portfolio website with a **PHP + SQL database** backend for managing projects, contact messages, and user login credentials.

```
Website/
  index.html            public portfolio (loads live projects from api/projects.php)
  admin.html            admin dashboard (login, projects CRUD, user credentials, messages)
  style.css             all styles and animations
  script.js             network canvas, typing, project index, contact form
  router.php            development router for PHP's built-in server
  api/
    config.php          database driver & connection settings (SQLite default, MySQL ready)
    db.php              PDO database connection & SQLite auto-initialization
    helpers.php         session, CSRF, auth, validation, and activity log helpers
    auth.php            initial admin setup, login, logout, change password
    projects.php        public & admin CRUD API for project_records
    users.php           admin CRUD API for user accounts & password credentials
    contact.php         public contact form endpoint saving to contact_messages
    messages.php        admin endpoint to review/delete contact messages
    activity.php        admin activity audit log endpoint
  database/
    schema.sql          MySQL / MariaDB schema and initial sample projects
    .htaccess           blocks direct HTTP access to database files on Apache
```

## Run with PHP

### Option 1: Zero-config local server (SQLite, default)
Requirements: PHP 8.0+ with `pdo_sqlite` enabled.

From the `Website` folder:
```powershell
php -S localhost:8000 router.php
```
Then open:
- Portfolio: `http://localhost:8000/index.html`
- Admin Panel: `http://localhost:8000/admin.html`

The SQLite database file (`database/portfolio.sqlite`) and all tables (`users`, `project_records`, `contact_messages`, `activity_logs`) are created automatically on the first request, along with the 4 starter portfolio projects.

### Option 2: MySQL / MariaDB (XAMPP, WAMP, Laragon, or cPanel hosting)
1. Import [`database/schema.sql`](database/schema.sql) into MySQL / phpMyAdmin to create the `mirnal_portfolio` database and tables.
2. Create `api/config.local.php` (or edit `api/config.php`) to set MySQL credentials:
   ```php
   <?php
   define('DB_DRIVER', 'mysql');
   define('DB_HOST', '127.0.0.1');
   define('DB_PORT', '3306');
   define('DB_NAME', 'mirnal_portfolio');
   define('DB_USER', 'your_mysql_user');
   define('DB_PASS', 'your_mysql_password');
   ```
3. Serve the `Website` folder through Apache/Nginx + PHP.

## Admin sign-in & user credentials

1. Open `admin.html` for the first time. When the `users` table is empty, the page displays **Create admin account** so you can set your initial administrator username, email, and password directly in the database.
2. Once signed in:
   - **Projects**: Click **+ Add project** to add new projects, or **Edit** / **Delete** existing records. Projects with status `Active` appear immediately on `index.html`.
   - **Users & Credentials**: Administrators can click **+ Add user credentials** to create new `admin` or `editor` login accounts, or click **Edit / Credentials** on any user to update their role, status, or reset their password.
   - **Change password**: Any signed-in user can update their own password using the **Change password** button in the top bar.
   - Passwords are never stored in plaintext; PHP hashes them with `password_hash(..., PASSWORD_DEFAULT)`.

## Contact and cookies
- When served over PHP, the contact form validates the arithmetic check and saves enquiries to `contact_messages` via `api/contact.php`. If opened statically without PHP, it falls back to opening the visitor's email app (`mailto:`).
- The site stores a single `site_cookie_notice` preference cookie for six months when the notice is dismissed, plus an HTTP-only PHP session cookie (`MIRNAL_ADMIN_SESS`) when signed in to the Admin Panel.
