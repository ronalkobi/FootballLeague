import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function LiveDashboard() {
  const { user, refreshUser } = useAuth();
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [liveScores, setLiveScores] = useState({});
  const [goalLog, setGoalLog] = useState([]);
  const [status, setStatus] = useState({});
  const [myBets, setMyBets] = useState([]);
  const [roundInProgress, setRoundInProgress] = useState(false);
  const [currentRound, setCurrentRound] = useState(1);
  const eventSourceRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
    connectSSE();
    return () => {
      if (eventSourceRef.current) eventSourceRef.current.close();
    };
  }, []);

  const fetchInitialData = async () => {
    try {
      const [statusRes, standingsRes, betsRes] = await Promise.all([
        api.get('/simulation/status'),
        api.get('/league/standings'),
        api.get('/bets/my')
      ]);
      setStatus(statusRes.data);
      setStandings(standingsRes.data);
      setMyBets(betsRes.data);
      setRoundInProgress(statusRes.data.roundInProgress);
      setCurrentRound(statusRes.data.currentRound);

      // Load current round matches
      const matchRes = await api.get(`/league/matches/round/${statusRes.data.currentRound}`);
      setMatches(matchRes.data);

      // Init live scores from current match data
      const scores = {};
      matchRes.data.forEach(m => {
        scores[m.id] = {
          home: m.homeScore,
          away: m.awayScore,
          status: m.status,
          homeTeam: m.homeTeam?.name,
          awayTeam: m.awayTeam?.name
        };
      });
      setLiveScores(scores);
    } catch (err) {
      console.error(err);
    }
  };

  const connectSSE = () => {
    const token = localStorage.getItem('token');
    const es = new EventSource(
      `http://localhost:8989/api/simulation/stream`
    );
    eventSourceRef.current = es;

    // Goal scored
    es.addEventListener('GOAL', (e) => {
      const goal = JSON.parse(e.data);
      setLiveScores(prev => ({
        ...prev,
        [goal.matchId]: {
          ...prev[goal.matchId],
          home: goal.homeScore,
          away: goal.awayScore,
          status: 'LIVE'
        }
      }));
      setGoalLog(prev => [{
        id: Date.now(),
        text: `⚽ GOAL! ${goal.scoringTeam === 'HOME' ? goal.homeTeamName : goal.awayTeamName} scores! (${goal.homeTeamName} ${goal.homeScore} - ${goal.awayScore} ${goal.awayTeamName}) — ${goal.minute}'`,
        matchId: goal.matchId
      }, ...prev].slice(0, 50));
    });

    // Round started
    es.addEventListener('ROUND_STARTED', (e) => {
      const event = JSON.parse(e.data);
      setRoundInProgress(true);
      setGoalLog(prev => [{
        id: Date.now(),
        text: `🚀 Round ${event.round} has started! Let's go!`,
        type: 'system'
      }, ...prev]);
      // Refresh matches
      api.get(`/league/matches/round/${event.round}`).then(res => {
        setMatches(res.data);
        const scores = {};
        res.data.forEach(m => {
          scores[m.id] = {
            home: 0, away: 0,
            status: 'LIVE',
            homeTeam: m.homeTeam?.name,
            awayTeam: m.awayTeam?.name
          };
        });
        setLiveScores(scores);
      });
    });

    // Match finished
    es.addEventListener('MATCH_FINISHED', (e) => {
      const event = JSON.parse(e.data);
      const match = event.data;
      if (match) {
        setLiveScores(prev => ({
          ...prev,
          [match.id]: {
            ...prev[match.id],
            home: match.homeScore,
            away: match.awayScore,
            status: 'FINISHED'
          }
        }));
      }
    });

    // Round finished
    es.addEventListener('ROUND_FINISHED', (e) => {
      const event = JSON.parse(e.data);
      setRoundInProgress(false);
      setCurrentRound(prev => prev + 1);
      setGoalLog(prev => [{
        id: Date.now(),
        text: `🏁 Round ${event.round} finished! Standings updated.`,
        type: 'system'
      }, ...prev]);
      // Refresh standings and bets
      api.get('/league/standings').then(res => setStandings(res.data));
      api.get('/bets/my').then(res => setMyBets(res.data));
      refreshUser();
    });

    es.onerror = () => {
      setTimeout(connectSSE, 3000); // reconnect after 3s
    };
  };

  const startRound = async () => {
    try {
      await api.post('/simulation/start-round');
    } catch (err) {
      console.error(err.response?.data?.message);
    }
  };

  const getScoreColor = (matchId) => {
    const s = liveScores[matchId];
    if (!s) return 'white';
    if (s.status === 'LIVE') return '#ffd166';
    if (s.status === 'FINISHED') return '#06d6a0';
    return 'white';
  };

  // Find user's bets that are in current matches
  const myLiveBets = myBets.filter(bet =>
    matches.some(m => m.id === bet.match?.id)
  );

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>📺 Live Dashboard — Round {currentRound}</h1>

      {/* Start Round Button */}
      {!roundInProgress && currentRound <= 9 && (
        <div style={styles.startContainer}>
          <button style={styles.startBtn} onClick={startRound}>
            ▶️ Start Round {currentRound}
          </button>
        </div>
      )}

      {roundInProgress && (
        <div style={styles.liveIndicator}>
          🔴 LIVE — Round {currentRound} in progress
        </div>
      )}

      {currentRound > 9 && (
        <div style={styles.leagueFinished}>
          🏆 League Finished! Check the final standings.
        </div>
      )}

      <div style={styles.grid}>

        {/* LEFT: Live Match Scores */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>⚽ Live Scores</h2>
          {matches.map(match => {
            const score = liveScores[match.id];
            return (
              <div key={match.id} style={styles.matchCard}>
                <div style={styles.matchRow}>
                  <span style={styles.teamName}>{match.homeTeam?.name}</span>
                  <span style={{ ...styles.score, color: getScoreColor(match.id) }}>
                    {score ? `${score.home} - ${score.away}` : '0 - 0'}
                  </span>
                  <span style={styles.teamName}>{match.awayTeam?.name}</span>
                </div>
                <div style={styles.matchStatus}>
                  {score?.status === 'LIVE' && <span style={styles.liveBadge}>🔴 LIVE</span>}
                  {score?.status === 'FINISHED' && <span style={styles.finishedBadge}>✅ FINISHED</span>}
                  {score?.status === 'SCHEDULED' && <span style={styles.scheduledBadge}>📅 SCHEDULED</span>}
                </div>
              </div>
            );
          })}

          {/* Goal Feed */}
          <h3 style={styles.feedTitle}>📢 Goal Feed</h3>
          <div style={styles.goalFeed}>
            {goalLog.length === 0 && (
              <p style={styles.noGoals}>Waiting for goals...</p>
            )}
            {goalLog.map(log => (
              <div key={log.id} style={log.type === 'system' ? styles.systemLog : styles.goalLog}>
                {log.text}
              </div>
            ))}
          </div>
        </div>

        {/* MIDDLE: Standings */}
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
                  <td style={{ ...styles.td, textAlign: 'left' }}>{team.name}</td>
                  <td style={styles.td}>{team.matchesPlayed}</td>
                  <td style={styles.td}>{team.wins}</td>
                  <td style={styles.td}>{team.draws}</td>
                  <td style={styles.td}>{team.losses}</td>
                  <td style={styles.td}>{team.goalDifference}</td>
                  <td style={{ ...styles.td, color: '#00b4d8', fontWeight: 'bold' }}>{team.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* RIGHT: My Live Bets */}
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>🎲 My Bets This Round</h2>
          {myLiveBets.length === 0 && (
            <p style={styles.noBets}>No bets placed for this round.</p>
          )}
          {myLiveBets.map(bet => {
            const score = liveScores[bet.match?.id];
            return (
              <div key={bet.id} style={styles.betCard}>
                <div style={styles.betTeams}>
                  {bet.match?.homeTeam?.name || `Match #${bet.match?.id}`}
                </div>
                <div style={styles.betInfo}>
                  <span>Pick: <strong>
                    {bet.predictedOutcome === 'HOME_WIN' ? '🏠 Home' :
                     bet.predictedOutcome === 'DRAW' ? '🤝 Draw' : '✈️ Away'}
                  </strong></span>
                  <span>Odds: <strong>{bet.odds}x</strong></span>
                  <span>Stake: <strong>💰{bet.stake}</strong></span>
                </div>
                <div style={styles.liveScore}>
                  Current: {score ? `${score.home} - ${score.away}` : '0 - 0'}
                </div>
                <div style={{
                  ...styles.betStatus,
                  color: bet.status === 'WON' ? '#06d6a0' :
                         bet.status === 'LOST' ? '#ef476f' : '#ffd166'
                }}>
                  {bet.status === 'WON' ? `✅ WON 💰${bet.payout}` :
                   bet.status === 'LOST' ? '❌ LOST' :
                   `⏳ Potential: 💰${(bet.stake * bet.odds).toFixed(2)}`}
                </div>
              </div>
            );
          })}

          {/* Balance */}
          <div style={styles.balanceCard}>
            <p style={styles.balanceLabel}>Your Balance</p>
            <p style={styles.balanceValue}>💰 {user?.balance}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#1a1a2e', padding: '24px', color: 'white' },
  title: { textAlign: 'center', color: '#00b4d8', marginBottom: '16px' },
  startContainer: { textAlign: 'center', marginBottom: '16px' },
  startBtn: { padding: '14px 40px', background: '#06d6a0', color: '#1a1a2e', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '18px' },
  liveIndicator: { textAlign: 'center', color: '#ffd166', fontWeight: 'bold', fontSize: '18px', marginBottom: '16px', animation: 'pulse 1s infinite' },
  leagueFinished: { textAlign: 'center', color: '#06d6a0', fontWeight: 'bold', fontSize: '20px', marginBottom: '16px' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', maxWidth: '1400px', margin: '0 auto' },
  panel: { background: '#16213e', borderRadius: '12px', padding: '16px' },
  panelTitle: { color: '#00b4d8', marginBottom: '12px', fontSize: '16px' },
  matchCard: { background: '#0f3460', borderRadius: '8px', padding: '12px', marginBottom: '8px' },
  matchRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' },
  teamName: { flex: 1, fontSize: '12px', textAlign: 'center' },
  score: { padding: '4px 12px', background: '#1a1a2e', borderRadius: '4px', fontWeight: 'bold', fontSize: '16px', minWidth: '60px', textAlign: 'center' },
  matchStatus: { textAlign: 'center' },
  liveBadge: { fontSize: '11px', color: '#ffd166' },
  finishedBadge: { fontSize: '11px', color: '#06d6a0' },
  scheduledBadge: { fontSize: '11px', color: '#aaa' },
  feedTitle: { color: '#00b4d8', marginTop: '16px', marginBottom: '8px', fontSize: '14px' },
  goalFeed: { height: '200px', overflowY: 'auto', background: '#0f3460', borderRadius: '8px', padding: '8px' },
  noGoals: { color: '#aaa', textAlign: 'center', fontSize: '13px' },
  goalLog: { padding: '6px', borderBottom: '1px solid #1a1a2e', fontSize: '12px', color: '#ffd166' },
  systemLog: { padding: '6px', borderBottom: '1px solid #1a1a2e', fontSize: '12px', color: '#06d6a0' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '12px' },
  th: { padding: '8px 4px', textAlign: 'center', borderBottom: '2px solid #0f3460', color: '#aaa', fontSize: '11px' },
  td: { padding: '8px 4px', textAlign: 'center' },
  rowEven: { background: '#0f3460' },
  rowOdd: { background: '#16213e' },
  betCard: { background: '#0f3460', borderRadius: '8px', padding: '12px', marginBottom: '8px' },
  betTeams: { fontSize: '12px', color: '#aaa', marginBottom: '6px' },
  betInfo: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' },
  liveScore: { textAlign: 'center', fontSize: '14px', fontWeight: 'bold', color: '#ffd166', marginBottom: '6px' },
  betStatus: { textAlign: 'center', fontWeight: 'bold', fontSize: '13px' },
  noBets: { color: '#aaa', textAlign: 'center', fontSize: '13px' },
  balanceCard: { marginTop: '16px', background: '#0f3460', borderRadius: '8px', padding: '16px', textAlign: 'center' },
  balanceLabel: { color: '#aaa', fontSize: '13px', marginBottom: '4px' },
  balanceValue: { fontSize: '24px', fontWeight: 'bold', color: '#06d6a0' }
};