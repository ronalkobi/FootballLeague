package com.league.dto;

import com.league.entity.Bet;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class PlaceBetRequest {

    @NotNull(message = "Match ID is required")
    private Long matchId;

    @NotNull(message = "Predicted outcome is required")
    private Bet.Outcome predictedOutcome;

    @NotNull(message = "Stake is required")
    @Min(value = 1, message = "Minimum stake is 1")
    private Double stake;

    public Long getMatchId() { return matchId; }
    public void setMatchId(Long matchId) { this.matchId = matchId; }
    public Bet.Outcome getPredictedOutcome() { return predictedOutcome; }
    public void setPredictedOutcome(Bet.Outcome predictedOutcome) { this.predictedOutcome = predictedOutcome; }
    public Double getStake() { return stake; }
    public void setStake(Double stake) { this.stake = stake; }
}