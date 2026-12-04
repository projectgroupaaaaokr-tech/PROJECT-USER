export const BOSS_CUTSCENE_TIMINGS = {
  // Pre-boss rooftop crash cutscene (12.0s)
  PRE_TREMORS_END: 2.2,
  PRE_ROOF_CRASH_END: 5.0,
  PRE_LEAP_STOMP_END: 7.6,
  PRE_TOTAL_END: 12.0,

  // Plaza -> Caldera submerging (5.5s)
  SUBMERGE_DURATION: 5.5,

  // Grab & Crush -> Death (5.4s)
  CRUSH_LUNGE_END: 1.6,
  CRUSH_SQUEEZE_END: 4.4,
  CRUSH_STROBE_END: 5.4,

  // Death Pause -> It Refused -> Flashback -> Awakening
  // 3s pause after death -> heart crack -> "* But it refused." -> restitch -> whisper -> Don Cempa in front of teachers -> 3s pause before awakening -> light
  REFUSAL_DEATH_PAUSE_END: 3.0,
  REFUSAL_HEART_CRACK_AT: 4.6,
  REFUSAL_HEART_CRACK_END: 7.4,
  REFUSAL_TEXT_END: 12.2,
  REFUSAL_RESTITCH_END: 15.2,
  REFUSAL_WHISPER_END: 19.0,
  REFUSAL_CHORUS_END: 37.2,
  REFUSAL_BLACK_PAUSE_END: 40.2,
  REFUSAL_HAND_LIGHT_END: 43.8,
  REFUSAL_HAND_JUMP_END: 48.2,

  // Ignition & Floor-Shatter Stomp (7.2s)
  STOMP_LANDING_END: 1.6,
  STOMP_LEAP_END: 4.0,
  STOMP_TOTAL_END: 7.2,

  // Post-Boss Defeat Finisher, Story Backstory & Awakening
  // Impact -> 3s pause after boss death -> victory speech -> 3s pause -> 3-beat backstory -> 3s pause before awakening -> volcano cracks -> ascent
  FINISHER_POSE1_END: 1.1,
  FINISHER_POSE2_END: 2.2,
  FINISHER_POSE3_END: 3.3,
  FINISHER_FLIGHT_END: 4.5,
  FINISHER_THROW_END: 5.4,
  FINISHER_DEATH_PAUSE_END: 8.4,
  FINISHER_SPEECH_END: 14.4,
  FINISHER_PRE_BACKSTORY_PAUSE_END: 17.4,
  FINISHER_BEAT1_END: 24.9,
  FINISHER_BEAT2_END: 32.4,
  FINISHER_BEAT3_END: 39.9,
  FINISHER_POST_BACKSTORY_PAUSE_END: 42.9,
  FINISHER_CRACK_END: 47.4,
  FINISHER_ASCENT_END: 55.4,
  FINISHER_FADE_START: 53.2,
} as const;
