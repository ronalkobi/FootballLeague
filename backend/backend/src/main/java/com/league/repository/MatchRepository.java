package com.league.repository;

import com.league.entity.Match;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MatchRepository extends JpaRepository<Match, Long> {
    List<Match> findByRound(Integer round);
    List<Match> findByStatus(Match.Status status);
    List<Match> findByRoundAndStatus(Integer round, Match.Status status);
    void flush();
}