  // Several dances in one piece of text, one after another, separated by a line of ===== (or more).
  const splitDances = text => text.split(/^\s*={5,}\s*$/m).map(t => t.trim()).filter(Boolean);

  return { DEFAULTS, FORMATIONS, figures: FIGURE_FILES, byFigure, byName, figuresThat, FIGURE_INFO, beatsFor, usualBeats, SETUP, LEVEL_NAMES, progressionLevel, parseDance, parseFigure, tidyMove, packMove, unpackMove, solveMove, stageMove, moveProblems, traceMove, tracers, writtenSteps, sayOf, useMine, handLimit, footLimit, useMoves, madeIn, madeOf, sayMade, moveName, MOVE_KEYS, MOVE_WHO, MOVE_MAX, LIMBS, fromCard, expandShorthand, serialize, callText, packDance, unpackDance, qrCode, SHARE_WORDS, compile, floorPlan, poseAt, planAt, handsAt, feetAt, swayAt, stepsOf, highFives, callIndexAt, meetings, relations, progressesIn, rate, rateDance, rateMeasures, handClash, MOVE_SKILL, STAR_AT, describe, moveSteps, handState, moveChecks, HOW, review, splitDances };
})();
