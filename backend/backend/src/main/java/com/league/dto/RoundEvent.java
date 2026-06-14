package com.league.dto;

public class RoundEvent {
    private String type; // "ROUND_STARTED", "ROUND_FINISHED", "MATCH_FINISHED"
    private int round;
    private Object data;

    public RoundEvent(String type, int round, Object data) {
        this.type = type;
        this.round = round;
        this.data = data;
    }

    public String getType() { return type; }
    public int getRound() { return round; }
    public Object getData() { return data; }
}