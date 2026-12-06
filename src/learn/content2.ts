// Course modules 10–23: safety, protection, advanced distribution.
import type { Module } from './types';

export const SAFETY: Module[] = [
  {
    id: 'm10', ref: '301-18', section: 'safety', title: 'Regulations and electrical safety principles',
    core: `The rules you work under:
- **OSHA 1910.269:** generation, transmission and distribution work, including approach distances, de-energizing and grounding.
- **OSHA 1926 Subpart V:** construction work on lines.
- **NESC:** utility design and work rules.
- **NFPA 70E:** electrical safety in the workplace for premises equipment.

**Grounding** protects people by keeping everything at the same potential and giving fault current a path to trip the protection fast.

When a fault happens, **current spreads** through every path back to the source: the neutral, the earth, the pole ground, and any person touching it. Voltage drops off with distance from where current enters the earth.`,
    operator: `Most fatal contacts happen on lines someone believed were dead. Every control room rule follows from that: written switching, repeat-back, verified isolation, clearances only on verified dead and grounded sections, and nobody re-energizes while a clearance is active. The operator's job is to make sure the crew's protection actually exists, not just that the paperwork does.`,
    quiz: [
      { q: 'Which OSHA standard covers distribution line work?', options: ['1910.147', '1910.269', '1926.501', '1910.1200'], answer: 1, why: '1910.269 covers electric power generation, transmission and distribution.' },
      { q: 'During a fault, current returns to the source:', options: ['Only through the neutral', 'Through every available path, including people', 'Only through earth', 'It doesn\'t return'], answer: 1, why: 'Fault current divides among all paths in proportion to their impedance.' },
      { q: 'What does grounding do during a fault?', options: ['Raises voltage', 'Limits potential differences and helps protection trip fast', 'Stops current', 'Nothing'], answer: 1, why: 'Grounds hold equipment near the same potential and carry enough current to operate protection.' },
      { q: 'Most fatal contacts happen:', options: ['On known energized lines', 'On lines believed to be dead', 'In substations only', 'On secondary'], answer: 1, why: 'That\'s why verification and grounding are non-negotiable.', operator: true },
    ],
    drill: { scen: 'G', text: 'Run Rescue — Electrical Contact. Get the line de-energized and verified before anyone touches the victim.' },
  },
  {
    id: 'm11', ref: '301-19', section: 'safety', title: 'Safe working practices',
    core: `**Arc flash** is the burst of heat and light from a fault through air. Required protection depends on the incident energy where the worker stands.

**Ground potential rise (GPR):** when fault current enters the earth, the ground around that point rises in voltage.
- **Step potential** is the difference between your two feet.
- **Touch potential** is the difference between your hand on equipment and your feet.
- The **zone of influence** is the area where those voltages are dangerous.

**Working de-energized:** open the sources, tag them, test for voltage, then ground. In that order, every time. Install grounds to form an equipotential zone around the work, so if the line is re-energized, the worker isn't the path.`,
    operator: `Your part of that sequence is the opening and tagging. The crew owns test and ground. Don't issue a clearance until every point is open and tagged, and don't release tags until the crew reports grounds removed and personnel clear. Near a wire down or contact, keep people out of the zone of influence. Shuffle steps or hopping are the field response, but the control-room answer is to de-energize fast and verify.`,
    quiz: [
      { q: 'Step potential is the voltage between:', options: ['Hand and foot', 'Your two feet', 'Two phases', 'Neutral and ground'], answer: 1, why: 'Step potential is between the feet, across the ground gradient.' },
      { q: 'The right order for de-energized work is:', options: ['Ground, test, open', 'Open, tag, test, ground', 'Test, open, ground', 'Tag, ground, open'], answer: 1, why: 'Open and tag the sources, test for absence of voltage, then ground.' },
      { q: 'Equipotential grounding protects the worker by:', options: ['Stopping all current', 'Keeping everything they can touch at the same voltage', 'Lowering line voltage', 'Opening the breaker'], answer: 1, why: 'If nothing they touch is at a different voltage, no current flows through them.' },
      { q: 'When can tags be released?', options: ['When the crew says they\'re done', 'When the crew reports grounds removed and personnel clear', 'At shift change', 'After 1 hour'], answer: 1, why: 'Release only after the clearance holder confirms grounds off and everyone clear.', operator: true },
    ],
    drill: { scen: 'B', text: 'In Feeder Lockout, issue the clearance only after both isolation points are open, and release only on the crew\'s release.' },
  },
  {
    id: 'm12', ref: '301-20', section: 'safety', title: 'Arc flash and protective equipment',
    core: `Incident energy is measured in **cal/cm²**. The **arc flash boundary** is the distance where it drops to 1.2 cal/cm², about the level that causes a second-degree burn on bare skin.

- **Arc-rated (AR) clothing** is rated in cal/cm² and must meet or exceed the incident energy at the work.
- Incident energy goes up with **fault current** and **clearing time**, and down with **distance**.
- Equipment that's been studied carries a **label** with the incident energy or PPE category and the boundaries.
- Studies follow IEEE 1584 for premises equipment; OSHA 1910.269 Appendix E and NESC tables cover overhead lines.`,
    operator: `Control room decisions change incident energy. Clearing time is the biggest lever: **non-reclose** (a hot-line tag) blocks reclosing so a contact doesn't get hit twice, and some utilities enable a faster instantaneous trip during hot work. When a crew asks for a hot-line tag before energized work, apply it before work starts and confirm it on the radio, and don't remove it until the crew releases it.`,
    quiz: [
      { q: 'The arc flash boundary is where incident energy drops to:', options: ['0.5 cal/cm²', '1.2 cal/cm²', '4 cal/cm²', '8 cal/cm²'], answer: 1, why: '1.2 cal/cm² is about the onset of a second-degree burn.' },
      { q: 'Which change lowers incident energy most?', options: ['Longer clearing time', 'Shorter clearing time', 'Closer working distance', 'Higher fault current'], answer: 1, why: 'Energy scales with time. Faster clearing means less energy.' },
      { q: 'AR clothing must be rated:', options: ['Below the incident energy', 'At or above the incident energy', 'Any rating', 'Only for substations'], answer: 1, why: 'The arc rating must meet or exceed the expected incident energy.' },
      { q: 'What does a hot-line (non-reclose) tag do?', options: ['Opens the line', 'Blocks automatic reclosing during energized work', 'Grounds the line', 'Speeds up the recloser'], answer: 1, why: 'Non-reclose prevents a second shot onto a crew after a contact.', operator: true },
    ],
    drill: { scen: 'G', text: 'In the rescue scenario, apply the hot-line tag when the crew asks, before energized work begins.' },
  },
  {
    id: 'm13', ref: '301-21', section: 'safety', title: 'Switching practices',
    core: `Switching follows written orders and three-way communication.

1. The operator writes the order: each step, device, action and location.
2. The operator reads one step to the crew.
3. The crew repeats it back word for word.
4. The operator confirms "That's correct" or corrects it.
5. The crew performs the step and reports it complete with the time.

**Tags:** a hold tag on a device means it must not be operated. **Clearances** (lockout/tagout on lines) give a named person protection on a defined section, bounded by open, tagged points.

**Industry standards** behind this: OSHA 1910.269(m) for de-energizing lines and equipment, plus each utility's own switching and tagging rules.`,
    operator: `The errors that hurt people: wrong device (similar numbers), wrong action, skipped step, out-of-order step, and closing into a tagged or faulted section. Catch a wrong repeat-back before you say "correct." Never combine steps on the radio to save time. A loop close (closing a tie with both sources live) needs a check that the voltages match and the loop can carry the current. Mark it on the order. Sparks will block or flag every one of these.`,
    quiz: [
      { q: 'After you read a switching step, the crew should:', options: ['Perform it', 'Repeat it back word for word', 'Ask for the next step', 'Call dispatch'], answer: 1, why: 'Repeat-back catches errors before anything is operated.' },
      { q: 'A clearance is bounded by:', options: ['Any closed switch', 'Open, tagged isolation points', 'The substation fence', 'Fuses'], answer: 1, why: 'Every source into the section must be open and tagged.' },
      { q: 'A hold tag on a device means:', options: ['Operate with care', 'Do not operate', 'Recently inspected', 'Low oil'], answer: 1, why: 'A hold tag prohibits operating the device.' },
      { q: 'The crew repeats "close S-2114" but the order says open. You:', options: ['Say correct', 'Say negative and repeat the step correctly', 'Skip the step', 'Let them perform'], answer: 1, why: 'Correct it on the radio before anything moves.', operator: true },
    ],
    drill: { scen: 'D', text: 'Run Switching Operations. One repeat-back is wrong on purpose. Catch it before you confirm.' },
  },
  {
    id: 'm14', ref: '301-22', section: 'safety', title: 'Post-storm electrical safety',
    core: `After a storm, **treat every line as energized** until it's tested and grounded.

- **Electrical review:** check what's out, what reclosed, and what's back-feeding.
- **Line identification:** storms tangle circuits. Positively identify the line before working it; don't trust its location alone.
- **Hazards:** downed wires (energized or able to be), backfeed from generators, crossed circuits, damaged equipment, and step potential near a wire on the ground.
- **Safety measures:** stand by every wire down until it's made safe, keep the public back, test before touch, and ground before work.`,
    operator: `In a big event, your wire-down list is the most important screen. Get a person or barrier on every one, and don't close back into a feeder with an unverified wire down. Mutual-aid and contractor crews don't know your system. Give them clear device numbers and locations, and walk every clearance through slowly. Generator backfeed spikes after day one, so remind crews to ground even on lines you've opened.`,
    quiz: [
      { q: 'After a storm, a down wire should be treated as:', options: ['Dead if the feeder is out', 'Energized until tested and grounded', 'Dead after one hour', 'Safe if it\'s secondary'], answer: 1, why: 'Backfeed, crossed circuits or reclosing can energize it.' },
      { q: 'Why positively identify a line before work?', options: ['Paperwork', 'Storm damage can cross or move circuits', 'For billing', 'It\'s faster'], answer: 1, why: 'The line in front of you may not be the one you cleared.' },
      { q: 'A common post-storm backfeed source is:', options: ['Capacitors', 'Customer generators', 'Regulators', 'Arresters'], answer: 1, why: 'Improperly connected generators backfeed through transformers.' },
      { q: 'Contractor crews from out of town need:', options: ['Less detail', 'Clear device numbers, locations, and slow, careful clearances', 'No clearances', 'Only verbal orders'], answer: 1, why: 'They don\'t know your system. Be explicit.', operator: true },
    ],
    drill: { scen: 'C', text: 'In Storm Response, get a crew to the wire down first and keep that feeder open until it\'s made safe.' },
  },
];

