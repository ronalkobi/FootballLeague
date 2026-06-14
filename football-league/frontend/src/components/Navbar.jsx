import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav style={styles.nav}>
      <span style={styles.logo}>⚽ Football League</span>
      <div style={styles.links}>
        {[
          { to: '/', label: '🏠 Home' },
          { to: '/live', label: '📺 Live' },
          { to: '/league', label: '📊 League' },
          { to: '/betting', label: '🎲 Betting' },
          { to: '/my-bets', label: '📋 My Bets' },
          { to: '/profile', label: '👤 Profile' },
        ].map(({ to, label }) => (
          <Link key={to} to={to}
            style={isActive(to) ? styles.linkActive : styles.link}>
            {label}
          </Link>
        ))}
      </div>
      <div style={styles.user}>
        <span style={styles.balance}>💰 {user?.balance?.toFixed(2)}</span>
        <button style={styles.logoutBtn} onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}

const styles = {
  nav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#16213e', padding: '12px 24px', position: 'sticky', top: 0, zIndex: 100, borderBottom: '2px solid #0f3460' },
  logo: { color: '#00b4d8', fontWeight: 'bold', fontSize: '18px', whiteSpace: 'nowrap' },
  links: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  link: { color: '#ccc', textDecoration: 'none', padding: '7px 12px', borderRadius: '6px', background: '#0f3460', fontSize: '13px', transition: 'all 0.2s' },
  linkActive: { color: 'white', textDecoration: 'none', padding: '7px 12px', borderRadius: '6px', background: '#00b4d8', fontSize: '13px', fontWeight: 'bold' },
  user: { display: 'flex', alignItems: 'center', gap: '12px', whiteSpace: 'nowrap' },
  balance: { color: '#06d6a0', fontWeight: 'bold', fontSize: '15px' },
  logoutBtn: { padding: '7px 14px', background: '#e63946', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }
};