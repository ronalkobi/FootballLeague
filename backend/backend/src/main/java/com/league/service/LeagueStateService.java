package com.league.service;

import org.springframework.stereotype.Service;

@Service
public class LeagueStateService {

    private int currentRound = 1;
    private boolean roundInProgress = false;
    private boolean leagueInitialized = false;

    public int getCurrentRound() { return currentRound; }
    public void setCurrentRound(int round) { this.currentRound = round; }

    public boolean isRoundInProgress() { return roundInProgress; }
    public void setRoundInProgress(boolean inProgress) { this.roundInProgress = inProgress; }

    public boolean isLeagueInitialized() { return leagueInitialized; }
    public void setLeagueInitialized(boolean initialized) { this.leagueInitialized = initialized; }

    public void advanceRound() { this.currentRound++; }

    public void reset() {
        this.currentRound = 1;
        this.roundInProgress = false;
        this.leagueInitialized = false;
    }
}