import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Home() {
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [standings, setStandings] = useState([]);
  const [recentMatches, setRecentMatches] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statusRes, standingsRes] = await Promise.all([
        api.get('/simulation/status'),
        api.get('/league/standings'),
      ]);
      setStatus(statusRes.data);
      setStandings(standingsRes.data.slice(0, 5));

      if (statusRes.data.currentRound > 1) {
        const prevRound = statusRes.data.currentRound - 1;
        const matchRes = await api.get(`/league/matches/round/${prevRound}`);
        setRecentMatches(matchRes.data.filter(m => m.status === 'FINISHED'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={styles.container}>

      {/* Hero */}
      <div style={styles.hero}>
        <h1 style={styles.heroTitle}>⚽ Football League Simulator</h1>
        <p style={styles.heroSub}>Welcome back, <strong>{user?.username}</strong>!</p>
        <div style={styles.heroStats}>
          <div style={styles.statBox}>
            <p style={styles.statVal}>💰 {user?.balance?.toFixed(2)}</p>
            <p style={styles.statLabel}>Balance</p>
          </div>
          <div style={styles.statBox}>
            <p style={styles.statVal}>Round {status?.currentRound ?? '—'} / 9</p>
            <p style={styles.statLabel}>Current Round</p>
          </div>
          <div style={styles.statBox}>
            <p style={styles.statVal}>
              {status?.roundInProgress ? '🔴 LIVE' : '⏸ Waiting'}
            </p>
            <p style={styles.statLabel}>Status</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Quick Actions</h2>
        <div style={styles.actionGrid}>
          <Link to="/live" style={styles.actionCard}>
            <span style={styles.actionIcon}>📺</span>
            <span style={styles.actionLabel}>Live Dashboard</span>
            <span style={styles.actionDesc}>Watch matches live & track your bets</span>
          </Link>
          <Link to="/betting" style={styles.actionCard}>
            <span style={styles.actionIcon}>🎲</span>
            <span style={styles.actionLabel}>Place Bets</span>
            <span style={styles.actionDesc}>Bet on upcoming matches</span>
          </Link>
          <Link to="/my-bets" style={styles.actionCard}>
            <span style={styles.actionIcon}>📋</span>
            <span style={styles.actionLabel}>My Bets</span>
            <span style={styles.actionDesc}>View your betting history</span>
          </Link>
          <Link to="/league" style={styles.actionCard}>
            <span style={styles.actionIcon}>📊</span>
            <span style={styles.actionLabel}>Full Standings</span>
            <span style={styles.actionDesc}>All teams and fixtures</span>
          </Link>
        </div>
      </div>

      <div style={styles.twoCol}>
        {/* Top 5 Standings */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>🏆 Top 5 Standings</h2>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Team</th>
                <th style={styles.th}>MP</th>
                <th style={styles.th}>GD</th>
                <th style={styles.th}>Pts</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, i) => (
                <tr key={team.id} style={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                  <td style={styles.td}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                  </td>
                  <td style={{ ...styles.td, textAlign: 'left' }}>{team.name}</td>
                  <td style={styles.td}>{team.matchesPlayed}</td>
                  <td style={styles.td}>{team.goalDifference > 0 ? `+${team.goalDifference}` : team.goalDifference}</td>
                  <td style={{ ...styles.td, color: '#00b4d8', fontWeight: 'bold' }}>{team.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link to="/league" style={styles.seeAll}>View Full Table →</Link>
        </div>

        {/* Recent Results */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📰 Recent Results</h2>
          {recentMatches.length === 0 && (
            <p style={styles.noData}>No matches played yet. Start Round 1!</p>
          )}
          {recentMatches.map(match => (
            <div key={match.id} style={styles.resultCard}>
              <span style={styles.resultTeam}>{match.homeTeam?.name}</span>
              <span style={styles.resultScore}>
                {match.homeScore} - {match.awayScore}
              </span>
              <span style={styles.resultTeam}>{match.awayTeam?.name}</span>
            </div>
          ))}
          <Link to="/live" style={styles.seeAll}>Go to Live Dashboard →</Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '24px', color: 'white' },
  hero: { background: 'linear-gradient(135deg, #0f3460, #16213e)', borderRadius: '16px', padding: '32px', textAlign: 'center', marginBottom: '32px', border: '1px solid #00b4d8' },
  heroTitle: { color: '#00b4d8', fontSize: '28px', marginBottom: '8px' },
  heroSub: { color: '#aaa', fontSize: '16px', marginBottom: '24px' },
  heroStats: { display: 'flex', justifyContent: 'center', gap: '32px' },
  statBox: { textAlign: 'center' },
  statVal: { fontSize: '20px', fontWeight: 'bold', color: 'white', marginBottom: '4px' },
  statLabel: { fontSize: '12px', color: '#aaa' },
  section: { marginBottom: '32px' },
  sectionTitle: { color: '#00b4d8', marginBottom: '16px' },
  actionGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' },
  actionCard: { background: '#16213e', borderRadius: '12px', padding: '20px', textDecoration: 'none', color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', border: '1px solid #0f3460', transition: 'border-color 0.2s', cursor: 'pointer' },
  actionIcon: { fontSize: '32px' },
  actionLabel: { fontWeight: 'bold', fontSize: '15px' },
  actionDesc: { fontSize: '12px', color: '#aaa', textAlign: 'center' },
  twoCol: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' },
  panel: { background: '#16213e', borderRadius: '12px', padding: '20px' },
  panelTitle: { color: '#00b4d8', marginBottom: '16px' },
  table: { width: '100%', borderCollapse: 'collapse', marginBottom: '12px' },
  th: { padding: '8px', textAlign: 'center', borderBottom: '2px solid #0f3460', color: '#aaa', fontSize: '12px' },
  td: { padding: '8px', textAlign: 'center', fontSize: '14px' },
  rowEven: { background: '#0f3460' },
  rowOdd: { background: '#16213e' },
  seeAll: { display: 'block', textAlign: 'right', color: '#00b4d8', textDecoration: 'none', fontSize: '13px', marginTop: '8px' },
  noData: { color: '#aaa', textAlign: 'center', padding: '20px' },
  resultCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: '#0f3460', borderRadius: '8px', marginBottom: '8px' },
  resultTeam: { flex: 1, fontSize: '13px', textAlign: 'center' },
  resultScore: { padding: '4px 12px', background: '#1a1a2e', borderRadius: '4px', fontWeight: 'bold', color: '#06d6a0', minWidth: '60px', textAlign: 'center' },
};