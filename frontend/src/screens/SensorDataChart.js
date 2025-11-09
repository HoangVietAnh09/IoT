import React, { useEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Row, Container, Col } from "react-bootstrap";

const SensorChart = () => {
  const ws = useRef();
  const [data, setData] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");

  useEffect(() => {
    ws.current = new WebSocket("ws://localhost:8080/request");

    ws.current.onopen = () => {
      setConnectionStatus("Connected");
      console.log("✅ WebSocket connected");
    };

    ws.current.onmessage = (ev) => {
      const message = JSON.parse(ev.data);
      console.log(
        `Received message :: Temp=${message.temp}, Humi=${message.humi}, Soil=${message.soil}, Pump=${message.pump}`
      );
      setData((currentData) => limitData(currentData, message));
    };

    ws.current.onerror = (error) => {
      console.error("WebSocket error:", error);
      setConnectionStatus("Error");
    };

    ws.current.onclose = () => {
      console.log("Client socket closed!");
      setConnectionStatus("Disconnected");
    };

    // Hàm giới hạn và thêm dữ liệu
    function limitData(currentData, message) {
      let newData = [...currentData];
      if (newData.length > 24) newData.shift();

      const now = new Date().toLocaleTimeString();

      newData.push({
        id: now,
        temp: message.temp ?? 0,
        humi: message.humi ?? 0,
        soil: message.soil ?? 0,
        pump: message.pump ?? 0,
      });

      return newData;
    }

    return () => {
      ws.current.close();
    };
  }, []);

  // ===== Blynk REST =====
  const BLYNK_DEVICE_TOKEN = "RVZds2I5XtNttfUQ_UkX_73GTsCUvI4u";
  const VPIN_PUMP = 5;

  async function sendPumpCommand(on) {
    const value = on ? 1 : 0;
    const url = `https://blynk.cloud/external/api/update?token=${BLYNK_DEVICE_TOKEN}&v${VPIN_PUMP}=${value}`;

    try {
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} ${res.statusText} - ${txt}`);
      }

      let bodyText = await res.text();
      console.log("Blynk update response:", bodyText);
    } catch (err) {
      console.error("Failed to send pump command:", err);
      alert("Gửi lệnh bơm thất bại. Xem console để biết thêm chi tiết.");
    }
  }

  /////////// Hàm AI /////////////
  function getLatest() {
    return data?.length ? data[data.length - 1] : null;
  }

  const THRESHOLDS = {
    temp: { min: 15, max: 35 },
    humi: { min: 40, max: 80 },
    soil: { min: 30, max: 80 },
  };

  function getAlerts() {
    const last = getLatest();
    if (!last) return [];

    const alerts = [];
    const { temp = 0, humi = 0, soil = 0, pump = 0 } = last;

    if (soil < THRESHOLDS.soil.min) {
      alerts.push({
        level: "high",
        text: `Soil too dry: ${soil}% (< ${THRESHOLDS.soil.min}%)`,
      });
    } else if (soil > THRESHOLDS.soil.max) {
      alerts.push({
        level: "low",
        text: `Soil too wet: ${soil}% (> ${THRESHOLDS.soil.max}%)`,
      });
    }

    if (temp < THRESHOLDS.temp.min || temp > THRESHOLDS.temp.max) {
      alerts.push({
        level: "medium",
        text: `Temp out of range: ${temp}°C (Expected ${THRESHOLDS.temp.min}–${THRESHOLDS.temp.max})`,
      });
    }

    if (humi < THRESHOLDS.humi.min || humi > THRESHOLDS.humi.max) {
      alerts.push({
        level: "medium",
        text: `Humidity out of range: ${humi}% (Expected ${THRESHOLDS.humi.min}–${THRESHOLDS.humi.max})`,
      });
    }

    if (soil < THRESHOLDS.soil.min && pump !== 1) {
      alerts.push({
        level: "hint",
        text: "Soil is dry while pump is OFF → consider turning ON.",
      });
    }

    return alerts;
  }

  return (
    <Container fluid className="p-3">
      <Row className="g-4">
        {/* LEFT: ~80% */}
        <Col lg={9} style={{ flexBasis: "80%", maxWidth: "80%" }}>
          {/* Hàng tiêu đề */}
          <Row className="justify-content-between align-items-center mb-3">
            <Col xs="auto">
              <h1 className="header">Real time IOT Sensor Data Using Websockets</h1>
            </Col>
            <Col xs="auto">
              <span
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  fontSize: 14,
                  background:
                    connectionStatus === "Connected"
                      ? "#f6ffed"
                      : connectionStatus === "Connecting..."
                      ? "#fffbe6"
                      : "#fff2f0",
                  border: `1px solid ${
                    connectionStatus === "Connected"
                      ? "#b7eb8f"
                      : connectionStatus === "Connecting..."
                      ? "#ffe58f"
                      : "#ffccc7"
                  }`,
                  color:
                    connectionStatus === "Connected"
                      ? "#389e0d"
                      : connectionStatus === "Connecting..."
                      ? "#d48806"
                      : "#cf1322",
                }}
              >
                {connectionStatus === "Connected" ? "🟢" : connectionStatus === "Connecting..." ? "🟡" : "🔴"}{" "}
                {connectionStatus}
              </span>
            </Col>
          </Row>

          {/* Biểu đồ 1 */}
          <Row className="justify-content-md-center mb-4">
            <div style={{ width: 1000, height: 400 }}>
              <ResponsiveContainer>
                <LineChart
                  width={800}
                  height={400}
                  data={data}
                  margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="id" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="temp"
                    stroke="#ff0000"
                    activeDot={{ r: 6 }}
                    strokeWidth="3"
                    name="Temperature (°C)"
                  />
                  <Line
                    type="monotone"
                    dataKey="humi"
                    stroke="#00bfff"
                    activeDot={{ r: 6 }}
                    strokeWidth="3"
                    name="Humidity (%)"
                  />
                  <Line
                    type="monotone"
                    dataKey="soil"
                    stroke="#00cc66"
                    activeDot={{ r: 6 }}
                    strokeWidth="3"
                    name="Soil Moisture (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Row>

          {/* Trạng thái Pump */}
          <Row className="justify-content-start mb-4">
            <Col xs="auto">
              <h3 className="header" style={{ fontWeight: "bold" }}>
                Pump Status:&nbsp;
                <span
                  style={{
                    color:
                      data.length > 0 && data[data.length - 1].pump === 1
                        ? "green"
                        : "red",
                  }}
                >
                  {data.length > 0 && data[data.length - 1].pump === 1
                    ? "ON"
                    : "OFF"}
                </span>
              </h3>
            </Col>
          </Row>

          {/* Biểu đồ 2 */}
          <Row className="justify-content-md-center mb-4">
            <div style={{ width: 1000, height: 400 }}>
              <ResponsiveContainer>
                <LineChart
                  width={800}
                  height={400}
                  data={data}
                  margin={{ top: 0, right: 0, left: 0, bottom: 36 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="id" height={28} tickMargin={10} />
                  <YAxis domain={[0, 2]} />
                  <Tooltip />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    height={28}
                    wrapperStyle={{ bottom: 0 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="pump"
                    stroke="#00bfff"
                    activeDot={{ r: 6 }}
                    strokeWidth="3"
                    name="Pump Status (0=OFF, 1=ON)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Row>
        </Col>

        {/* RIGHT: ~20% */}
        <Col
          lg={3}
          style={{
            flexBasis: "20%",
            maxWidth: "20%",
            position: "sticky",
            top: 16,
            alignSelf: "flex-start",
            height: "fit-content",
          }}
        >
          {/* Card 1: Pump Control */}
          <div
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: 16,
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              background: "#fff",
              marginBottom: 16,
            }}
          >
            <h4 style={{ marginBottom: 12 }}>Pump Control</h4>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button
                className="btn btn-success"
                onClick={() => sendPumpCommand(true)}
                style={{ flex: 1 }}
              >
                Turn ON
              </button>
              <button
                className="btn btn-danger"
                onClick={() => sendPumpCommand(false)}
                style={{ flex: 1 }}
              >
                Turn OFF
              </button>
            </div>

            <div
              style={{
                fontSize: 14,
                padding: "8px 12px",
                borderRadius: 6,
                background: data.at(-1)?.pump === 1 ? "#f6ffed" : "#fff2f0",
                border: `1px solid ${data.at(-1)?.pump === 1 ? "#b7eb8f" : "#ffccc7"}`,
              }}
            >
              Current Status:&nbsp;
              <strong style={{ color: data.at(-1)?.pump === 1 ? "green" : "red" }}>
                {data.at(-1)?.pump === 1 ? "ON" : "OFF"}
              </strong>
            </div>

            <hr />

            <div style={{ fontSize: 12, opacity: 0.7 }}>
              Remote pump adjustment. Press "Turn ON" to turn on the pump, "Turn OFF" to turn
              off the pump
            </div>
          </div>

          {/* Card 2: Plant Alerts */}
          <div
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: 16,
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              background: "#fff",
            }}
          >
            <h4 style={{ marginBottom: 12 }}>Plant Alerts</h4>

            {(() => {
              const alerts = getAlerts();
              if (!alerts.length) {
                return (
                  <div
                    style={{
                      fontSize: 14,
                      padding: "8px 12px",
                      borderRadius: 6,
                      background: "#f6ffed",
                      border: "1px solid #b7eb8f",
                      color: "#389e0d",
                    }}
                  >
                    All good! No alerts.
                  </div>
                );
              }
              return (
                <ul style={{ paddingLeft: 18, marginBottom: 0 }}>
                  {alerts.map((a, idx) => (
                    <li key={idx} style={{ marginBottom: 8, fontSize: 14 }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          marginRight: 8,
                          background:
                            a.level === "high"
                              ? "#ff4d4f"
                              : a.level === "medium"
                              ? "#faad14"
                              : a.level === "low"
                              ? "#1677ff"
                              : "#52c41a",
                        }}
                      />
                      {a.text}
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default SensorChart;