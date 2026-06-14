package com.league.dto;

public class AuthResponse {
    private String token;
    private String username;
    private String email;
    private Double balance;

    public AuthResponse(String token, String username, String email, Double balance) {
        this.token = token;
        this.username = username;
        this.email = email;
        this.balance = balance;
    }

    public String getToken() { return token; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public Double getBalance() { return balance; }
}