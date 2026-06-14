package com.league.controller;

import com.league.entity.Match;
import com.league.entity.Team;
import com.league.service.LeagueService;
import com.league.service.LeagueStateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/league")
public class LeagueController {

    private final LeagueService leagueService;
    private final LeagueStateService leagueStateService;

    public LeagueController(LeagueService leagueService, LeagueStateService leagueStateService) {
        this.leagueService = leagueService;
        this.leagueStateService = leagueStateService;
    }

    @PostMapping("/init")
    public ResponseEntity<Map<String, Object>> initLeague() {
        List<Team> teams = leagueService.initializeLeague();
        leagueStateService.reset();
        leagueStateService.setLeagueInitialized(true);
        return ResponseEntity.ok(Map.of(
            "message", "League initialized successfully",
            "teams", teams,
            "totalRounds", leagueService.getTotalRounds()
        ));
    }

    @GetMapping("/standings")
    public ResponseEntity<List<Team>> getStandings() {
        return ResponseEntity.ok(leagueService.getStandings());
    }

    @GetMapping("/matches")
    public ResponseEntity<List<Match>> getAllMatches() {
        return ResponseEntity.ok(leagueService.getAllMatches());
    }

    @GetMapping("/matches/round/{round}")
    public ResponseEntity<List<Match>> getMatchesByRound(@PathVariable int round) {
        return ResponseEntity.ok(leagueService.getMatchesByRound(round));
    }

    @PostMapping("/matches/{matchId}/simulate")
    public ResponseEntity<Match> simulateMatch(@PathVariable Long matchId) {
        return ResponseEntity.ok(leagueService.simulateMatch(matchId));
    }

    @GetMapping("/matches/finished")
    public ResponseEntity<List<Match>> getFinishedMatches() {
        return ResponseEntity.ok(leagueService.getFinishedMatches());
    }

    @GetMapping("/matches/{matchId}")
    public ResponseEntity<Match> getMatch(@PathVariable Long matchId) {
        return ResponseEntity.ok(leagueService.getMatch(matchId));
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(Map.of(
            "currentRound", leagueStateService.getCurrentRound(),
            "roundInProgress", leagueStateService.isRoundInProgress(),
            "leagueInitialized", leagueStateService.isLeagueInitialized(),
            "totalRounds", leagueService.getTotalRounds()
        ));
    }
}