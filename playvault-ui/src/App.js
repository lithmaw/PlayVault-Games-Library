import './App.css';
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import FigmaLayout from "./figmaLayout";
import PrivatePage from "./pages/private";
import WishlistPage from "./pages/wishlist";
import AdminAddGamePage from "./pages/adminAddGame";
import AdminAddCoupon from "./pages/adminCoupons";

function App() {
  return (

    <Router>
      <Routes>

        <Route path="/" element={<FigmaLayout />} />

        <Route path="/pages/wishlist" element={<WishlistPage />} />

        <Route path="/pages/private" element={<PrivatePage />} />

        <Route path="/admin/add-game" element={<AdminAddGamePage />} />

        <Route path="/admin/add-coupon" element={<AdminAddCoupon />} />
      </Routes>
    </Router>
  );
}

export default App;