export const PROTECTION: Module[] = [
  {
    id: 'm15', ref: '350-14', section: 'protection', title: 'Relay operations and inputs',
    core: `A relay watches voltage and current from PTs and CTs and trips a breaker when something's wrong.

**Categories:**
- **Overcurrent:** 50 instantaneous, 51 time-delay.
- **Directional:** 67, trips only for faults in one direction.
- **Distance:** 21, mostly on transmission.
- **Differential:** 87, compares current in and out of a zone.
- **Voltage:** 27 under, 59 over.
- **Frequency:** 81, used for load shedding.

**Relay types:** electromechanical (spinning discs and springs) and microprocessor (one box does many functions, logs events, and reports targets).

**Inputs:** CT and PT secondaries, breaker status contacts, and the station DC battery that powers tripping.`,
    operator: `Microprocessor relays keep event records: which elements picked up, fault current per phase, and distance to fault on some. Ask protection engineering for the event report after an unexplained trip. It often tells you where to patrol. A "relay fail" or "DC ground" alarm is urgent: a relay that can't trip turns the next fault into a backup trip that takes out much more.`,
    quiz: [
      { q: 'Device 51 is:', options: ['Instantaneous overcurrent', 'Time overcurrent', 'Differential', 'Undervoltage'], answer: 1, why: '51 is time overcurrent. 50 is instantaneous.' },
      { q: 'A differential relay (87) compares:', options: ['Voltage and current', 'Current into and out of a zone', 'Frequency', 'Two feeders'], answer: 1, why: 'If what goes in doesn\'t come out, there\'s a fault inside the zone.' },
      { q: 'Relays trip breakers using power from:', options: ['The CT', 'The station DC battery', 'The feeder', 'The PT'], answer: 1, why: 'Trip circuits run on station DC, so it has to be healthy.' },
      { q: 'A "DC ground" or "relay fail" alarm is:', options: ['Low priority', 'Urgent, since protection may not trip', 'Normal', 'Only informational'], answer: 1, why: 'Lost protection turns the next fault into a much larger outage.', operator: true },
    ],
    drill: { scen: 'B', text: 'In Feeder Lockout, open the SCADA alarm and the crew\'s targets report. Match the target to the fault type the crew finds.' },
  },
  {
    id: 'm16', ref: '350-15', section: 'protection', title: 'Auxiliary relays',
    core: `Auxiliary relays don't sense faults. They multiply contacts, add timing, and latch.

- **86 lockout relay:** latches after a trip and holds the breaker open until it's reset by hand. Used for transformer and bus faults that need inspection.
- **94 trip relay:** repeats a trip to several breakers.
- **Timers** add delays for sequencing.
- **79 reclosing relay:** controls the automatic reclose sequence after a feeder trip.

An 86 operation means a serious fault inside the station. It isn't something to just reset and reclose.`,
    operator: `If an 86 operates, don't reset it from the control room to "see if it holds." That's a substation inspection first, usually with protection engineering on the phone. A transformer differential plus 86 trip can mean an internal fault. Re-energizing can turn a repairable transformer into a total loss, or worse. Pick up the station's feeders from neighboring stations through ties while that happens.`,
    quiz: [
      { q: 'The 86 lockout relay:', options: ['Recloses automatically', 'Latches and holds the breaker open until reset by hand', 'Measures voltage', 'Times out after 5 minutes'], answer: 1, why: '86 latches and blocks closing until someone resets it.' },
      { q: 'Device 79 controls:', options: ['Lockout', 'Automatic reclosing', 'Load shedding', 'Metering'], answer: 1, why: '79 is the reclosing relay.' },
      { q: 'An 86 operation after a transformer differential trip means:', options: ['Reset and reclose', 'Inspect before re-energizing', 'Nothing', 'A bad CT for sure'], answer: 1, why: 'It may be an internal fault. Inspect before any reclose.' },
      { q: 'While a station is out on 86, you should:', options: ['Wait', 'Pick up its feeders through ties from neighboring stations where possible', 'Reset the 86', 'Close the high side'], answer: 1, why: 'Restore customers by another route while the station is inspected.', operator: true },
    ],
    drill: { scen: 'B', text: 'Practice the decision: in Feeder Lockout the breaker locks out. Don\'t reclose until the crew reports the fault isolated.' },
  },
  {
    id: 'm17', ref: '350-16', section: 'protection', title: 'Fault analysis and coordination',
    core: `**Fault current** is highest near the substation and drops with distance down the feeder.

**Coordination** sets each device's time-current curve so the one nearest the fault operates first:
- **Fuse saving:** the recloser's fast shot trips before the tap fuse melts, giving temporary faults a chance to clear without blowing the fuse. Fewer truck rolls, more momentaries.
- **Fuse blowing:** the recloser waits and lets the fuse clear, so only that tap goes out. Fewer momentaries for everyone else.
- **Sectionalizers** count recloser operations and open during the dead time. They can't interrupt fault current themselves.

**Backup protection:** if the first device fails, the next one upstream clears the fault after a delay, and more customers go out.`,
    operator: `When the wrong device operates, say the breaker for a tap fault, note it. It means a miscoordination or a failed device, and protection engineering needs to know. During storm restoration some utilities switch to fuse blowing to cut momentaries. Know your feeders' settings. A cold load pickup that trips the breaker on instantaneous is a coordination problem too. Many relays have a cold load setting that raises pickup for a short time after closing.`,
    quiz: [
      { q: 'Where is fault current highest?', options: ['At the end of the feeder', 'Near the substation', 'At the customer', 'Same everywhere'], answer: 1, why: 'Impedance grows with distance, so fault current drops.' },
      { q: 'Fuse saving means:', options: ['The fuse always blows', 'The recloser\'s fast trip clears temporary faults before the fuse melts', 'Fuses are removed', 'The breaker locks out'], answer: 1, why: 'It saves the fuse on temporary faults at the cost of momentaries.' },
      { q: 'A sectionalizer:', options: ['Interrupts fault current', 'Counts recloser operations and opens during the dead time', 'Regulates voltage', 'Is a fuse'], answer: 1, why: 'Sectionalizers open while the line is dead. They don\'t interrupt fault current.' },
      { q: 'The breaker trips for a fault on a fused tap. That suggests:', options: ['Good coordination', 'Miscoordination or a failed device', 'Normal backup', 'Low load'], answer: 1, why: 'The tap fuse should have cleared it. Report it to protection engineering.', operator: true },
    ],
    drill: { scen: 'A', text: 'In Normal Operations, compare the momentary and lateral-fuse events. Note which device operated and how many customers each one hit.' },
  },
  {
    id: 'm18', ref: '350-20', section: 'protection', title: 'Remedial action schemes and load shedding',
    core: `A **remedial action scheme (RAS)** automatically takes action when the system hits a set condition, to protect the grid as a whole: tripping generation, shedding load, or reconfiguring lines.

On distribution you'll see:
- **Underfrequency load shedding (UFLS):** device 81 relays trip feeders in blocks when frequency drops, so the grid doesn't collapse.
- **Undervoltage load shedding (UVLS):** does the same for voltage collapse.
- **Manual load shed:** directed by the transmission operator during an emergency, usually through rotating outages.

Critical loads (hospitals, 911, water) are kept off shed blocks where possible.`,
    operator: `When the transmission operator orders load shed, you'll get an amount in MW and a time. Shed by pre-planned blocks, rotate them so no one stays out too long, and log every action with times. Never pick up shed load without the transmission operator's release. If UFLS operates, don't restore feeders until frequency recovers and you're told to. Closing them early can bring the frequency right back down.`,
    quiz: [
      { q: 'UFLS relays act on:', options: ['Overcurrent', 'Low frequency', 'High voltage', 'Reverse power'], answer: 1, why: 'Underfrequency load shedding trips load when frequency falls.' },
      { q: 'Why shed load at all?', options: ['To save money', 'To keep the larger grid from collapsing', 'To test relays', 'For maintenance'], answer: 1, why: 'Shedding some load keeps supply and demand balanced.' },
      { q: 'Critical facilities are usually:', options: ['Shed first', 'Kept off shed blocks where possible', 'Shed last only at night', 'Ignored'], answer: 1, why: 'Hospitals, 911 and water are protected where the design allows.' },
      { q: 'After UFLS operates, restore feeders when:', options: ['Immediately', 'Frequency recovers and the transmission operator releases it', 'After 10 minutes', 'Customers call'], answer: 1, why: 'Early pickup can drop frequency again.', operator: true },
    ],
    drill: { soon: true, text: 'A load-shed exercise with rotating blocks is coming in Phase 2.' },
  },
  {
    id: 'm19', ref: '350-17', section: 'protection', title: 'Breaker operations',
    core: `A breaker interrupts current by separating contacts inside an arc-quenching medium: vacuum, SF6 gas or oil.

- **Trip and close coils** run on station DC. Many breakers store closing energy in a charged spring.
- **Interrupting rating** is the most fault current it can clear. Exceed it and the breaker can fail violently.
- **Operation counters** and contact wear set maintenance intervals.
- **Reclosing** happens through the 79 relay. Lockout means the sequence ran out.

Before closing a breaker: know what's on the other side, that the fault is cleared or isolated, and that no clearance or tag is in the zone.`,
    operator: `Watch for "spring not charged," "low SF6," and "trip circuit fail" alarms. Each can mean the breaker won't do its job on the next fault. A breaker that trips and recloses repeatedly racks up operations fast during a storm. Tell maintenance. When you test a feeder by closing the breaker after a patrol, do it once. Repeated tests into a permanent fault damage equipment and stress the system.`,
    quiz: [
      { q: 'Exceeding a breaker\'s interrupting rating can:', options: ['Improve clearing', 'Cause the breaker to fail violently', 'Reset the relay', 'Nothing'], answer: 1, why: 'The breaker may not interrupt the current and can fail catastrophically.' },
      { q: 'Before closing a breaker, confirm:', options: ['Only the weather', 'The fault is isolated and no clearance or tag is in the zone', 'Customer count', 'Meter reads'], answer: 1, why: 'Closing into a fault or onto a crew is the outcome to prevent.' },
      { q: 'Breaker trip and close circuits run on:', options: ['Feeder AC', 'Station DC', 'Customer power', 'Solar'], answer: 1, why: 'Station DC keeps protection working even when AC is lost.' },
      { q: 'A "spring not charged" alarm means:', options: ['Normal', 'The breaker may not close or reclose', 'Low load', 'A meter fault'], answer: 1, why: 'No stored energy, so no close.', operator: true },
    ],
    drill: { scen: 'B', text: 'In Feeder Lockout, close CB-2110 only after S-2114 and S-2116 are open, and watch the unfaulted section come back.' },
  },
];

