// The quiz questions: for each session, three steps of four questions. look: notice something. try: change something and work out
// what follows. explain: say why, or find the hole in someone's explanation.
// Each question carries the facts it needs, so nobody has to go back for them. show is what's on the left, and the kinds are:
//   pick: { ask, right, text, others: [[answer, the question that leads back]] }. With paper, the answers stay hidden until you have one.
//   spot: { ask, right, text, miss: { place: question } }. You tap a place in the drawing.
//   aloud: { ask, text, again }. You say it aloud, compare, and judge for yourself.
// Progress is saved by session, step and number of questions right, so add sessions at the end and never reorder the steps.
const Questions = (() => {
const { loop, breadboard, draw } = typeof Kit !== "undefined" ? Kit : require("./kit.js");
const { graph, ledFlow } = typeof Session2 !== "undefined" ? Session2 : require("./session2.js");
const pic = (svg, facts = "") => `<div class="pic">${svg}</div>${facts ? `<p class="facts">${facts}</p>` : ""}`;
const say = facts => `<p class="facts">${facts}</p>`;
const quote = (words, facts = "") => `<p class="quote">“${words}”</p>${facts ? `<p class="facts soft">${facts}</p>` : ""}`;
const R = "470 Ω", LED = (name, lit, volts) => ({ name, lit, volts }), dark = name => LED(name, 0);
const line = ohms => [[0, 0], [9, 9 / ohms * 1000]], curve = Array.from({ length: 111 }, (_, k) => k * .02).map(v => [v, v ? ledFlow(v) : 0]);

const session1 = [
  [ // look
    { kind: "pick", show: pic(loop({ res: [{ ohms: R }], leds: [LED("A", .4), LED("B", .4)], amps: { start: "4.3 mA", back: "?" } })),
      ask: "A meter before the resistor reads 4.3 mA. What does one read on the way back to the battery?", right: "4.3 mA as well",
      text: "One loop, one current. What goes into a part comes out of the other side.",
      others: [["less, because the LEDs used some", "If less came out of an LED than went in, where would the rest be piling up?"], ["nothing, it's all used up by then", "If nothing passed there, would the LEDs still be lit?"]] },
    { kind: "pick", show: pic(loop({ volts: 9, res: [{ ohms: "", volts: "3.0 V" }], leds: [LED("A", .6, "2.0 V"), LED("B", .6, "2.0 V"), LED("C", .6, "?")] }), "This battery pushes with 9 V. The voltages across three of the parts are shown."),
      ask: "What does the meter read across LED C?", right: "2.0 V", text: "3 + 2 + 2 + 2 = 9. The parts share out all of the battery's push.",
      others: [["3.0 V", "Add up all four parts. Do they come to 9?"], ["0 V, nothing is left", "3 + 2 + 2 makes 7. How much of the 9 is still to be shared out?"]] },
    { kind: "spot", show: pic(loop({ res: [{ ohms: R }], leds: [dark("A"), dark("B")], spots: true, gap: "back" })),
      ask: "The battery is good, but both LEDs are dark. Follow the loop with your eye, then tap the place that's wrong.", right: "back",
      text: "A gap in the wire. It comes after both LEDs, and still neither lights.",
      miss: { start: "Is the wire whole here? Keep following it round.", mid: "Is the wire whole here? Keep following it round.", between: "Is the wire whole here? The loop doesn't end at LED B." } },
    { kind: "pick", show: pic(breadboard("A resistor from column 3 to column 8, and an LED with its legs in columns 9 and 10", [3, 8, 9, 10], draw.plus(3) + draw.res(3, 8) + draw.led(9, 4, "", 0) + draw.minus(10)), "The five holes in a column are joined underneath. The LED's long leg is in column 9."),
      ask: "It's all plugged in and switched on, but it's dark. Why?", right: "the resistor and the LED share no column",
      text: "The resistor ends in 8 and the LED starts in 9. To the current, that's a gap. Move the LED one column to the left and it lights.",
      others: [["the LED is the wrong way round", "The long leg goes towards the +. Isn't column 9 the side nearer the resistor and the +?"], ["the resistor is the wrong way round", "Does it matter which way round a resistor goes?"]] }
  ],
  [ // try
    { kind: "pick", show: pic(loop({ volts: 9, res: [{ ohms: "", volts: "?" }], leds: [LED("A", .6), LED("B", .6), LED("C", .6)] }), "A 9 V battery. Each lit LED takes 2 V."),
      ask: "How many volts are left for the resistor?", right: "3 V", text: "9 − 2 − 2 − 2 = 3. The resistor gets what the LEDs leave.",
      others: [["7 V", "That's what's left after one LED. How many are there?"], ["9 V", "That's all of the battery's push. Do the LEDs take none of it?"]] },
    { kind: "pick", show: pic(loop({ volts: "6 V, then 5", res: [{ ohms: R }], leds: [LED("A", .3), LED("B", .3)] }), "Each LED takes 2 V. The current goes in step with the volts left for the resistor."),
      ask: "The battery gets tired and gives 5 V instead of 6. What happens to the current?", right: "it drops to about half",
      text: "The resistor had 6 − 4 = 2 V, and now it has 5 − 4 = 1 V. A small drop in the battery takes away half of the resistor's share.",
      others: [["it drops by about a sixth", "The battery lost a sixth. But the LEDs still take their 4 V, so what did the resistor lose?"], ["it stays the same", "Work out the volts left for the resistor, before and after. Are they the same?"]] },
    { kind: "pick", paper: true, show: pic(loop({ volts: 9, res: [{ ohms: R }], leds: [LED("A", .9)], amps: { back: "?" } }), "A 9 V battery and one LED, which takes 2 V. Every volt across this resistor drives 2.1 mA through it."),
      ask: "On paper: how much current flows?", right: "about 15 mA", text: "9 − 2 = 7 V for the resistor, and 7 × 2.1 ≈ 15 mA.",
      others: [["about 19 mA", "That gives the resistor all 9 V. Doesn't the LED take some?"], ["about 4 mA", "That's 2 × 2.1, so it uses the LED's 2 V. How many volts does the resistor get?"], ["about 7 mA", "7 is the volts across the resistor. How much current does each of them drive?"]] },
    { kind: "pick", show: say("An old string of fairy lights has twenty small lamps, all in one loop. When a lamp burns out, the thin wire inside it breaks."),
      ask: "The fifth lamp burns out. What do you see?", right: "all twenty go dark", text: "A broken lamp is a gap in the loop, and a gap anywhere stops the current everywhere.",
      others: [["only the fifth goes dark", "The other lamps get their current through the fifth one. How would it get past the break?"], ["the lamps after the fifth go dark", "If the first four stayed lit, where would their current go next?"]] }
  ],
  [ // explain
    { kind: "aloud", show: quote("LED A sits nearer to the +, so it gets the fresh current. LED B gets what's left.", "Two identical LEDs in one loop."),
      ask: "What would you say to this friend?",
      text: "There's only one loop, so whatever passes A has to pass B. A can't keep any. What they each take is a share of the push, and identical LEDs take the same share. So they're equally bright.",
      again: "Try it with a finger on the loop: count what goes into A, and what comes out. Then say it again." },
    { kind: "pick", show: quote("Batteries run flat because the lamp uses up their current."),
      ask: "Where's the hole in this?", right: "as much current comes back as left",
      text: "The current isn't used up, so that can't be what runs out. What does change is inside the battery, and session 3 looks there.",
      others: [["batteries don't run flat", "Have you never had to change one?"], ["a lamp takes no push either", "The voltages round the loop add up to the battery's. So doesn't the lamp take a share?"]] },
    { kind: "pick", show: quote("I measured 2 V across the resistor and 2 V across each LED. So the parts in a loop always share the push equally.", "The battery gives 6 V."),
      ask: "Which lit loop would show that this is wrong?", right: "the same loop with one LED taken out and the gap closed",
      text: "The LED still takes 2 V and the resistor gets 4. The equal shares were a coincidence of this battery and these parts.",
      others: [["the same loop with A and B swapped", "They're identical. Would any of the voltages change?"], ["the same loop, switched off", "Nothing is shared out then. Can you find one that's lit, and still unequal?"]] },
    { kind: "aloud", show: pic(loop({ res: [{ ohms: R }], leds: [dark("A"), dark("B")], gap: "back" })),
      ask: "The gap comes after both LEDs. Why do they go dark all the same?",
      text: "Current has to go all the way round. If it can't get back to the battery, it can't keep moving anywhere, because it has nowhere to pile up. So it stops everywhere at once, before the gap as well as after it.",
      again: "Think of a bicycle chain. If one link can't move, what do the others do? Then say it again about the current." }
  ]
];

const session2 = [
  [ // look
    { kind: "pick", show: `<table class="facts"><thead><tr><th>resistance</th><th>current</th></tr></thead><tbody><tr><td>470 Ω</td><td>8.4 mA</td></tr><tr><td>940 Ω</td><td>4.3 mA</td></tr><tr><td>1880 Ω</td><td>?</td></tr></tbody></table><p class="facts soft">One LED on a 6 V battery. Each time, the resistance is doubled.</p>`,
      ask: "What comes next?", right: "about 2.1 mA", text: "Twice the resistance, half the current, again and again. The LED's share hardly moves, so the resistor keeps its 4 V.",
      others: [["about 0.2 mA", "That takes away the same amount again. Is 4.3 what's left after taking some away, or is it a share of 8.4?"], ["still 4.3 mA", "The resistance doubled once more. Did the current stay the same the last time?"]] },
    { kind: "pick", show: pic(graph({ label: "Two straight lines from zero: A is steep, B is flatter", volts: 9.5, mA: 21, xs: [0, 3, 6, 9], ys: [0, 5, 10, 15, 20], lines: [{ pts: line(470), name: "A" }, { pts: line(1000), name: "B", color: "var(--faint)" }] })),
      ask: "Two resistors, measured one at a time. Which has more resistance?", right: "B, the flatter line", text: "At the same push, B lets less current through. That's what more resistance means.",
      others: [["A, the steeper line", "Go up from 6 V. Which line lets more current through?"], ["you can't tell from this", "Pick one push, such as 6 V, and compare the two currents. What do they tell you?"]] },
    { kind: "pick", show: pic(graph({ label: "Curve A is a straight line from zero. Curve B stays at zero until almost 2 volts, then shoots up", volts: 2.35, mA: 27, xs: [0, .5, 1, 1.5, 2], ys: [0, 5, 10, 15, 20, 25], lines: [{ pts: [[0, 0], [1.7, 7.7]], name: "A", color: "var(--faint)" }, { pts: curve, name: "B" }] })),
      ask: "One of these is a resistor and one is an LED. What gives the LED away?", right: "almost nothing flows, then it shoots up near 2 V",
      text: "That's B. A resistor's current goes in step with the push, in a straight line.",
      others: [["it reaches the highest current", "A smaller resistor would climb higher still. What about the shape?"], ["no current flows at 0 V", "Look at the other one at 0 V. Is it any different?"]] },
    { kind: "pick", show: `<p class="facts">Three loops, each with the same battery and the same red LED. In front of the LED:</p><ul class="facts plain"><li>one resistor of 470 Ω</li><li>two of 220 Ω, one after the other</li><li>one of 1000 Ω</li></ul>`,
      ask: "Which LED is the brightest?", right: "the one with two of 220 Ω", text: "In line, 220 + 220 = 440 Ω. That's a little less than 470, so a little more current flows.",
      others: [["the one with 470 Ω", "What do the two of 220 Ω come to, one after the other?"], ["the one with 1000 Ω", "Does more resistance let more current through, or less?"]] }
  ],
  [ // try
    { kind: "pick", paper: true, show: pic(loop({ volts: 9, res: [{ ohms: "? Ω" }], leds: [LED("", 1)], amps: { back: "20 mA" } }), "A 9 V battery and an LED that takes 2 V. You want 20 mA, which is 0.020 A. Ohms are volts divided by amps."),
      ask: "On paper: which resistor do you need?", right: "350 Ω", text: "9 − 2 = 7 V for the resistor, and 7 ÷ 0.020 = 350 Ω.",
      others: [["450 Ω", "That gives the resistor all 9 V. Doesn't the LED take some?"], ["100 Ω", "That's the LED's 2 V. How many volts does the resistor get?"], ["0.35 Ω", "Did you divide by 20? Those are milliamps. In amps it's 0.020."]] },
    { kind: "pick", show: say("With one 470 Ω resistor, about 8.4 mA flows through the LED. You add two more just like it, so there are three in a line."),
      ask: "About how much flows now?", right: "2.8 mA", text: "Three times the resistance lets about a third of the current through: 8.4 ÷ 3 = 2.8.",
      others: [["4.2 mA", "That's half, which is what two resistors would give. How many are there now?"], ["25 mA", "That's three times as much. Does more resistance let more through?"]] },
    { kind: "pick", show: pic(loop({ res: [{ ohms: R }], leds: [LED("", .6)] }), "A red LED takes about 2 V, and about 8.5 mA flows. You swap it for a blue one, which takes about 3 V."),
      ask: "What happens to the current?", right: "it drops to about 6.4 mA", text: "The resistor had 4 V and now has 3. Its current goes in step: three quarters of 8.5 is 6.4 mA.",
      others: [["it stays at 8.5 mA", "The blue LED takes a bigger share of the 6 V. What does that leave for the resistor?"], ["it rises, because blue takes more volts", "If the LED takes more of the 6 V, does the resistor get more or less?"]] },
    { kind: "pick", show: pic(loop({ volts: "? V", res: [{ ohms: R, volts: "4.7 V" }], leds: [LED("", .8)], amps: { back: "?" } }), "You don't know the battery, and you have only a voltmeter. Across the 470 Ω resistor it reads 4.7 V."),
      ask: "How much current goes through the LED?", right: "10 mA", text: "4.7 ÷ 470 = 0.010 A through the resistor. It's one loop, so the LED carries the same.",
      others: [["4.7 mA", "4.7 is the volts. What do you get when you divide it by the 470 ohms?"], ["you can't tell without a current meter", "You know the resistor's volts and its ohms. What do they give you together?"]] }
  ],
  [ // explain
    { kind: "aloud", show: say("From 2.0 to 2.1 V, the current through a red LED goes from about 4 to about 13 mA."),
      ask: "Why does an LED need a resistor beside it?",
      text: "A tiny bit too much push and an LED's current runs away, until it burns out. A resistor takes whatever push the LED leaves over, and lets through only as much current as its ohms allow. So the current is set by a part you can choose.",
      again: "Start from the numbers: what does a tenth of a volt too much do to the LED? What would a resistor do with it instead? Then say it again." },
    { kind: "pick", show: quote("A 6 V battery, a 470 Ω resistor and a red LED. So the current is 6 ÷ 470, about 13 mA.", "The red LED takes 2 V."),
      ask: "Where's the hole in this?", right: "the resistor doesn't get all 6 V", text: "The LED takes its 2 V first. The rule is about the push across the resistor: 4 ÷ 470 is about 8.5 mA.",
      others: [["it should be 6 × 470", "Volts divided by ohms gives amps. What would 6 × 470 amps do to a small LED?"], ["you have to add the LED's ohms", "An LED has no fixed number of ohms. What does it take instead?"]] },
    { kind: "pick", show: quote("I doubled the resistor and the meter went from 8.4 to 4.3 mA. But the LED doesn't look half as bright, so the meter must be wrong."),
      ask: "Where's the hole in this?", right: "eyes don't see light in step with how much there is", text: "Half the current gives about half the light. The eye squeezes big differences, so half the light looks dimmer, but not by half.",
      others: [["the current shouldn't have halved", "Twice the resistance, and the LED still takes about 2 V. What should the current do?"], ["an LED's light has nothing to do with current", "What does an LED do when no current flows?"]] },
    { kind: "aloud", show: say("One LED and one resistor on a 6 V battery. Swap the LED for one that takes 2.2 V instead of 2, and the current hardly changes. Swap the resistor for one of half the ohms, and the current doubles."),
      ask: "Why does the resistor have so much more say than the LED?",
      text: "The LED takes about 2 V, one way or the other, so the resistor always gets about 4. The current is those volts divided by the ohms. A slightly different LED barely changes the 4, but half the ohms lets twice the current through.",
      again: "Work out the resistor's volts with each LED, 2 and 2.2. Then see what dividing by half the ohms does. Then say it again." }
  ]
];

return { sessions: [session1, session2], tests: {} };
})();
if (typeof module !== "undefined") module.exports = Questions;
