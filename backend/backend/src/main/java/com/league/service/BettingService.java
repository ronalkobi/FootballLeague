package com.league.service;

import com.league.entity.Bet;
import com.league.entity.Match;
import com.league.entity.User;
import com.league.repository.BetRepository;
import com.league.repository.MatchRepository;
import com.league.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class BettingService {

    private final BetRepository betRepository;
    private final MatchRepository matchRepository;
    private final UserRepository userRepository;

    public BettingService(BetRepository betRepository,
                          MatchRepository matchRepository,
                          UserRepository userRepository) {
        this.betRepository = betRepository;
        this.matchRepository = matchRepository;
        this.userRepository = userRepository;
    }

    /**
     * Calculate odds for a match based on team skill levels.
     * Uses the same logistic function as the result generator.
     * Odds = (1 / probability) * margin
     * House margin = 1.05 (5% — keeps betting strategic but fair)
     */
    public Map<String, Double> calculateOdds(Match match) {
        double skillHome = match.getHomeTeam().getSkillLevel();
        double skillAway = match.getAwayTeam().getSkillLevel();

        double k = 0.075;
        double homeWinProb = 1.0 / (1.0 + Math.exp(-k * (skillHome - skillAway + 3)));
        double balance = 1.0 - Math.abs(homeWinProb - 0.5) * 2;
        double drawProb = 0.30 * balance;
        double awayWinProb = 1.0 - homeWinProb - drawProb;

        // Convert probabilities to odds with 5% house margin
        double margin = 1.05;
        double homeOdds = Math.round((margin / homeWinProb) * 100.0) / 100.0;
        double drawOdds = Math.round((margin / drawProb) * 100.0) / 100.0;
        double awayOdds = Math.round((margin / awayWinProb) * 100.0) / 100.0;

        return Map.of(
            "homeOdds", homeOdds,
            "drawOdds", drawOdds,
            "awayOdds", awayOdds,
            "homeWinProb", Math.round(homeWinProb * 1000.0) / 1000.0,
            "drawProb", Math.round(drawProb * 1000.0) / 1000.0,
            "awayWinProb", Math.round(awayWinProb * 1000.0) / 1000.0
        );
    }

    /**
     * Place a bet on a match.
     * Rules:
     * - Match must be SCHEDULED (not LIVE or FINISHED)
     * - User must have enough balance
     * - Odds are locked in at time of bet
     */
    @Transactional
    public Bet placeBet(User user, Long matchId,
                        Bet.Outcome predictedOutcome, Double stake) {

        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found"));

        // Betting window check
        if (match.getStatus() != Match.Status.SCHEDULED) {
            throw new RuntimeException("Betting is closed — match is " + match.getStatus());
        }

        // Balance check
        if (user.getBalance() < stake) {
            throw new RuntimeException("Insufficient balance. You have: " + user.getBalance());
        }

        if (stake <= 0) {
            throw new RuntimeException("Stake must be greater than 0");
        }

        // Get current odds and lock them in
        Map<String, Double> odds = calculateOdds(match);
        double lockedOdds = switch (predictedOutcome) {
            case HOME_WIN -> odds.get("homeOdds");
            case DRAW -> odds.get("drawOdds");
            case AWAY_WIN -> odds.get("awayOdds");
        };

        // Deduct stake from balance immediately
        user.setBalance(Math.round((user.getBalance() - stake) * 100.0) / 100.0);
        userRepository.save(user);

        // Create bet
        Bet bet = new Bet();
        bet.setUser(user);
        bet.setMatch(match);
        bet.setPredictedOutcome(predictedOutcome);
        bet.setStake(stake);
        bet.setOdds(lockedOdds);
        bet.setStatus(Bet.Status.PENDING);
        bet.setPayout(0.0);

        return betRepository.save(bet);
    }

    /**
     * Settle all bets for a finished match.
     * Called automatically after match simulation.
     */
    @Transactional
    public void settleBets(Match match) {
        if (match.getStatus() != Match.Status.FINISHED) return;

        // Determine actual outcome
        Bet.Outcome actualOutcome;
        if (match.getHomeScore() > match.getAwayScore()) {
            actualOutcome = Bet.Outcome.HOME_WIN;
        } else if (match.getAwayScore() > match.getHomeScore()) {
            actualOutcome = Bet.Outcome.AWAY_WIN;
        } else {
            actualOutcome = Bet.Outcome.DRAW;
        }

        List<Bet> bets = betRepository.findByMatchId(match.getId());
        for (Bet bet : bets) {
            if (bet.getStatus() == Bet.Status.PENDING) {
                if (bet.getPredictedOutcome() == actualOutcome) {
                    // Won — calculate payout
                    double payout = Math.round(bet.getStake() * bet.getOdds() * 100.0) / 100.0;
                    bet.setPayout(payout);
                    bet.setStatus(Bet.Status.WON);

                    // Credit winnings to user
                    User betUser = bet.getUser();
                    betUser.setBalance(
                        Math.round((betUser.getBalance() + payout) * 100.0) / 100.0
                    );
                    userRepository.save(betUser);
                } else {
                    // Lost
                    bet.setPayout(0.0);
                    bet.setStatus(Bet.Status.LOST);
                }
                betRepository.save(bet);
            }
        }
    }

    public List<Bet> getUserBets(Long userId) {
        return betRepository.findByUserId(userId);
    }

    public Map<String, Double> getMatchOdds(Long matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found"));
        return calculateOdds(match);
    }
}