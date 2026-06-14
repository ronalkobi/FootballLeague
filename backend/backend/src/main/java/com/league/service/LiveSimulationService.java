package com.league.service;

import com.league.dto.GoalEvent;
import com.league.dto.RoundEvent;
import com.league.entity.Match;
import com.league.entity.Team;
import com.league.repository.MatchRepository;
import com.league.repository.TeamRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class LiveSimulationService {

    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final MatchResultGenerator resultGenerator;
    private final BettingService bettingService;
    private final SseService sseService;
    private final LeagueStateService leagueStateService;

    // Round duration in milliseconds (30 seconds)
    private static final long ROUND_DURATION_MS = 30_000;

    public LiveSimulationService(MatchRepository matchRepository,
                                  TeamRepository teamRepository,
                                  MatchResultGenerator resultGenerator,
                                  BettingService bettingService,
                                  SseService sseService,
                                  LeagueStateService leagueStateService) {
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.resultGenerator = resultGenerator;
        this.bettingService = bettingService;
        this.sseService = sseService;
        this.leagueStateService = leagueStateService;
    }

    /**
     * Start a round asynchronously.
     * Strategy 1: decide all final scores first, then emit goals at random times.
     */
    @Async
    public void startRound(int round) {
        if (leagueStateService.isRoundInProgress()) return;
        leagueStateService.setRoundInProgress(true);

        List<Match> matches = matchRepository.findByRound(round);
        if (matches.isEmpty()) {
            leagueStateService.setRoundInProgress(false);
            return;
        }

        // STEP 1: Decide all final scores upfront (Strategy 1)
        Map<Long, int[]> finalScores = new HashMap<>();
        for (Match match : matches) {
            int[] score = resultGenerator.generateResult(
                match.getHomeTeam(), match.getAwayTeam()
            );
            finalScores.put(match.getId(), score);
            // Set match to LIVE
            match.setStatus(Match.Status.LIVE);
            matchRepository.save(match);
        }

        // Notify frontend that round started
        sseService.sendEvent("ROUND_STARTED", new RoundEvent("ROUND_STARTED", round, null));

        // STEP 2: Schedule goal events across 30 seconds
        // Build a list of all goals with random timestamps
        List<GoalEvent[]> scheduledGoals = new ArrayList<>();
        Map<Long, int[]> currentScores = new HashMap<>();

        for (Match match : matches) {
            currentScores.put(match.getId(), new int[]{0, 0});
            int[] finalScore = finalScores.get(match.getId());
            int totalGoals = finalScore[0] + finalScore[1];

            // Assign random minute (1-90) to each goal
            List<Integer> minutes = new ArrayList<>();
            Random random = new Random();
            for (int i = 0; i < totalGoals; i++) {
                minutes.add(1 + random.nextInt(89));
            }
            Collections.sort(minutes);

            // Build goal events for this match
            int homeGoalsLeft = finalScore[0];
            int awayGoalsLeft = finalScore[1];
            int[] tempScore = {0, 0};

            for (int i = 0; i < totalGoals; i++) {
                String scoringTeam;
                // Distribute goals: home goals first then away (interleaved by minute)
                if (homeGoalsLeft > 0 && awayGoalsLeft > 0) {
                    scoringTeam = random.nextBoolean() ? "HOME" : "AWAY";
                } else if (homeGoalsLeft > 0) {
                    scoringTeam = "HOME";
                } else {
                    scoringTeam = "AWAY";
                }

                if (scoringTeam.equals("HOME")) {
                    tempScore[0]++;
                    homeGoalsLeft--;
                } else {
                    tempScore[1]++;
                    awayGoalsLeft--;
                }

                GoalEvent event = new GoalEvent(
                    match.getId(),
                    scoringTeam,
                    tempScore[0],
                    tempScore[1],
                    minutes.get(i),
                    match.getHomeTeam().getName(),
                    match.getAwayTeam().getName()
                );

                // Store as array: [goal event, timestamp in ms]
                long timestamp = (minutes.get(i) * ROUND_DURATION_MS) / 90;
                scheduledGoals.add(new GoalEvent[]{event});
                // Store timestamp alongside — use a wrapper
            }
        }

        // STEP 3: Emit goals at the right times during 30 seconds
        // Use a simpler approach: emit all goals at proportional intervals
        emitGoalsOverTime(matches, finalScores, round);
    }

    private void emitGoalsOverTime(List<Match> matches,
                                    Map<Long, int[]> finalScores,
                                    int round) {
        Random random = new Random();

        // Build timeline: list of {delayMs, GoalEvent}
        List<long[]> timeline = new ArrayList<>(); // [delayMs, matchIndex, isHome]
        List<GoalEvent> goalEvents = new ArrayList<>();

        for (Match match : matches) {
            int[] finalScore = finalScores.get(match.getId());
            int homeGoals = finalScore[0];
            int awayGoals = finalScore[1];
            int totalGoals = homeGoals + awayGoals;

            if (totalGoals == 0) continue;

            // Random delays for each goal within 30 seconds (keep last 2s for finish)
            List<Long> delays = new ArrayList<>();
            for (int i = 0; i < totalGoals; i++) {
                delays.add((long)(random.nextDouble() * 28_000));
            }
            Collections.sort(delays);

            // Build goal sequence
            int[] tempScore = {0, 0};
            int hLeft = homeGoals, aLeft = awayGoals;

            for (int i = 0; i < totalGoals; i++) {
                String scorer;
                if (hLeft > 0 && aLeft > 0) {
                    scorer = random.nextBoolean() ? "HOME" : "AWAY";
                } else if (hLeft > 0) {
                    scorer = "HOME";
                } else {
                    scorer = "AWAY";
                }

                if (scorer.equals("HOME")) { tempScore[0]++; hLeft--; }
                else { tempScore[1]++; aLeft--; }

                int minute = (int)((delays.get(i) / 28_000.0) * 90) + 1;

                GoalEvent ge = new GoalEvent(
                    match.getId(), scorer,
                    tempScore[0], tempScore[1],
                    minute,
                    match.getHomeTeam().getName(),
                    match.getAwayTeam().getName()
                );

                timeline.add(new long[]{delays.get(i), goalEvents.size()});
                goalEvents.add(ge);
            }
        }

        // Sort timeline by delay
        timeline.sort(Comparator.comparingLong(a -> a[0]));

        // Emit events with actual delays
        long startTime = System.currentTimeMillis();
        for (long[] entry : timeline) {
            long targetTime = startTime + entry[0];
            long now = System.currentTimeMillis();
            if (targetTime > now) {
                try {
                    Thread.sleep(targetTime - now);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    return;
                }
            }
            sseService.sendEvent("GOAL", goalEvents.get((int) entry[1]));
        }

        // Wait until 30 seconds total have elapsed
        long elapsed = System.currentTimeMillis() - startTime;
        if (elapsed < ROUND_DURATION_MS) {
            try {
                Thread.sleep(ROUND_DURATION_MS - elapsed);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            }
        }

        // STEP 4: Finalize all matches
        finalizeRound(matches, finalScores, round);
    }

    private void finalizeRound(List<Match> matches,
                                Map<Long, int[]> finalScores,
                                int round) {
        for (Match match : matches) {
            int[] score = finalScores.get(match.getId());

            // Reload fresh from DB
            Match freshMatch = matchRepository.findById(match.getId()).orElse(match);
            freshMatch.setHomeScore(score[0]);
            freshMatch.setAwayScore(score[1]);
            freshMatch.setStatus(Match.Status.FINISHED);
            matchRepository.save(freshMatch);

            // Update standings
            updateStandings(freshMatch.getHomeTeam(),
                           freshMatch.getAwayTeam(),
                           score[0], score[1]);

            // Update skill levels
            resultGenerator.updateSkillLevels(
                freshMatch.getHomeTeam(),
                freshMatch.getAwayTeam(),
                score[0], score[1]
            );

            // Settle bets
            bettingService.settleBets(freshMatch);

            // Notify frontend match finished
            sseService.sendEvent("MATCH_FINISHED",
                new RoundEvent("MATCH_FINISHED", round, freshMatch));
        }

        // Update league state
        leagueStateService.setRoundInProgress(false);
        leagueStateService.advanceRound();

        // Notify frontend round finished
        sseService.sendEvent("ROUND_FINISHED",
            new RoundEvent("ROUND_FINISHED", round, null));
    }

    private void updateStandings(Team home, Team away,
                                  int homeGoals, int awayGoals) {
        home.setMatchesPlayed(home.getMatchesPlayed() + 1);
        away.setMatchesPlayed(away.getMatchesPlayed() + 1);
        home.setGoalsScored(home.getGoalsScored() + homeGoals);
        home.setGoalsConceded(home.getGoalsConceded() + awayGoals);
        away.setGoalsScored(away.getGoalsScored() + awayGoals);
        away.setGoalsConceded(away.getGoalsConceded() + homeGoals);

        if (homeGoals > awayGoals) {
            home.setWins(home.getWins() + 1);
            home.setPoints(home.getPoints() + 3);
            away.setLosses(away.getLosses() + 1);
        } else if (awayGoals > homeGoals) {
            away.setWins(away.getWins() + 1);
            away.setPoints(away.getPoints() + 3);
            home.setLosses(home.getLosses() + 1);
        } else {
            home.setDraws(home.getDraws() + 1);
            away.setDraws(away.getDraws() + 1);
            home.setPoints(home.getPoints() + 1);
            away.setPoints(away.getPoints() + 1);
        }

        teamRepository.save(home);
        teamRepository.save(away);
    }
}