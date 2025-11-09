import React from "react";

const AboutUs = () => {
  const teamMembers = [
    {
      id: 1,
      name: "Nguyễn Văn A",
      role: "Team Leader & Full-stack Developer",
      image: "https://via.placeholder.com/200",
      description: "Chuyên về phát triển IoT và hệ thống nhúng. Có 3 năm kinh nghiệm trong lĩnh vực automation.",
      email: "nguyenvana@example.com",
      github: "https://github.com/nguyenvana"
    },
    {
      id: 2,
      name: "Trần Thị B",
      role: "Frontend Developer",
      image: "https://via.placeholder.com/200",
      description: "Chuyên về React và UI/UX. Đam mê tạo ra những giao diện người dùng đẹp mắt và dễ sử dụng.",
      email: "tranthib@example.com",
      github: "https://github.com/tranthib"
    },
    {
      id: 3,
      name: "Lê Văn C",
      role: "Hardware Engineer",
      image: "https://via.placeholder.com/200",
      description: "Chuyên về thiết kế mạch và lập trình vi điều khiển. Có kinh nghiệm với Arduino và ESP32.",
      email: "levanc@example.com",
      github: "https://github.com/levanc"
    },
    {
      id: 4,
      name: "Phạm Thị D",
      role: "Backend Developer",
      image: "https://via.placeholder.com/200",
      description: "Chuyên về Node.js và WebSocket. Phát triển API và xử lý dữ liệu real-time.",
      email: "phamthid@example.com",
      github: "https://github.com/phamthid"
    },
    {
      id: 5,
      name: "Phạm Thị E",
      role: "Backend Developer",
      image: "https://via.placeholder.com/200",
      description: "Chuyên về Node.js và WebSocket. Phát triển API và xử lý dữ liệu real-time.",
      email: "phamthid@example.com",
      github: "https://github.com/phamthid"
    }
  ];

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px" }}>
      {/* Header Section */}
      <div style={{ textAlign: "center", marginBottom: "60px" }}>
        <h1 style={{ fontSize: "42px", fontWeight: "bold", marginBottom: "16px", color: "#333" }}>
          About Us
        </h1>
        <p style={{ fontSize: "18px", color: "#666", maxWidth: "700px", margin: "0 auto", lineHeight: "1.6" }}>
          Chúng tôi là nhóm sinh viên đam mê công nghệ IoT, luôn nỗ lực tạo ra những giải pháp 
          thông minh cho nông nghiệp hiện đại. Dự án hệ thống tưới cây tự động của chúng tôi 
          kết hợp giữa phần cứng và phần mềm để mang lại hiệu quả tối ưu.
        </p>
      </div>

      {/* Project Info */}
      <div style={{ 
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", 
        padding: "40px", 
        borderRadius: "16px", 
        marginBottom: "60px",
        color: "white"
      }}>
        <h2 style={{ fontSize: "32px", marginBottom: "20px", textAlign: "center" }}>
          Về Dự Án
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "30px" }}>
          <div style={{ textAlign: "center" }}>
            <h3 style={{ fontSize: "48px", fontWeight: "bold", marginBottom: "8px" }}>IoT</h3>
            <p style={{ fontSize: "16px", opacity: 0.9 }}>Internet of Things</p>
          </div>
          <div style={{ textAlign: "center" }}>
            <h3 style={{ fontSize: "48px", fontWeight: "bold", marginBottom: "8px" }}>24/7</h3>
            <p style={{ fontSize: "16px", opacity: 0.9 }}>Giám sát liên tục</p>
          </div>
          <div style={{ textAlign: "center" }}>
            <h3 style={{ fontSize: "48px", fontWeight: "bold", marginBottom: "8px" }}>Smart</h3>
            <p style={{ fontSize: "16px", opacity: 0.9 }}>Tự động thông minh</p>
          </div>
        </div>
      </div>

      {/* Team Members Section */}
      <div>
        <h2 style={{ 
          fontSize: "36px", 
          fontWeight: "bold", 
          textAlign: "center", 
          marginBottom: "50px",
          color: "#333"
        }}>
          Đội Ngũ Phát Triển
        </h2>
        
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", 
          gap: "30px" 
        }}>
          {teamMembers.map((member) => (
            <div
              key={member.id}
              style={{
                border: "1px solid #e0e0e0",
                borderRadius: "12px",
                padding: "24px",
                textAlign: "center",
                background: "#fff",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                transition: "all 0.3s ease",
                cursor: "pointer"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-8px)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.15)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
              }}
            >
              <img
                src={member.image}
                alt={member.name}
                style={{
                  width: "150px",
                  height: "150px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  marginBottom: "20px",
                  border: "4px solid #667eea"
                }}
              />
              <h3 style={{ fontSize: "22px", fontWeight: "bold", marginBottom: "8px", color: "#333" }}>
                {member.name}
              </h3>
              <p style={{ 
                fontSize: "14px", 
                color: "#667eea", 
                fontWeight: "600", 
                marginBottom: "16px",
                textTransform: "uppercase",
                letterSpacing: "0.5px"
              }}>
                {member.role}
              </p>
              <p style={{ fontSize: "14px", color: "#666", lineHeight: "1.6", marginBottom: "20px" }}>
                {member.description}
              </p>
              
              {/* Contact Links */}
              <div style={{ display: "flex", justifyContent: "center", gap: "16px" }}>
                <a
                  href={`mailto:${member.email}`}
                  style={{
                    padding: "8px 16px",
                    background: "#667eea",
                    color: "white",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontSize: "13px",
                    fontWeight: "500",
                    transition: "background 0.3s"
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#5568d3"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "#667eea"}
                >
                  Email
                </a>
                <a
                  href={member.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "8px 16px",
                    background: "#333",
                    color: "white",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontSize: "13px",
                    fontWeight: "500",
                    transition: "background 0.3s"
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#1a1a1a"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "#333"}
                >
                  GitHub
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technologies Section */}
      <div style={{ marginTop: "80px", textAlign: "center" }}>
        <h2 style={{ fontSize: "32px", fontWeight: "bold", marginBottom: "30px", color: "#333" }}>
          Công Nghệ Sử Dụng
        </h2>
        <div style={{ 
          display: "flex", 
          flexWrap: "wrap", 
          justifyContent: "center", 
          gap: "16px" 
        }}>
          {["React", "Node.js", "WebSocket", "Arduino", "ESP32", "Blynk", "MongoDB"].map((tech) => (
            <span
              key={tech}
              style={{
                padding: "12px 24px",
                background: "#f5f5f5",
                borderRadius: "24px",
                fontSize: "16px",
                fontWeight: "500",
                color: "#333",
                border: "2px solid #e0e0e0"
              }}
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AboutUs;