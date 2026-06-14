package com.league.controller;

import com.league.service.LeagueStateService;
import com.league.service.LiveSimulationService;
import com.league.service.SseService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
public class SseController {

    private final SseService sseService;
    private final LiveSimulationService liveSimulationService;
    private final LeagueStateService leagueStateService;

    public SseController(SseService sseService,
                         LiveSimulationService liveSimulationService,
                         LeagueStateService leagueStateService) {
        this.sseService = sseService;
        this.liveSimulationService = liveSimulationService;
        this.leagueStateService = leagueStateService;
    }

    // SSE endpoint — React connects here to receive live events
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return sseService.createEmitter();
    }

    // Start the current round
    @PostMapping("/start-round")
    public ResponseEntity<Map<String, Object>> startRound() {
        if (leagueStateService.isRoundInProgress()) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "A round is already in progress"
            ));
        }
        if (leagueStateService.getCurrentRound() > 9) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "League is finished!"
            ));
        }

        int round = leagueStateService.getCurrentRound();
        liveSimulationService.startRound(round);

        return ResponseEntity.ok(Map.of(
            "message", "Round " + round + " started",
            "round", round
        ));
    }

    // Get current simulation status
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        return ResponseEntity.ok(Map.of(
            "currentRound", leagueStateService.getCurrentRound(),
            "roundInProgress", leagueStateService.isRoundInProgress(),
            "leagueInitialized", leagueStateService.isLeagueInitialized()
        ));
    }
}