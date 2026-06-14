package com.league.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "bets")
public class Bet {

    public enum Outcome { HOME_WIN, DRAW, AWAY_WIN }
    public enum Status { PENDING, WON, LOST }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne
    @JoinColumn(name = "match_id", nullable = false)
    private Match match;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Outcome predictedOutcome;

    @Column(nullable = false)
    private Double stake;

    @Column(nullable = false)
    private Double odds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    @Column
    private Double payout = 0.0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Match getMatch() { return match; }
    public void setMatch(Match match) { this.match = match; }
    public Outcome getPredictedOutcome() { return predictedOutcome; }
    public void setPredictedOutcome(Outcome predictedOutcome) { this.predictedOutcome = predictedOutcome; }
    public Double getStake() { return stake; }
    public void setStake(Double stake) { this.stake = stake; }
    public Double getOdds() { return odds; }
    public void setOdds(Double odds) { this.odds = odds; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Double getPayout() { return payout; }
    public void setPayout(Double payout) { this.payout = payout; }
}