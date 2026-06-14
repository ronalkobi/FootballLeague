import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function MyBets() {
  const { refreshUser } = useAuth();
  const [bets, setBets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBets();
  }, []);

  const fetchBets = async () => {
    try {
      const res = await api.get('/bets/my');
      setBets(res.data);
      await refreshUser();
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const getStatusColor = (status) => {
    if (status === 'WON') return '#06d6a0';
    if (status === 'LOST') return '#ef476f';
    return '#ffd166';
  };

  const getStatusIcon = (status) => {
    if (status === 'WON') return '✅';
    if (status === 'LOST') return '❌';
    return '⏳';
  };

  const totalStaked = bets.reduce((sum, b) => sum + b.stake, 0);
  const totalWon = bets.reduce((sum, b) => sum + b.payout, 0);
  const netProfit = totalWon - totalStaked;

  if (loading) return <div style={{ color: 'white', textAlign: 'center', padding: '40px' }}>Loading...</div>;

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>📋 My Bets</h1>

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Total Bets</p>
          <p style={styles.summaryValue}>{bets.length}</p>
        </div>
        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Total Staked</p>
          <p style={styles.summaryValue}>💰 {totalStaked.toFixed(2)}</p>
        </div>
        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Total Won</p>
          <p style={{ ...styles.summaryValue, color: '#06d6a0' }}>💰 {totalWon.toFixed(2)}</p>
        </div>
        <div style={styles.summaryCard}>
          <p style={styles.summaryLabel}>Net Profit</p>
          <p style={{ ...styles.summaryValue, color: netProfit >= 0 ? '#06d6a0' : '#ef476f' }}>
            {netProfit >= 0 ? '+' : ''}{netProfit.toFixed(2)}
          </p>
        </div>
      </div>

      {bets.length === 0 && (
        <p style={styles.noBets}>No bets placed yet. Go to the betting page to place your first bet!</p>
      )}

      {bets.map(bet => (
        <div key={bet.id} style={styles.betCard}>
          <div style={styles.betHeader}>
            <span style={styles.matchInfo}>
              Round {bet.match?.round} — Match #{bet.match?.id}
            </span>
            <span style={{ color: getStatusColor(bet.status), fontWeight: 'bold' }}>
              {getStatusIcon(bet.status)} {bet.status}
            </span>
          </div>

          <div style={styles.betDetails}>
            <div style={styles.betDetail}>
              <span style={styles.label}>Prediction</span>
              <span style={styles.value}>
                {bet.predictedOutcome === 'HOME_WIN' ? '🏠 Home Win' :
                 bet.predictedOutcome === 'DRAW' ? '🤝 Draw' : '✈️ Away Win'}
              </span>
            </div>
            <div style={styles.betDetail}>
              <span style={styles.label}>Stake</span>
              <span style={styles.value}>💰 {bet.stake}</span>
            </div>
            <div style={styles.betDetail}>
              <span style={styles.label}>Odds</span>
              <span style={styles.value}>{bet.odds}x</span>
            </div>
            <div style={styles.betDetail}>
              <span style={styles.label}>
                {bet.status === 'PENDING' ? 'Potential Payout' : 'Payout'}
              </span>
              <span style={{ ...styles.value, color: '#06d6a0' }}>
                💰 {bet.status === 'PENDING'
                  ? (bet.stake * bet.odds).toFixed(2)
                  : bet.payout}
              </span>
            </div>
          </div>

          {bet.match?.status === 'FINISHED' && (
            <div style={styles.result}>
              Final Score: {bet.match.homeScore} - {bet.match.awayScore}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '24px', color: 'white' },
  title: { textAlign: 'center', color: '#00b4d8', marginBottom: '24px' },
  summary: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', maxWidth: '800px', margin: '0 auto 32px' },
  summaryCard: { background: '#16213e', borderRadius: '12px', padding: '16px', textAlign: 'center' },
  summaryLabel: { color: '#aaa', fontSize: '13px', marginBottom: '8px' },
  summaryValue: { fontSize: '20px', fontWeight: 'bold', color: 'white' },
  noBets: { textAlign: 'center', color: '#aaa', fontSize: '16px' },
  betCard: { background: '#16213e', borderRadius: '12px', padding: '20px', marginBottom: '12px', maxWidth: '700px', margin: '0 auto 12px' },
  betHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '16px', alignItems: 'center' },
  matchInfo: { color: '#aaa', fontSize: '14px' },
  betDetails: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' },
  betDetail: { textAlign: 'center' },
  label: { display: 'block', color: '#aaa', fontSize: '12px', marginBottom: '4px' },
  value: { display: 'block', fontWeight: 'bold', fontSize: '15px' },
  result: { marginTop: '12px', textAlign: 'center', color: '#00b4d8', fontWeight: 'bold' }
};