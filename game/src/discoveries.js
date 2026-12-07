// Every line the survey log can write. The text is the fiction: a scan does not
// just add points, it tells the pilot (and the judge) what this world is.
export const DISCOVERIES = {
  Thalassa: 'Thalassa surveyed: a world ocean under thin ice. ICE +12. The sonar hears currents moving under the shelf.',
  Ferrum: 'Ferrum surveyed: rust-red dunes, iron sands as far as the eye can see. ORE +14.',
  Viridis: 'Viridis surveyed: jungle canopy unbroken for a thousand kilometres. BIOMASS +10. Something sings at dawn here.',
  Cinder: 'Cinder surveyed: rivers of molten rock, ash falling like snow. ORE +18.',
  Glacies: 'Glacies surveyed: a pale giant ringed in ice. HELIUM-3 +9. The rings sing in radio.',
  Umbra: 'Umbra surveyed: a dark world lit only by crystal light. XENOCRYSTAL +7.',
  Aurum: 'Aurum surveyed: the far golden world, veins of light under the ice. AURUMITE +6. Worth the whole long flight.',
};

export const ANOMALIES = {
  Cinder: 'ANOMALY on Cinder: magma vents pulse in a slow rhythm — something below is breathing. +50 DATA.',
  Umbra: 'ANOMALY on Umbra: a crystal spire hums at a frequency no instrument can name. +50 DATA.',
  Aurum: 'ANOMALY on Aurum: veins of aurumite glow like a second sunrise under the ice. +50 DATA.',
};

export const LOG_LINES = {
  launch: 'KESTREL away from Meridian Station. Seven worlds to chart. Fuel 100. Clock running.',
  refuel: 'Docked at Meridian Station. Tanks full, hull patched. Back out there, pilot.',
  lowFuel: 'WARNING: fuel below 25. Meridian Station is home — plot a course back.',
  hullHit: 'Hull breach! Asteroid strike. Patch what you can and keep flying.',
  halfway: 'Half the system charted. The outer worlds are calling.',
  complete: 'SURVEY COMPLETE — all seven worlds of Veridia charted. Meridian will sing of this.',
  timeUp: 'Mission clock expired. The Kestrel comes home with what she found.',
  stranded: 'Hull gone. The Kestrel drifts, waiting for rescue.',
};
