const path = require('node:path');
const express = require('express');
const db = require('./db');
const propertiesRouter = require('./routes/properties');

const PORT = process.env.PORT || 4173;
const app = express();

app.use(express.json({ limit: '5mb' }));

// Static images downloaded for each listing (thumbnails etc.)
app.use('/images', express.static(path.join(__dirname, '..', 'data', 'images')));

// API
app.use('/api/properties', propertiesRouter);

// Frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// JSON error handler (routes/properties.js calls next(err) on DB failures)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

if (require.main === module) {
  db.init()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Property tracker running at http://localhost:${PORT}`);
        if (process.env.TURSO_DATABASE_URL) {
          console.log('Connected to Turso:', process.env.TURSO_DATABASE_URL);
        }
      });
    })
    .catch((err) => {
      console.error('Failed to initialise the database:', err);
      process.exit(1);
    });
}

module.exports = app;
