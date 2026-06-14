import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './context/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Home from './pages/Home';
import League from './pages/League';
import Betting from './pages/Betting';
import MyBets from './pages/MyBets';
import Navbar from './components/Navbar';
import LiveDashboard from './pages/LiveDashboard';


export default function App() {
  const ProtectedLayout = ({ children }) => (
  <ProtectedRoute>
    <Navbar />
    {children}
  </ProtectedRoute>
  );
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedLayout><Home /></ProtectedLayout>} />
          <Route path="/" element={<ProtectedLayout><Home /></ProtectedLayout>} />
          <Route path="/league" element={<ProtectedLayout><League /></ProtectedLayout>} />
          <Route path="/betting" element={<ProtectedLayout><Betting /></ProtectedLayout>} />
          <Route path="/my-bets" element={<ProtectedLayout><MyBets /></ProtectedLayout>} />
          <Route path="/profile" element={<ProtectedLayout><Profile /></ProtectedLayout>} />
          <Route path="/live" element={<ProtectedLayout><LiveDashboard /></ProtectedLayout>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}