import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function League() {
  const [standings, setStandings] = useState([]);
  const [matches, setMatches] = useState([]);
  const [round, setRound] = useState(1);
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(false);

  const initLeague = async () => {
    setLoading(true);
    try {
      await api.post('/league/init');
      setInitialized(true);
      fetchStandings();
      fetchMatches(1);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const fetchStandings = async () => {
    const res = await api.get('/league/standings');
    setStandings(res.data);
  };

  const fetchMatches = async (r) => {
    const res = await api.get(`/league/matches/round/${r}`);
    setMatches(res.data);
    setRound(r);
  };

  useEffect(() => {
    fetchStandings();
    fetchMatches(1);
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>⚽ Football League</h1>

      {!initialized && (
        <button style={styles.initBtn} onClick={initLeague} disabled={loading}>
          {loading ? 'Initializing...' : '🚀 Start New League'}
        </button>
      )}

      <div style={styles.grid}>
        {/* Standings Table */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📊 Standings</h2>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>#</th>
                <th style={styles.th}>Team</th>
                <th style={styles.th}>P</th>
                <th style={styles.th}>W</th>
                <th style={styles.th}>D</th>
                <th style={styles.th}>L</th>
                <th style={styles.th}>GD</th>
                <th style={styles.th}>Pts</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, i) => (
                <tr key={team.id} style={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                  <td style={styles.td}>{i + 1}</td>
                  <td style={styles.td}>{team.name}</td>
                  <td style={styles.td}>{team.matchesPlayed}</td>
                  <td style={styles.td}>{team.wins}</td>
                  <td style={styles.td}>{team.draws}</td>
                  <td style={styles.td}>{team.losses}</td>
                  <td style={styles.td}>{team.goalDifference}</td>
                  <td style={{...styles.td, fontWeight:'bold', color:'#00b4d8'}}>{team.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Matches Panel */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>📅 Round {round} Matches</h2>
          <div style={styles.roundBtns}>
            {Array.from({length: 9}, (_, i) => i + 1).map(r => (
              <button key={r} style={round === r ? styles.roundBtnActive : styles.roundBtn}
                onClick={() => fetchMatches(r)}>
                R{r}
              </button>
            ))}
          </div>
        {matches.map(match => (
        <div key={match.id} style={styles.matchCard}>
            <span style={styles.teamName}>{match.homeTeam.name}</span>
            <span style={{
            ...styles.score,
            color: match.status === 'FINISHED' ? '#06d6a0' :
                    match.status === 'LIVE' ? '#ffd166' : 'white'
            }}>
            {match.status === 'SCHEDULED'
                ? 'vs'
                : `${match.homeScore} - ${match.awayScore}`}
            </span>
            <span style={styles.teamName}>{match.awayTeam.name}</span>
            <span style={{
            ...styles.status,
            color: match.status === 'FINISHED' ? '#06d6a0' :
                    match.status === 'LIVE' ? '#ffd166' : '#aaa'
            }}>
            {match.status === 'LIVE' ? '🔴 LIVE' :
            match.status === 'FINISHED' ? '✅' : '📅'}
            </span>
        </div>
        ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '24px', color: 'white' },
  title: { textAlign: 'center', color: '#00b4d8', marginBottom: '24px' },
  initBtn: { display: 'block', margin: '0 auto 24px', padding: '14px 32px', background: '#06d6a0', color: '#1a1a2e', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', maxWidth: '1200px', margin: '0 auto' },
  panel: { background: '#16213e', borderRadius: '12px', padding: '20px' },
  panelTitle: { color: '#00b4d8', marginBottom: '16px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '10px 8px', textAlign: 'center', borderBottom: '2px solid #0f3460', color: '#aaa', fontSize: '13px' },
  td: { padding: '10px 8px', textAlign: 'center', fontSize: '14px' },
  rowEven: { background: '#0f3460' },
  rowOdd: { background: '#16213e' },
  roundBtns: { display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' },
  roundBtn: { padding: '6px 12px', background: '#0f3460', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  roundBtnActive: { padding: '6px 12px', background: '#00b4d8', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  matchCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#0f3460', borderRadius: '8px', marginBottom: '8px' },
  teamName: { flex: 1, textAlign: 'center', fontSize: '13px' },
  score: { padding: '4px 12px', background: '#1a1a2e', borderRadius: '4px', fontWeight: 'bold', color: '#00b4d8' },
  status: { fontSize: '11px', color: '#aaa', marginLeft: '8px' }
};