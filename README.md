
Sambic Fixes Bundle
===================

What's included:
- `sambic-fixed.html` - HTML with CSS/JS fixes:
  - Product image frames made square (aspect-ratio enforced).
  - Product cards use a 2-column grid so image is separated from text on desktop and stacks on mobile.
  - Added safe JS guards and admin-tab delegation to avoid console errors.

- `server.js`, `package.json` - Simple Node.js Express scaffold with demo endpoints:
  - GET /api/products
  - POST /api/products
  - GET /api/orders
  - POST /api/orders
  - GET /api/users
  - POST /api/users

How to run locally:
1. Install Node.js (v16+ recommended).
2. Copy the files to a project folder (or extract the zip).
3. Run `npm install` to install dependencies.
4. Run `npm start` to launch the demo backend (serves static files and simple API).

Notes & Next steps:
- This is a development scaffold. For production, wire up a proper database, auth, and validation.
- I added runtime guards and improved admin tab switching. If you still see specific console errors, paste them here and I will patch further.


IMPORTANT: Place your product images into the `photos/` folder at the project root (same level as server.js). Use the exact filenames when adding products in the Admin panel.
