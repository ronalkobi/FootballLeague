package com.league.service;

import com.league.entity.Match;
import com.league.entity.Team;
import com.league.repository.MatchRepository;
import com.league.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

@Service
public class LeagueService {

    private final TeamRepository teamRepository;
    private final MatchRepository matchRepository;
    private final MatchResultGenerator resultGenerator;
    private final BettingService bettingService;



    // 10 unique team names
    private static final List<String> TEAM_NAMES = List.of(
        "FC Thunder", "Red Lions", "Blue Eagles",
        "Golden Stars", "Iron Wolves", "Storm United",
        "Royal Knights", "Silver Hawks", "Fire Dragons",
        "Ocean City FC"
    );

    public LeagueService(TeamRepository teamRepository,
                        MatchRepository matchRepository,
                        MatchResultGenerator resultGenerator,
                        BettingService bettingService) {
        this.teamRepository = teamRepository;
        this.matchRepository = matchRepository;
        this.resultGenerator = resultGenerator;
        this.bettingService = bettingService;
    }

    @Transactional
    public List<Team> initializeLeague() {
        // Must delete matches first because they have foreign keys to teams
        matchRepository.deleteAll();
        matchRepository.flush();
        teamRepository.deleteAll();
        teamRepository.flush();

        // Generate teams with random skill levels between 50-90
        List<Team> teams = generateTeams();
        teamRepository.saveAll(teams);
        teamRepository.flush();

        // Generate fixtures using round-robin (circle method)
        generateFixtures(teams);

        return teamRepository.findAll();
    }

    private List<Team> generateTeams() {
        Random random = new Random();
        List<Team> teams = new ArrayList<>();

        List<String> names = new ArrayList<>(TEAM_NAMES);
        Collections.shuffle(names);

        for (int i = 0; i < 10; i++) {
            Team team = new Team();
            team.setName(names.get(i));
            // Skill level between 50 and 90
            double skill = 50 + (random.nextDouble() * 40);
            team.setSkillLevel(Math.round(skill * 10.0) / 10.0);
            teams.add(team);
        }
        return teams;
    }

    @Transactional
    private void generateFixtures(List<Team> teams) {
        int n = teams.size(); // 10 teams
        int rounds = n - 1;  // 9 rounds
        int matchesPerRound = n / 2; // 5 matches per round

        // Circle method: fix first team, rotate the rest
        List<Team> rotation = new ArrayList<>(teams);
        List<Match> allMatches = new ArrayList<>();

        for (int round = 1; round <= rounds; round++) {
            for (int match = 0; match < matchesPerRound; match++) {
                Team home = rotation.get(match);
                Team away = rotation.get(n - 1 - match);

                Match m = new Match();
                m.setRound(round);
                m.setHomeTeam(home);
                m.setAwayTeam(away);
                m.setHomeScore(0);
                m.setAwayScore(0);
                m.setStatus(Match.Status.SCHEDULED);
                allMatches.add(m);
            }

            // Rotate all teams except the first one (circle method)
            Team last = rotation.remove(n - 1);
            rotation.add(1, last);
        }

        matchRepository.saveAll(allMatches);
    }

    public List<Team> getStandings() {
        return teamRepository.findAllOrderedByStandings();
    }

    public List<Match> getMatchesByRound(int round) {
        return matchRepository.findByRound(round);
    }

    public List<Match> getAllMatches() {
        return matchRepository.findAll();
    }

    public int getTotalRounds() {
        return 9; // 10 teams - 1
    }

        @Transactional
    public Match simulateMatch(Long matchId) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found"));

        if (match.getStatus() == Match.Status.FINISHED) {
            throw new RuntimeException("Match already finished");
        }

        Team home = match.getHomeTeam();
        Team away = match.getAwayTeam();

        // Generate result
        int[] result = resultGenerator.generateResult(home, away);
        int homeGoals = result[0];
        int awayGoals = result[1];

        // Update match
        match.setHomeScore(homeGoals);
        match.setAwayScore(awayGoals);
        match.setStatus(Match.Status.FINISHED);

        // Update team standings
        updateStandings(home, away, homeGoals, awayGoals);

        // Update skill levels dynamically
        resultGenerator.updateSkillLevels(home, away, homeGoals, awayGoals);

        teamRepository.save(home);
        teamRepository.save(away);
        matchRepository.save(match);

        // Settle all bets for this match
        bettingService.settleBets(match);

        return match;
    }

    private void updateStandings(Team home, Team away, int homeGoals, int awayGoals) {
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
    }

    public Match getMatch(Long matchId) {
        return matchRepository.findById(matchId)
                .orElseThrow(() -> new RuntimeException("Match not found"));
    }

    public List<Match> getLiveMatches() {
        return matchRepository.findByStatus(Match.Status.LIVE);
    }

    public List<Match> getFinishedMatches() {
        return matchRepository.findByStatus(Match.Status.FINISHED);
    }
}