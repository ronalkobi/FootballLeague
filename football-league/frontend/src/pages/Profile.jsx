import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.put('/auth/profile', { username });
      await refreshUser();
      setMessage('✅ Profile updated successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed');
    }
  };

  const handleLogout = () => logout();

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>👤 My Profile</h2>

        <div style={styles.infoGrid}>
          <div style={styles.infoBox}>
            <p style={styles.infoLabel}>Username</p>
            <p style={styles.infoValue}>{user?.username}</p>
          </div>
          <div style={styles.infoBox}>
            <p style={styles.infoLabel}>Email</p>
            <p style={styles.infoValue}>{user?.email}</p>
          </div>
          <div style={styles.infoBox}>
            <p style={styles.infoLabel}>Balance</p>
            <p style={{ ...styles.infoValue, color: '#06d6a0' }}>
              💰 {user?.balance?.toFixed(2)}
            </p>
          </div>
        </div>

        <div style={styles.divider} />

        <h3 style={styles.subtitle}>Edit Profile</h3>
        {message && <p style={styles.success}>{message}</p>}
        {error && <p style={styles.error}>{error}</p>}

        <form onSubmit={handleUpdate}>
          <label style={styles.label}>New Username</label>
          <input style={styles.input} type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="Enter new username" />
          <button style={styles.button} type="submit">Update Profile</button>
        </form>

        <div style={styles.divider} />

        <button style={styles.logoutBtn} onClick={handleLogout}>
          🚪 Logout
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '40px 24px', color: 'white', display: 'flex', justifyContent: 'center' },
  card: { background: '#16213e', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '500px', height: 'fit-content' },
  title: { color: '#00b4d8', marginBottom: '24px', textAlign: 'center' },
  infoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '24px' },
  infoBox: { background: '#0f3460', borderRadius: '8px', padding: '12px', textAlign: 'center' },
  infoLabel: { color: '#aaa', fontSize: '11px', marginBottom: '4px' },
  infoValue: { fontWeight: 'bold', fontSize: '14px', wordBreak: 'break-all' },
  divider: { height: '1px', background: '#0f3460', margin: '20px 0' },
  subtitle: { color: '#00b4d8', marginBottom: '16px' },
  label: { display: 'block', color: '#aaa', fontSize: '13px', marginBottom: '6px' },
  input: { width: '100%', padding: '12px', marginBottom: '16px', borderRadius: '8px', border: '1px solid #444', background: '#0f3460', color: 'white', boxSizing: 'border-box', fontSize: '14px' },
  button: { width: '100%', padding: '12px', background: '#00b4d8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' },
  logoutBtn: { width: '100%', padding: '12px', background: '#e63946', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' },
  success: { color: '#06d6a0', marginBottom: '12px', textAlign: 'center' },
  error: { color: '#ef476f', marginBottom: '12px', textAlign: 'center' }
};