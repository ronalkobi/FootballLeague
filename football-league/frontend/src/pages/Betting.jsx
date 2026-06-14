import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Betting() {
  const [matches, setMatches] = useState([]);
  const [odds, setOdds] = useState({});
  const [stakes, setStakes] = useState({});
  const [selections, setSelections] = useState({});
  const [messages, setMessages] = useState({});
  const [round, setRound] = useState(1);

  useEffect(() => {
    fetchMatches(round);
  }, [round]);

  const fetchMatches = async (r) => {
    const res = await api.get(`/league/matches/round/${r}`);
    const scheduled = res.data.filter(m => m.status === 'SCHEDULED');
    setMatches(scheduled);
    // Fetch odds for each match
    scheduled.forEach(async (match) => {
      const oddsRes = await api.get(`/bets/odds/${match.id}`);
      setOdds(prev => ({ ...prev, [match.id]: oddsRes.data }));
    });
  };

  const placeBet = async (matchId) => {
    const outcome = selections[matchId];
    const stake = stakes[matchId];
    if (!outcome) return setMessages(prev => ({ ...prev, [matchId]: 'Select an outcome first' }));
    if (!stake || stake <= 0) return setMessages(prev => ({ ...prev, [matchId]: 'Enter a valid stake' }));

    try {
      await api.post('/bets/place', {
        matchId,
        predictedOutcome: outcome,
        stake: parseFloat(stake)
      });
      setMessages(prev => ({ ...prev, [matchId]: '✅ Bet placed successfully!' }));
      setSelections(prev => ({ ...prev, [matchId]: null }));
      setStakes(prev => ({ ...prev, [matchId]: '' }));
    } catch (err) {
      setMessages(prev => ({
        ...prev,
        [matchId]: err.response?.data?.message || 'Failed to place bet'
      }));
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>🎲 Place Your Bets</h1>

      <div style={styles.roundBtns}>
        {Array.from({ length: 9 }, (_, i) => i + 1).map(r => (
          <button key={r}
            style={round === r ? styles.roundBtnActive : styles.roundBtn}
            onClick={() => setRound(r)}>
            Round {r}
          </button>
        ))}
      </div>

      {matches.length === 0 && (
        <p style={styles.noMatches}>No scheduled matches in this round.</p>
      )}

      {matches.map(match => (
        <div key={match.id} style={styles.matchCard}>
          <div style={styles.matchHeader}>
            <span style={styles.teamName}>{match.homeTeam?.name}</span>
            <span style={styles.vs}>vs</span>
            <span style={styles.teamName}>{match.awayTeam?.name}</span>
          </div>

          {odds[match.id] && (
            <div style={styles.oddsRow}>
              <button
                style={selections[match.id] === 'HOME_WIN' ? styles.oddsBtnActive : styles.oddsBtn}
                onClick={() => setSelections(prev => ({ ...prev, [match.id]: 'HOME_WIN' }))}>
                🏠 Home Win<br />
                <strong>{odds[match.id].homeOdds}x</strong>
              </button>
              <button
                style={selections[match.id] === 'DRAW' ? styles.oddsBtnActive : styles.oddsBtn}
                onClick={() => setSelections(prev => ({ ...prev, [match.id]: 'DRAW' }))}>
                🤝 Draw<br />
                <strong>{odds[match.id].drawOdds}x</strong>
              </button>
              <button
                style={selections[match.id] === 'AWAY_WIN' ? styles.oddsBtnActive : styles.oddsBtn}
                onClick={() => setSelections(prev => ({ ...prev, [match.id]: 'AWAY_WIN' }))}>
                ✈️ Away Win<br />
                <strong>{odds[match.id].awayOdds}x</strong>
              </button>
            </div>
          )}

          <div style={styles.stakeRow}>
            <input
              style={styles.stakeInput}
              type="number"
              placeholder="Stake amount"
              value={stakes[match.id] || ''}
              onChange={e => setStakes(prev => ({ ...prev, [match.id]: e.target.value }))}
            />
            {selections[match.id] && stakes[match.id] && odds[match.id] && (
              <span style={styles.potentialWin}>
                Potential win: 💰
                {(stakes[match.id] * odds[match.id][
                  selections[match.id] === 'HOME_WIN' ? 'homeOdds' :
                  selections[match.id] === 'DRAW' ? 'drawOdds' : 'awayOdds'
                ]).toFixed(2)}
              </span>
            )}
          </div>

          <button style={styles.betBtn} onClick={() => placeBet(match.id)}>
            Place Bet
          </button>

          {messages[match.id] && (
            <p style={styles.message}>{messages[match.id]}</p>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '24px', color: 'white' },
  title: { textAlign: 'center', color: '#00b4d8', marginBottom: '24px' },
  roundBtns: { display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap', justifyContent: 'center' },
  roundBtn: { padding: '8px 16px', background: '#0f3460', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  roundBtnActive: { padding: '8px 16px', background: '#00b4d8', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  noMatches: { textAlign: 'center', color: '#aaa', fontSize: '16px' },
  matchCard: { background: '#16213e', borderRadius: '12px', padding: '20px', marginBottom: '16px', maxWidth: '700px', margin: '0 auto 16px' },
  matchHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  teamName: { fontSize: '16px', fontWeight: 'bold', flex: 1, textAlign: 'center' },
  vs: { color: '#aaa', padding: '0 12px' },
  oddsRow: { display: 'flex', gap: '12px', marginBottom: '16px' },
  oddsBtn: { flex: 1, padding: '12px', background: '#0f3460', color: 'white', border: '2px solid transparent', borderRadius: '8px', cursor: 'pointer', textAlign: 'center', fontSize: '14px' },
  oddsBtnActive: { flex: 1, padding: '12px', background: '#0f3460', color: 'white', border: '2px solid #00b4d8', borderRadius: '8px', cursor: 'pointer', textAlign: 'center', fontSize: '14px' },
  stakeRow: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' },
  stakeInput: { flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #444', background: '#0f3460', color: 'white', fontSize: '14px' },
  potentialWin: { color: '#06d6a0', fontSize: '14px', whiteSpace: 'nowrap' },
  betBtn: { width: '100%', padding: '12px', background: '#00b4d8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' },
  message: { textAlign: 'center', marginTop: '8px', color: '#06d6a0' }
};