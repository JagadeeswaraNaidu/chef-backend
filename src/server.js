import http from 'http';
import app from './app.js';

// Choose port
const PORT = process.env.PORT || 5000;

// Create server
const server = http.createServer(app);

// Start listening
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
