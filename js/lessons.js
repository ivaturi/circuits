// The course: six ramp-up sessions, then twelve builds in three stages. Written ones are in session1.js and so on.
const Lessons = (() => {
  // Each stage: name, what it's about, how it ends, what its lessons are called, and the lessons.
  const stages = [
    ["Ramp-up", "The rules of the loop.", "Predict how fast a capacitor drains, then time it.", "session", [
      ["One loop", "current and voltage"], ["How much flows?", "Ohm's rule, and why an LED ignores it"], ["Heat and tired batteries", "power, and what a battery hides"],
      ["Branches and dividers", "flows split, pushes share"], ["Any box is a battery and a resistor", "Thévenin's shortcut"], ["The circuit that remembers", "the capacitor"]]],
    ["Switch and time", "Stage 1. Small currents that control bigger ones.", "A light organ that plays the note you predicted.", "build", [
      ["Night light", "the transistor"], ["Stairwell light", "a switch worked by voltage alone"], ["Blinker", "a circuit that never settles"], ["Light organ", "a chip, and its datasheet"]]],
    ["Sense and push", "Stage 2. Circuits that notice, and act.", "Clap, and a motor starts.", "build", [
      ["Too-hot alarm", "comparing"], ["Motor speed control", "coils that kick back"], ["Microphone amplifier", "feedback that sets the gain"], ["Small loudspeaker amplifier", "filters"]]],
    ["Count and think", "Stage 3. From logic to your own idea.", "Design a circuit of your own. Predict what it will do. Then build it, and be right.", "build", [
      ["Electronic dice", "logic and counting"], ["Steady 5 V supply", "regulation"], ["A microcontroller joins in", "software takes over a part"], ["Your own design", "idea, schematic, solder"]]]
  ];
  // Only written lessons are here; the course page lists the rest.
  const list = typeof Session1 !== "undefined" ? [Session1, Session2, Session3] : [require("./session1.js"), require("./session2.js"), require("./session3.js")];
  // Where lesson n sits: its stage, its title there, and what it's called, such as "session 1" or "build 3". Builds are numbered straight through.
  function place(n) {
    let i = n - 1, s = 0;
    while (s < stages.length && i >= stages[s][4].length) i -= stages[s++][4].length;
    const stage = stages[s];
    return stage && { stage: stage[0], title: stage[4][i][0], call: `${stage[3]} ${s ? n - stages[0][4].length : n}` };
  }
  return { list, stages, place };
})();
if (typeof module !== "undefined") module.exports = Lessons;
