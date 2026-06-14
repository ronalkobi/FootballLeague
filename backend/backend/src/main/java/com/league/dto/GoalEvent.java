package com.league.dto;

public class GoalEvent {
    private Long matchId;
    private String scoringTeam; // "HOME" or "AWAY"
    private int homeScore;
    private int awayScore;
    private int minute;
    private String homeTeamName;
    private String awayTeamName;

    public GoalEvent(Long matchId, String scoringTeam, int homeScore,
                     int awayScore, int minute,
                     String homeTeamName, String awayTeamName) {
        this.matchId = matchId;
        this.scoringTeam = scoringTeam;
        this.homeScore = homeScore;
        this.awayScore = awayScore;
        this.minute = minute;
        this.homeTeamName = homeTeamName;
        this.awayTeamName = awayTeamName;
    }

    public Long getMatchId() { return matchId; }
    public String getScoringTeam() { return scoringTeam; }
    public int getHomeScore() { return homeScore; }
    public int getAwayScore() { return awayScore; }
    public int getMinute() { return minute; }
    public String getHomeTeamName() { return homeTeamName; }
    public String getAwayTeamName() { return awayTeamName; }
}