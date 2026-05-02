let app;
try {
  app = require('../backend/src/index.js');
} catch (e) {
  // Catch the exact require error to prevent generic 500 crashes
  app = (req, res) => {
    res.status(500).json({
      error: 'Backend failed to load',
      message: e.message,
      stack: e.stack
    });
  };
}
module.exports = app;
