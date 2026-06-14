package com.league.repository;

import com.league.entity.Bet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BetRepository extends JpaRepository<Bet, Long> {
    List<Bet> findByUserId(Long userId);
    List<Bet> findByMatchId(Long matchId);
    List<Bet> findByUserIdAndMatchId(Long userId, Long matchId);
}