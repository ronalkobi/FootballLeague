package com.league.service;

import com.league.entity.Match;
import com.league.entity.Team;
import org.springframework.stereotype.Component;

import java.util.Random;

/**
 * ============================================================
 * MATCH RESULT GENERATOR — DOCUMENTATION
 * ============================================================
 *
 * OVERVIEW:
 * The result generator uses a combination of skill-based probability,
 * random environmental factors, and Poisson-distributed goal generation
 * to simulate realistic football match results.
 *
 * ============================================================
 * STEP 1 — RANDOM FACTORS (Environmental Modifiers)
 * ============================================================
 * Before computing probabilities, we apply random modifiers to each
 * team's effective skill level. These simulate real-world factors:
 *
 *   - WEATHER:   range [-3, +3]  — bad weather hurts both teams equally
 *   - INJURY:    range [-4, 0]   — may reduce a team's strength
 *   - MORALE:    range [-2, +2]  — recent form effect
 *   - HOME ADVANTAGE: +3 fixed   — home team always gets a small boost
 *
 * effectiveSkillHome = skillHome + homeAdvantage + weather + injury + morale
 * effectiveSkillAway = skillAway + weather + injury + morale
 *
 * All modifiers are bounded so randomness flavors but doesn't dominate.
 * The total possible swing is ±9 points on a 50–90 scale (~10% max impact).
 *
 * ============================================================
 * STEP 2 — WIN PROBABILITY (Logistic Function)
 * ============================================================
 * We convert the skill difference into a win probability using
 * the logistic (sigmoid) function:
 *
 *   P(home win) = 1 / (1 + exp(-k * (effectiveHome - effectiveAway)))
 *
 * where k = 0.075 (tuning parameter).
 *
 * Why k = 0.075?
 *   - If skill difference = 0:  P(home win) = 0.50 (fair coin flip)
 *   - If skill difference = 10: P(home win) = 0.68 (clear favorite)
 *   - If skill difference = 20: P(home win) = 0.83 (strong favorite)
 *   - If skill difference = 40: P(home win) = 0.95 (near certainty)
 * This keeps upsets possible even for large skill gaps.
 *
 * Draw probability is modeled separately:
 *   P(draw) = 0.30 * (1 - |P(home) - 0.5| * 2)
 * Draws are most likely when teams are evenly matched,
 * and less likely when there is a large skill gap.
 *
 * ============================================================
 * STEP 3 — SCORELINE (Poisson Distribution)
 * ============================================================
 * Football goals follow a Poisson distribution. We compute the
 * expected goals (lambda) for each team based on effective skill:
 *
 *   lambdaHome = BASE_GOALS * (effectiveHome / AVG_SKILL)
 *   lambdaAway = BASE_GOALS * (effectiveAway / AVG_SKILL) * AWAY_PENALTY
 *
 * where:
 *   BASE_GOALS  = 1.5  (average goals per team per match in football)
 *   AVG_SKILL   = 70.0 (midpoint of our 50–90 range)
 *   AWAY_PENALTY = 0.85 (away teams score ~15% fewer goals historically)
 *
 * We then sample from the Poisson distribution to get actual goals.
 * This naturally produces all scorelines including draws.
 *
 * ============================================================
 * STEP 4 — OUTCOME ALIGNMENT
 * ============================================================
 * After sampling goals, we check if the outcome (home win / draw /
 * away win) matches our probability model. If not, we nudge the
 * score by ±1 goal to align with the expected winner.
 * This prevents the random sampling from producing too many upsets.
 *
 * ============================================================
 * STEP 5 — DYNAMIC SKILL ADJUSTMENT
 * ============================================================
 * After each match, skill levels are updated:
 *   WIN:  skill += 1.5 (clamped to max 90)
 *   DRAW: skill += 0.5 for both teams
 *   LOSS: skill -= 1.0 (clamped to min 50)
 *
 * This creates a dynamic league where form matters over a season.
 * ============================================================
 */
@Component
public class MatchResultGenerator {

    private static final double K = 0.075;          // logistic steepness
    private static final double BASE_GOALS = 1.5;   // avg goals per team
    private static final double AVG_SKILL = 70.0;   // midpoint of skill range
    private static final double AWAY_PENALTY = 0.85;// away scoring reduction
    private static final double HOME_ADVANTAGE = 3.0;// home skill boost
    private static final double SKILL_MIN = 50.0;
    private static final double SKILL_MAX = 90.0;

    // Skill adjustments after match
    private static final double WIN_BOOST = 1.5;
    private static final double DRAW_BOOST = 0.5;
    private static final double LOSS_PENALTY = 1.0;

    private final Random random = new Random();

