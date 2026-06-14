package com.league.repository;

import com.league.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {
    @Query("SELECT t FROM Team t ORDER BY t.points DESC, (t.goalsScored - t.goalsConceded) DESC, t.name ASC")
    List<Team> findAllOrderedByStandings();
    void flush();
}