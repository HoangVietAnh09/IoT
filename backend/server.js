import { createServer } from "http";
import { parse } from "url";
import { WebSocketServer } from "ws";
import { MongoClient } from "mongodb";

// Cấu hình Blynk
const BLYNK_TOKEN = "RVZds2I5XtNttfUQ_UkX_73GTsCUvI4u";
const VPIN_TEMP = 0;
const VPIN_HUMI = 1;
const VPIN_SOIL = 2;
const VPIN_PUMP = 5;
const BLYNK_POLL_INTERVAL = 10000; // Poll Blynk mỗi 10 giây

// Cấu hình MongoDB
const MONGODB_URI = "mongodb://localhost:27017";
const DB_NAME = "IoT";

// Khởi tạo MongoDB client
const client = new MongoClient(MONGODB_URI);
let db;
let devicesCollection;
let sensorDataCollection;
let roomActionsCollection;

// Kết nối MongoDB
async function connectMongoDB() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB database 'IoT'");
    
    db = client.db(DB_NAME);
    devicesCollection = db.collection("devices");
    sensorDataCollection = db.collection("sensor_data");
    roomActionsCollection = db.collection("room_actions");
    
    // Tạo indexes để tối ưu truy vấn
    await sensorDataCollection.createIndex({ device_id: 1, timestamp: -1 });
    await roomActionsCollection.createIndex({ begin: 1, timestamp: -1 });
    
    console.log("✅ MongoDB indexes created");
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error.message);
    process.exit(1);
  }
}

// Lấy hoặc tạo device_id
let DEVICE_ID = null;

async function getDeviceId() {
  try {
    let device = await devicesCollection.findOne({});
    
    if (device) {
      DEVICE_ID = device._id;
      console.log(`📱 Using device_id: ${DEVICE_ID}`);
    } else {
      // Tạo device mới nếu chưa có
      const result = await devicesCollection.insertOne({
        location: "Default Location",
        status: "active",
        created_at: new Date()
      });
      DEVICE_ID = result.insertedId;
      console.log(`📱 Created new device_id: ${DEVICE_ID}`);
    }
  } catch (error) {
    console.error("❌ Error getting device_id:", error.message);
  }
}

// Lưu dữ liệu vào database
async function saveSensorData(temp, humi, soil, pump) {
  if (!DEVICE_ID) {
    console.error("❌ No device_id available");
    return;
  }

  try {
    const timestamp = new Date();

    // 1. Cập nhật thông tin device
    await devicesCollection.updateOne(
      { _id: DEVICE_ID },
      { $set: { created_at: timestamp } }
    );

    // 2. Lưu dữ liệu cảm biến
    await sensorDataCollection.insertOne({
      device_id: DEVICE_ID,
      temperature: temp,
      air_humidity: humi,
      serial_moisture: soil,
      ph: null,
      timestamp: timestamp
    });

    // 3. Lưu trạng thái pump
    await roomActionsCollection.insertOne({
      begin: DEVICE_ID,
      action: pump === 1 ? 'on' : 'off',
      happened_by: 'system',
      timestamp: timestamp
    });

    console.log("💾 Data saved to database");
    
  } catch (error) {
    console.error("❌ Error saving to database:", error.message);
  }
}

// Lấy dữ liệu sensor mới nhất từ database
async function getLatestSensorData() {
  try {
    const data = await sensorDataCollection
      .find({ device_id: DEVICE_ID })
      .sort({ timestamp: -1 })
      .limit(1)
      .toArray();

    if (data.length > 0) {
      return data[0];
    }
    return null;
  } catch (error) {
    console.error("❌ Error fetching sensor data:", error.message);
    return null;
  }
}

// Lấy trạng thái pump mới nhất
async function getLatestPumpStatus() {
  try {
    const data = await roomActionsCollection
      .find({ begin: DEVICE_ID })
      .sort({ timestamp: -1 })
      .limit(1)
      .toArray();

    if (data.length > 0) {
      return data[0].action === 'on' ? 1 : 0;
    }
    return 0;
  } catch (error) {
    console.error("❌ Error fetching pump status:", error.message);
    return 0;
  }
}

