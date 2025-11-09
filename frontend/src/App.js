import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import SensorChart from "./screens/SensorDataChart";
import AboutUs from "./components/AboutUs";
const App = () => {
  return (
    <Router>
      <Header />
      <main className="py-3">
        <Routes>
          <Route exact path="/" element={<SensorChart />}></Route>
          <Route path="/about" element={<AboutUs />}></Route>
        </Routes>
      </main>
      <Footer />
    </Router>
  );
};

export default App;