    /**
     * Main entry point — simulates a full match result.
     * Returns int[]{homeGoals, awayGoals}
     */
    public int[] generateResult(Team homeTeam, Team awayTeam) {

        // STEP 1: Apply random environmental factors
        double effectiveHome = applyRandomFactors(homeTeam.getSkillLevel(), true);
        double effectiveAway = applyRandomFactors(awayTeam.getSkillLevel(), false);

        // STEP 2: Compute win probabilities
        double homeWinProb = logistic(effectiveHome - effectiveAway);
        double drawProb = computeDrawProbability(homeWinProb);
        double awayWinProb = 1.0 - homeWinProb - drawProb;

        // Determine expected outcome by rolling a random number
        String expectedOutcome = rollOutcome(homeWinProb, drawProb, awayWinProb);

        // STEP 3: Generate goals using Poisson distribution
        int homeGoals = poissonSample(BASE_GOALS * (effectiveHome / AVG_SKILL));
        int awayGoals = poissonSample(BASE_GOALS * (effectiveAway / AVG_SKILL) * AWAY_PENALTY);

        // STEP 4: Align score with expected outcome
        int[] score = alignScore(homeGoals, awayGoals, expectedOutcome);

        return score;
    }

    /**
     * Apply random environmental modifiers to a team's base skill.
     */
    private double applyRandomFactors(double baseSkill, boolean isHome) {
        // Weather: affects both teams — range [-3, +3]
        double weather = (random.nextDouble() * 6) - 3;

        // Injury: only negative — range [-4, 0]
        double injury = -(random.nextDouble() * 4);

        // Morale: range [-2, +2]
        double morale = (random.nextDouble() * 4) - 2;

        // Home advantage: fixed +3 for home team only
        double homeBoost = isHome ? HOME_ADVANTAGE : 0;

        double effective = baseSkill + homeBoost + weather + injury + morale;

        // Clamp to valid range
        return Math.max(SKILL_MIN, Math.min(SKILL_MAX, effective));
    }

    /**
     * Logistic function — converts skill difference to probability.
     * P = 1 / (1 + e^(-k * delta))
     */
    private double logistic(double delta) {
        return 1.0 / (1.0 + Math.exp(-K * delta));
    }

    /**
     * Draw probability — highest when teams are equal.
     * P(draw) = 0.30 * (1 - |P(home) - 0.5| * 2)
     */
    private double computeDrawProbability(double homeWinProb) {
        double balance = 1.0 - Math.abs(homeWinProb - 0.5) * 2;
        return 0.30 * balance;
    }

    /**
     * Roll a random outcome based on probabilities.
     */
    private String rollOutcome(double homeProb, double drawProb, double awayProb) {
        double roll = random.nextDouble();
        if (roll < homeProb) return "HOME";
        if (roll < homeProb + drawProb) return "DRAW";
        return "AWAY";
    }

    /**
     * Sample from Poisson distribution with given lambda.
     * Uses Knuth algorithm.
     */
    private int poissonSample(double lambda) {
        double L = Math.exp(-lambda);
        int k = 0;
        double p = 1.0;
        do {
            k++;
            p *= random.nextDouble();
        } while (p > L);
        return k - 1;
    }

    /**
     * Nudge score to match expected outcome if misaligned.
     */
    private int[] alignScore(int homeGoals, int awayGoals, String expectedOutcome) {
        switch (expectedOutcome) {
            case "HOME":
                if (homeGoals <= awayGoals) homeGoals = awayGoals + 1;
                break;
            case "AWAY":
                if (awayGoals <= homeGoals) awayGoals = homeGoals + 1;
                break;
            case "DRAW":
                // Make scores equal — use the lower of the two
                int drawScore = Math.min(homeGoals, awayGoals);
                homeGoals = drawScore;
                awayGoals = drawScore;
                break;
        }
        return new int[]{homeGoals, awayGoals};
    }

    /**
     * Update skill levels after match result.
     */
    public void updateSkillLevels(Team homeTeam, Team awayTeam, int homeGoals, int awayGoals) {
        if (homeGoals > awayGoals) {
            // Home win
            homeTeam.setSkillLevel(clamp(homeTeam.getSkillLevel() + WIN_BOOST));
            awayTeam.setSkillLevel(clamp(awayTeam.getSkillLevel() - LOSS_PENALTY));
        } else if (awayGoals > homeGoals) {
            // Away win
            awayTeam.setSkillLevel(clamp(awayTeam.getSkillLevel() + WIN_BOOST));
            homeTeam.setSkillLevel(clamp(homeTeam.getSkillLevel() - LOSS_PENALTY));
        } else {
            // Draw
            homeTeam.setSkillLevel(clamp(homeTeam.getSkillLevel() + DRAW_BOOST));
            awayTeam.setSkillLevel(clamp(awayTeam.getSkillLevel() + DRAW_BOOST));
        }
    }

    private double clamp(double value) {
        return Math.max(SKILL_MIN, Math.min(SKILL_MAX, value));
    }
}