// Create HTTP server
const server = createServer();

// Tạo 2 WebSocket servers
const wss1 = new WebSocketServer({ noServer: true }); // /request - Client web
const wss2 = new WebSocketServer({ noServer: true }); // /sendSensorData - ESP32

// Lưu danh sách clients
const users = new Set();

// ============ WSS1: Client Web Connections ============
wss1.on("connection", function connection(socket) {
  console.log("✅ Client web connected to /request");
  
  const userRef = {
    socket: socket,
    connectionDate: Date.now(),
  };
  
  users.add(userRef);
  
  // Gửi dữ liệu mới nhất khi client kết nối
  (async () => {
    const sensorData = await getLatestSensorData();
    const pumpStatus = await getLatestPumpStatus();
    
    if (sensorData) {
      const message = {
        temp: sensorData.temperature || 0,
        humi: sensorData.air_humidity || 0,
        soil: sensorData.serial_moisture || 0,
        pump: pumpStatus,
      };
      socket.send(JSON.stringify(message));
    }
  })();
  
  socket.on('close', () => {
    console.log("❌ Client web disconnected");
    users.delete(userRef);
    
    if (users.size === 0) {
      stopBlynkPolling();
    }
  });
  
  // Xử lý logic start polling
  if (users.size === 1) {
    startBlynkPolling();
  }
});

// ============ WSS2: ESP32 Data Receiver ============
wss2.on("connection", function connection(ws) {
  console.log("✅ ESP32 connected to /sendSensorData");
  
  ws.on('message', async function message(data) {
    try {
      const parseData = JSON.parse(data);
      console.log(`📡 Received from ESP32:`, parseData);
      
      const message = {
        temp: parseData.temp ?? 0,
        humi: parseData.humi ?? 0,
        soil: parseData.soil ?? 0,
        pump: parseData.pump ?? 0,
        timestamp: new Date()
      };
      
      // Thêm vào buffer (sẽ lưu vào DB sau mỗi 2 phút)
      espBuffer.push(message);
      
      // Broadcast data đến tất cả client web ngay lập tức
      sendMessageToClients(JSON.stringify(message));
    } catch (error) {
      console.error("❌ Error parsing ESP32 data:", error);
    }
  });
  
  ws.on('close', () => {
    console.log("❌ ESP32 disconnected");
  });
});

// Buffer lưu dữ liệu từ ESP32 trước khi batch save
const espBuffer = [];
const ESP_FLUSH_INTERVAL = 2 * 60 * 1000; // 2 phút
let espFlushTimer = null;

async function flushEspBufferToDb() {
  if (espBuffer.length === 0) return;

  if (!DEVICE_ID) {
    console.error("❌ No device_id available, cannot flush ESP buffer");
    return;
  }

  // Lấy snapshot và reset buffer ngay lập tức
  const items = espBuffer.splice(0, espBuffer.length);

  try {
    // Chuẩn bị dữ liệu cho batch insert
    const sensorDocuments = items.map(it => ({
      device_id: DEVICE_ID,
      temperature: it.temp,
      air_humidity: it.humi,
      serial_moisture: it.soil,
      ph: null,
      timestamp: it.timestamp
    }));

    const pumpDocuments = items.map(it => ({
      begin: DEVICE_ID,
      action: it.pump === 1 ? 'on' : 'off',
      happened_by: 'system',
      timestamp: it.timestamp
    }));

    // Batch insert vào MongoDB
    if (sensorDocuments.length > 0) {
      await sensorDataCollection.insertMany(sensorDocuments);
    }

    if (pumpDocuments.length > 0) {
      await roomActionsCollection.insertMany(pumpDocuments);
    }

    // Cập nhật Devices.created_at
    await devicesCollection.updateOne(
      { _id: DEVICE_ID },
      { $set: { created_at: new Date() } }
    );

    console.log(`💾 Flushed ${items.length} ESP record(s) to database`);
  } catch (error) {
    console.error("❌ Error flushing ESP buffer:", error.message);
    // Đưa các items trở lại buffer để thử lại sau
    espBuffer.unshift(...items);
  }
}