export const ADVANCED: Module[] = [
  {
    id: 'm20', ref: 'L2-1', section: 'advanced', title: 'Distribution reliability',
    core: `Reliability is measured with IEEE 1366 indices:
- **SAIFI:** average number of sustained interruptions per customer (customers interrupted ÷ customers served).
- **SAIDI:** average outage minutes per customer (customer-minutes ÷ customers served).
- **CAIDI:** average restoration time per interruption (SAIDI ÷ SAIFI).
- **MAIFI:** momentary interruptions per customer. "Sustained" means more than 5 minutes.

Ways to improve: automatic restoration schemes, more sectionalizing points, better telecom to field devices, tree trimming, and spot or grid networks where an outage must not happen.

**Spot and grid networks** feed downtown loads from several primary feeders at once through network transformers and **network protectors**, so losing one feeder drops no customers.`,
    operator: `Every switching decision moves SAIDI. Isolating a fault and picking up the unfaulted sections fast is worth more than a quick fault repair. Network protectors open on reverse power when their feeder faults, and they can reclose and backfeed when you re-energize. Before you clear a network feeder for work, confirm every network protector on it is open. A network feeder is not dead just because its breaker is open.`,
    quiz: [
      { q: 'SAIDI measures:', options: ['Interruptions per customer', 'Average outage minutes per customer', 'Momentaries', 'Restoration time per event'], answer: 1, why: 'SAIDI is customer-minutes divided by customers served.' },
      { q: 'CAIDI equals:', options: ['SAIFI ÷ SAIDI', 'SAIDI ÷ SAIFI', 'SAIDI × SAIFI', 'MAIFI ÷ SAIFI'], answer: 1, why: 'CAIDI is average restoration time: SAIDI divided by SAIFI.' },
      { q: 'A network protector opens on:', options: ['Overvoltage', 'Reverse power', 'Low frequency', 'Time of day'], answer: 1, why: 'It opens when power flows back into a faulted primary feeder.' },
      { q: 'A network feeder\'s breaker is open. Is it dead?', options: ['Yes', 'Not until every network protector on it is confirmed open', 'Only at night', 'Yes if SCADA says so'], answer: 1, why: 'The network can backfeed the feeder through its transformers.', operator: true },
    ],
    drill: { scen: 'B', text: 'Run Feeder Lockout, then open the Reliability tab. See how your restoration time moved SAIDI and CAIDI.' },
  },
  {
    id: 'm21', ref: 'L2-2', section: 'advanced', title: 'Power quality',
    core: `**Common issues:**
- **Sags and swells:** short dips and rises, often from faults elsewhere.
- **Flicker:** repeated small dips, often from motor starts or welders.
- **Harmonics:** distorted current from electronics and drives.

**Reduced motor starting:** soft starters, VFDs and wye-delta starters cut inrush and the voltage dip it causes.

**Transformer bank connections:** wye-wye, delta-delta, open-delta and others. An open-delta bank carries about 57.7% of a full three-transformer bank. A grounded-wye primary to delta secondary bank can act as a ground source and backfeed faults, so it's avoided on four-wire systems.

**Ferroresonance:** cable capacitance and a lightly loaded transformer resonate when only one or two phases are energized. It causes very high voltage, damaged arresters and transformers, and noisy equipment.

**Radio/TV interference** often comes from loose hardware or failing insulators arcing on the line.`,
    operator: `Ferroresonance is a switching problem. It shows up when cable-fed three-phase transformers are energized or de-energized one phase at a time (single-phase fuses or elbows). Prevent it with three-phase gang switching, switching at the transformer, or keeping load on it. A flicker complaint that lines up with a nearby customer's motor start is a service problem, not a system one. Collect times and locations before rolling a truck.`,
    quiz: [
      { q: 'Flicker is often caused by:', options: ['Capacitors', 'Repeated motor starts or welders', 'Lightning only', 'Regulators'], answer: 1, why: 'Large fluctuating loads cause repeated small voltage dips.' },
      { q: 'An open-delta bank carries about what share of a full three-unit bank?', options: ['33%', '57.7%', '86.6%', '100%'], answer: 1, why: 'Open delta carries 57.7% of the three-unit bank (86.6% of the two units\' combined rating).' },
      { q: 'Ferroresonance is most likely when:', options: ['All three phases switch together under load', 'A cable-fed, lightly loaded transformer is switched one phase at a time', 'Capacitors are off', 'Voltage is low'], answer: 1, why: 'Single-phase switching with cable capacitance and light load sets it up.' },
      { q: 'Best way to avoid ferroresonance when switching:', options: ['Switch one phase at a time', 'Use three-phase gang switching or switch at the transformer', 'Remove arresters', 'Raise voltage'], answer: 1, why: 'Energize or de-energize all three phases together, or keep cable length out of the circuit.', operator: true },
    ],
    drill: { soon: true, text: 'A ferroresonance event on URD switching and a flicker complaint call are coming in Phase 2.' },
  },
  {
    id: 'm22', ref: 'L2-3', section: 'advanced', title: 'Planned maintenance and inspections',
    core: `**Planned maintenance** keeps equipment from failing on its own schedule: breaker and recloser operation tests, relay testing, battery checks, regulator and capacitor inspections, and tree trimming.

**Test equipment you'll hear about:** relay test sets, insulation resistance testers, power quality meters, infrared cameras for hot spots, and phasing tools.

**Substation inspections:** oil levels, gas pressure, battery voltage, counters, fences and grounds, and anything that looks, smells or sounds wrong.

**Line inspections:** pole condition, crossarms, insulators, guys, hot connections (infrared), and clearance from trees and buildings.

Maintenance often needs a clearance or a planned outage, so it starts as a switching order and a work request.`,
    operator: `Planned work is where you have time to get switching right. Write the order the day before, have a second operator check it, and confirm it against the current configuration that morning, not last week's drawing. Coordinate planned outages with customer notice and critical facilities. Keep inspection findings in the work order system so the next storm's patrol knows what was already weak.`,
    quiz: [
      { q: 'Infrared cameras on line inspections find:', options: ['Low voltage', 'Hot connections and equipment', 'Ground faults', 'Meter errors'], answer: 1, why: 'Loose or failing connections run hot before they fail.' },
      { q: 'A station battery check matters because:', options: ['Lights', 'Relays and breakers need DC to trip', 'SCADA screens', 'It doesn\'t'], answer: 1, why: 'No DC, no tripping.' },
      { q: 'Planned maintenance usually starts with:', options: ['Closing ties', 'A work request and switching order', 'A storm', 'A customer call'], answer: 1, why: 'Most maintenance needs equipment isolated and cleared.' },
      { q: 'Check a planned switching order against:', options: ['Last week\'s drawing', 'The current configuration that morning', 'Memory', 'The crew\'s notes'], answer: 1, why: 'The system may have changed since the order was written.', operator: true },
    ],
    drill: { scen: 'X', text: 'Use the switching exercise builder to write and run a planned isolation for maintenance on a feeder section.' },
  },
  {
    id: 'm23', ref: 'L2-4', section: 'advanced', title: 'Smart grid, automation and DER',
    core: `- **AMI (smart meters):** two-way meters that send last-gasp outage messages and answer pings, so you can confirm power is back without a truck.
- **Distribution automation:** SCADA-controlled reclosers and switches. **FLISR** (fault location, isolation and service restoration) detects a fault, isolates it, and switches load to other sources automatically in seconds.
- **DER and microgrids:** solar, batteries and generators on the distribution system. IEEE 1547 requires inverters to trip off when the utility is lost (anti-islanding), within limits. A microgrid can deliberately island and run on its own.
- **Communication** with smart devices runs over radio mesh, cellular and fiber.
- **Cybersecurity and access control:** limit who can operate what, use strong authentication, and treat any unexpected device operation as a possible attack until proven otherwise.
- **Smart buildings and demand response** shift or cut load on request.
- **ADMS** pulls SCADA, OMS, DMS and DERMS together on one platform.`,
    operator: `Automation changes the job: you supervise it, verify it, and take over when it does something unexpected. After a FLISR operation, confirm where it isolated and what it picked up before you send a crew. DER means a de-energized feeder may not be dead, and reverse power can confuse regulators and protection. An unplanned remote operation you didn't issue is a cyber incident until proven otherwise: put the device in local or disable remote control, and report it.`,
    quiz: [
      { q: 'An AMI "last gasp" is:', options: ['A billing alert', 'An outage message sent as the meter loses power', 'A meter reboot', 'A voltage report'], answer: 1, why: 'Meters send a final message when power drops, which helps locate outages.' },
      { q: 'FLISR stands for:', options: ['Fast line isolation switch relay', 'Fault location, isolation and service restoration', 'Feeder load in service range', 'Field line inspection'], answer: 1, why: 'FLISR automatically finds, isolates and restores around a fault.' },
      { q: 'Anti-islanding requires inverters to:', options: ['Keep running when the utility is lost', 'Stop exporting when the utility is lost', 'Raise voltage', 'Charge batteries'], answer: 1, why: 'IEEE 1547 requires inverters to cease energizing an unintended island.' },
      { q: 'A recloser opens remotely and nobody issued the command. Treat it as:', options: ['A glitch', 'A possible cyber incident until proven otherwise', 'Normal', 'A relay test'], answer: 1, why: 'Secure the device locally, restore safely, and report it.', operator: true },
    ],
    drill: { scen: 'A', text: 'In Normal Operations, use AMI pings to verify restoration before you close incidents. FLISR, DER and cyber events are coming in Phase 2.' },
  },
];
