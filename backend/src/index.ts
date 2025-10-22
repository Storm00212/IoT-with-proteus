/*
 * COMPLETE ENVIRONMENT MONITOR - Backend Server
 * 
 * Now handles TWO types of sensor data:
 * 1. Atmospheric data (temperature & humidity from DHT11)
 * 2. Soil moisture data (from soil sensors)
 * 
 * How to run:
 * 1. npm install
 * 2. npm start
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// ==================== DATA STORAGE ====================
// Store both atmospheric and soil sensor data
let sensorData = {
  atmospheric: {
    temperature: 0,
    humidity: 0,
    lastUpdate: null
  },
  soil_sensors: [],
  lastUpdate: null
};

// ==================== API ROUTES ====================

/**
 * POST /api/data
 * Now receives combined atmospheric and soil sensor data
 * Example POST data from ESP32:
 * {
 *   "atmospheric": {"temperature": 25.5, "humidity": 60},
 *   "soil_sensors": [
 *     {"sensor_id": 1, "moisture": 45, "rawValue": 2456},
 *     {"sensor_id": 2, "moisture": 67, "rawValue": 1890}
 *   ]
 * }
 */
app.post('/api/data', (req, res) => {
  console.log('🌤️  Received complete sensor data from ESP32');
  console.log('   Temperature:', req.body.atmospheric.temperature + '°C');
  console.log('   Humidity:', req.body.atmospheric.humidity + '%');
  console.log('   Soil Sensors:', req.body.soil_sensors.length);
  
  // Update stored data with new readings
  sensorData = {
    atmospheric: {
      temperature: req.body.atmospheric.temperature,
      humidity: req.body.atmospheric.humidity,
      lastUpdate: new Date().toISOString()
    },
    soil_sensors: req.body.soil_sensors,
    lastUpdate: new Date().toISOString()
  };
  
  // Broadcast the complete data to ALL connected React frontends
  io.emit('sensorUpdate', sensorData);
  
  console.log('✅ Complete data stored and broadcasted to frontend');
  
  // Send success response back to ESP32
  res.status(200).json({ 
    message: 'Complete sensor data received successfully',
    atmospheric: true,
    soilSensors: req.body.soil_sensors.length 
  });
});

/**
 * GET /api/data
 * Returns both atmospheric and soil sensor data
 */
app.get('/api/data', (req, res) => {
  console.log('📡 Sending complete sensor data to client');
  res.json(sensorData);
});

// ==================== REAL-TIME COMMUNICATION ====================
io.on('connection', (socket) => {
  console.log('🔌 React client connected:', socket.id);
  
  // Send current complete data to newly connected client
  socket.emit('sensorUpdate', sensorData);
  console.log('📨 Sent complete initial data to new client');
  
  socket.on('disconnect', () => {
    console.log('❌ React client disconnected:', socket.id);
  });
});

// ==================== SERVER STARTUP ====================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log('🚀 Complete Environment Monitor Backend Started!');
  console.log('================================================');
  console.log(`📍 Server running on port ${PORT}`);
  console.log(`📡 ESP32 should send data to: http://localhost:${PORT}/api/data`);
  console.log(`🌐 React app will show both atmospheric and soil data`);
  console.log('');
  console.log('📊 DATA TYPES BEING MONITORED:');
  console.log('   • Atmospheric Temperature (°C)');
  console.log('   • Atmospheric Humidity (%)');
  console.log('   • Soil Moisture Levels (%)');
  console.log('   • Multiple Soil Sensor Support');
});