function startEspBufferFlush() {
  if (espFlushTimer) return;
  console.log("🔄 Starting ESP buffer flush every 2 minutes");
  espFlushTimer = setInterval(() => {
    flushEspBufferToDb().catch(err => {
      console.error("❌ flushEspBufferToDb error:", err);
    });
  }, ESP_FLUSH_INTERVAL);
}

function stopEspBufferFlush() {
  if (espFlushTimer) {
    clearInterval(espFlushTimer);
    espFlushTimer = null;
    console.log("⏸️ Stopped ESP buffer flush");
  }
}

// ============ Blynk Integration ============
async function getBlynkValue(vpin) {
  try {
    const url = `https://blynk.cloud/external/api/get?token=${BLYNK_TOKEN}&v${vpin}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const value = await response.text();
    return parseFloat(value) || 0;
  } catch (error) {
    console.error(`❌ Error fetching V${vpin}:`, error.message);
    return 0;
  }
}

async function fetchBlynkData() {
  try {
    const [temp, humi, soil, pump] = await Promise.all([
      getBlynkValue(VPIN_TEMP),
      getBlynkValue(VPIN_HUMI),
      getBlynkValue(VPIN_SOIL),
      getBlynkValue(VPIN_PUMP),
    ]);

    const message = { temp, humi, soil, pump };
    console.log(`📊 Blynk data:`, message);
    
    // Lưu vào database
    await saveSensorData(temp, humi, soil, pump);
    
    sendMessageToClients(JSON.stringify(message));
  } catch (error) {
    console.error('❌ Error fetching Blynk data:', error);
  }
}

// Polling Blynk data
let blynkInterval = null;

function startBlynkPolling() {
  if (blynkInterval) return;
  
  console.log("🔄 Starting Blynk polling...");
  fetchBlynkData();
  
  blynkInterval = setInterval(() => {
    if (users.size > 0) {
      fetchBlynkData();
    }
  }, BLYNK_POLL_INTERVAL);
}

function stopBlynkPolling() {
  if (blynkInterval) {
    console.log("⏸️ Stopping Blynk polling");
    clearInterval(blynkInterval);
    blynkInterval = null;
  }
}

// ============ HTTP Upgrade Handler ============
server.on("upgrade", function upgrade(request, socket, head) {
  const { pathname } = parse(request.url);
  console.log(`📍 Upgrade request: ${pathname}`);
  
  if (pathname === "/request") {
    wss1.handleUpgrade(request, socket, head, function done(ws) {
      wss1.emit("connection", ws, request);
    });
  } else if (pathname === "/sendSensorData") {
    wss2.handleUpgrade(request, socket, head, function done(ws) {
      wss2.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

// ============ Helper Functions ============
function sendMessageToClients(message) {
  let sentCount = 0;
  for (const user of users) {
    if (user.socket.readyState === 1) {
      user.socket.send(message);
      sentCount++;
    }
  }
  if (sentCount > 0) {
    console.log(`📤 Sent to ${sentCount} client(s)`);
  }
}

// ============ Graceful Shutdown ============
async function shutdown() {
  console.log("\n🛑 Shutting down gracefully...");
  
  stopBlynkPolling();
  stopEspBufferFlush();
  
  // Flush remaining buffer
  await flushEspBufferToDb();
  
  // Close MongoDB connection
  await client.close();
  console.log("✅ MongoDB connection closed");
  
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ============ Start Server ============
const PORT = 8080;

async function startServer() {
  await connectMongoDB();
  await getDeviceId();
  
  server.listen(PORT, () => {
    console.log(`🚀 WebSocket Server running on port ${PORT}`);
    console.log(`📡 Client endpoint: ws://localhost:${PORT}/request`);
    console.log(`📡 ESP32 endpoint: ws://localhost:${PORT}/sendSensorData`);
    console.log(`🔗 Blynk polling: ${BLYNK_POLL_INTERVAL}ms interval`);
    
    // Bắt đầu flush buffer ESP mỗi 2 phút
    startEspBufferFlush();
  });
}

startServer().catch(error => {
  console.error("❌ Failed to start server:", error);
  process.exit(1);
});