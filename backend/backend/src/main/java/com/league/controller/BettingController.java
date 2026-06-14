package com.league.controller;

import com.league.dto.PlaceBetRequest;
import com.league.entity.Bet;
import com.league.entity.User;
import com.league.service.BettingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bets")
public class BettingController {

    private final BettingService bettingService;

    public BettingController(BettingService bettingService) {
        this.bettingService = bettingService;
    }

    // Get odds for a match
    @GetMapping("/odds/{matchId}")
    public ResponseEntity<Map<String, Double>> getOdds(@PathVariable Long matchId) {
        return ResponseEntity.ok(bettingService.getMatchOdds(matchId));
    }

    // Place a bet
    @PostMapping("/place")
    public ResponseEntity<Bet> placeBet(@AuthenticationPrincipal User user,
                                         @Valid @RequestBody PlaceBetRequest request) {
        Bet bet = bettingService.placeBet(
            user,
            request.getMatchId(),
            request.getPredictedOutcome(),
            request.getStake()
        );
        return ResponseEntity.ok(bet);
    }

    // Get all bets for logged in user
    @GetMapping("/my")
    public ResponseEntity<List<Bet>> getMyBets(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(bettingService.getUserBets(user.getId()));
    }
}