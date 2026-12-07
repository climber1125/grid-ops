// "Read more" for every module: worked examples, a field scenario, and common mistakes.
// Same markup as lessons: blank line = paragraph, "- " = bullet, **bold**, a lone **Heading** line = heading.
export const DEEP: Record<string, string> = {
  m01: `**Worked example: power on a feeder**
A 12.47 kV three-phase feeder carries 300 A at 0.95 power factor.
- kW = kV × A × 1.732 × PF = 12.47 × 300 × 1.732 × 0.95 ≈ 6,155 kW, about 6.2 MW.
- The same 300 A on a single-phase 7.2 kV tap (no 1.732) is only about 2 MW.

**Line-to-line vs line-to-ground**
A 12.47 kV system is 12.47 kV between phases and 7.2 kV from any phase to ground (12.47 ÷ 1.732). Single-phase transformers on a wye system are connected phase to neutral, so they see 7.2 kV.

**In the field**
A summer afternoon: air conditioners, pumps and shop loads all peak together. Feeder amps climb, voltage at the far end sags, and motors start pulling harder to make up for low voltage. That's why operators watch the end of the line, not just the substation.

**Common mistakes**
- Treating "kV" on a tag as line-to-ground when it's line-to-line, or the reverse.
- Forgetting that power factor below 1.0 means more amps for the same real power.
- Assuming a feeder's amp reading at 2 a.m. says anything about what it can carry at 5 p.m.`,

  m02: `**How the codes fit together**
- **NESC (IEEE C2):** written for utilities. Clearances above ground and buildings, strength of poles and guys, grounding, and work rules.
- **NEC (NFPA 70):** written for buildings. Everything past the service point: panels, branch circuits, generator transfer switches.
- **OSHA 1910.269 and 1926 Subpart V:** federal law on how the work is done. Approach distances, PPE, de-energizing, grounding, training.
- **Utility standards:** your own construction and switching manuals, which usually go further than the codes.

**Reading a one-line**
Breakers are squares, switches are a line with a gap, transformers are two circles, and normal-open points are marked N.O. Follow power from the source: substation transformer, bus, feeder breaker, out the backbone, through sectionalizing switches, to the tie with the next feeder.

**In the field**
A new subdivision is planned at the end of Feeder 3, already at 80% of rating. Planning has three choices: reconductor the backbone, move the normal-open point so Feeder 4 picks up part of 3, or build a new feeder. Operations cares because each one changes which switches you close in an emergency.

**Common mistakes**
- Switching from an old map. Always switch from the current one-line.
- Calling a code minimum the safe working practice. The codes are the floor, not the target.`,

  m03: `**What each device can and can't do**
- **Breaker:** makes and breaks load and fault current. Operated by relays.
- **Recloser:** makes and breaks load and fault current, and recloses on its own.
- **Sectionalizer:** counts upstream operations and opens dead. It can't break fault current.
- **Load-break switch:** makes and breaks load current. Not for faults.
- **Disconnect (air switch):** visible open point only. Open it with no load, or only with a loadbuster tool if your rules allow it.
- **Fuse cutout:** clears faults on a tap. Open under load only with a loadbuster.

**Regulators by the numbers**
32 steps of 5/8% each gives ±10%. If the source is at 118 V on a 120 V base and the regulator is on raise 8, output is about 118 × (1 + 8 × 0.00625) ≈ 124 V.

**Underground**
Riser poles carry overhead primary down into cable through terminations and arresters. Pad-mount transformers on a loop are fed from both ends with one open point, often at a load-break elbow. Always use the right hot stick, follow the elbow procedure, and confirm the elbow rating before operating under load.

**Common mistakes**
- Opening a disconnect under load. The arc can burn down the switch and hurt the operator.
- Bypassing a regulator off neutral.
- Operating an elbow on a cable with a known fault. Elbows aren't fault-rated.`,

  m04: `**Temporary vs permanent faults**
Most overhead faults are temporary: a limb blows into the line, an animal bridges a bushing, lightning flashes an insulator. Open the circuit for a moment and the arc goes out. That's why reclosing works: most of the time the first reclose holds.

**A typical reclose sequence**
1. Fault. The fast curve trips the breaker in a few cycles.
2. Open interval (about 0.5 to 2 seconds), then reclose.
3. Fault still there: trip on the delayed curve.
4. Longer open interval, then reclose.
5. Still there: trip and lock out.
A lockout means the fault is permanent, or something failed. Don't close it again without a patrol.

**Reading targets**
- Phase A, B or C targets show which phases saw fault current.
- Ground (N) target: the fault involved ground.
- Instantaneous (50) target: high current, usually close to the substation.
- Time (51) only: lower current, usually farther out.

**In the field**
CB-2110 locks out with phase B and ground instantaneous targets. That points to a phase-B-to-ground fault close to the station. Send the patrol to the first few miles of backbone first, not the far end.

**Common mistakes**
- Re-testing a locked-out feeder "just to see." Every close into a fault stresses equipment and can hurt anyone near it.
- Ignoring a ground-only target on a long feeder. It's often a wire down on the ground, a life-safety call.`,

  m05: `**Where surges come from**
- **Direct strikes:** rare on distribution, but they overwhelm almost anything.
- **Induced surges:** lightning nearby induces voltage on the line. The most common cause.
- **Switching surges:** capacitor switching and breaker operations. Smaller, but frequent.

**Worked example: protective margin**
A transformer has 95 kV BIL. Its arrester clamps at about 34 kV, and the lead adds about 6 kV, for 40 kV at the bushing.
- Margin = (95 − 40) ÷ 40 ≈ 138%. Plenty.
- With a 12-foot lead adding about 20 kV: (95 − 54) ÷ 54 ≈ 76%. Still OK, but the lead ate a third of the margin.

**Arrester failures**
A failed arrester often shorts to ground. Its disconnector blows and drops the ground lead, leaving a dangling tail under the arrester. A blown tap fuse with no other damage after a storm: look for that tail.

**Common mistakes**
- Long, looping ground leads.
- Installing a lower-MCOV arrester from a different system.
- Assuming a feeder that held through a storm has healthy arresters. Damage can show up later as repeated momentaries.`,

  m06: `**How a SCADA command flows**
1. You select the device on the screen.
2. The master station sends a select command to the RTU.
3. The RTU confirms the select (checkback).
4. You execute; the RTU operates the device.
5. The device's status contact changes and the RTU reports back.
6. The screen updates only when that status comes back, not when you click.

**Quality flags**
Good systems mark each point: good, stale (no update), manually entered, or alarm suppressed. A manually entered "open" is someone's claim, not a measurement.

**Telecom**
Fiber is fast and reliable. Licensed radio is common for reclosers and switches. Cellular is cheap but can drop in storms, exactly when you need it most. Know which devices go dark first when the towers lose power.

**In the field**
A recloser shows open on SCADA, but the RTU has been stale for 20 minutes. The crew says the line is dead. Before you issue a clearance, have the crew confirm the recloser's position by sight and test the line. The screen isn't proof.

**Common mistakes**
- Clicking execute twice because the screen didn't update fast enough.
- Trusting a manual override someone set last shift.
- Not knowing which devices are remote and which need a truck.`,

  m07: `**Service voltages you'll hear**
- **120/240 V single-phase:** homes and small shops.
- **208Y/120 V three-phase:** apartments, offices, light commercial.
- **480Y/277 V three-phase:** large commercial and industrial, lighting at 277 V.
- **120/240 V four-wire delta (high leg):** older shops. One leg reads about 208 V to neutral, so don't put 120 V loads on it.

**Motors and power factor**
Large motors draw lagging reactive current, which lowers power factor. Customers add capacitors to correct it, and the utility may bill for poor power factor. A capacitor left on with the motor off can push voltage high on a lightly loaded service.

**Generators and transfer switches**
A transfer switch makes sure the house is connected to either the utility or the generator, never both. A generator plugged into a dryer outlet through a "suicide cord" backfeeds the transformer, which steps 240 V up to primary voltage on the line.

**In the field**
Storm night, day two. A crew is about to work a de-energized tap and finds voltage on it. The source is a homeowner's portable generator two houses down, backfeeding through the pole transformer. That's why every crew tests and grounds.

**Common mistakes**
- Treating "lights dim when the AC starts" as a utility problem without checking the service conductor and connections.
- Missing a lost neutral. Half the house bright, half dim, and appliances failing is a hazard, not a complaint.`,

  m08: `**Worked example: voltage drop**
A feeder sends 124 V (on a 120 V base) out of the substation at peak. The far end reads 112 V, below the 114 V Range A minimum.
- Close a 600 kVAR capacitor bank near the far end: voltage there rises a few volts.
- Or move the regulator setpoint up and turn on line-drop compensation, so the regulator boosts more as load grows.

**How line-drop compensation works**
The regulator measures current and estimates the voltage drop out to a chosen point (the load center). It raises its own output to hold that point at target voltage, not the substation bus.

**Shift turnover checklist**
- Open incidents and their status.
- Active clearances and hold tags, with who holds them.
- Abnormal switches and temporary ties.
- Crews: where they are and what they're on.
- Weather and planned work for the next shift.
- Anything promised to a customer or another department.

**Common mistakes**
- Fixing low voltage at one customer by raising the whole feeder, which pushes the near end too high.
- Verbal-only turnovers. If it isn't written, the next shift doesn't know it.`,

  m09: `**Storm restoration in order**
1. **Assess:** count lockouts, wires down and critical facilities out.
2. **Make safe:** stand-by on every wire down; de-energize anything that hurts people.
3. **Substations and transmission feeds:** nothing downstream comes back until these do.
4. **Backbones:** the main line of each feeder, from the breaker out.
5. **Taps:** fused branches, biggest first.
6. **Services:** individual customers.

**Worked example: emergency transfer**
Feeder 21 is locked out at peak, carrying 280 A before the fault. Neighboring Feeder 22 is at 310 A with a 600 A emergency rating.
- Isolate the fault on 21 first.
- The section you'd pick up is about 150 A, and cold load could make it 250 A or more for the first half hour.
- 310 + 250 = 560 A, under 600 A, but tight. Pick it up in two blocks, and watch the end-of-line voltage on 22.

**In the field**
Ten lockouts, three wires down, a nursing home and a water plant out. Wires down get stand-by first. Then the water plant and nursing home, even if smaller feeders would restore more customers faster.

**Common mistakes**
- Closing ties before the fault is isolated.
- Losing track of temporary switching and leaving the system abnormal for weeks.`,

  m10: `**Why current kills**
Current through the body, not voltage, does the harm. A few milliamps is felt; around 10 to 20 mA a person may not be able to let go; around 50 to 100 mA through the chest can stop the heart. Distribution voltages push far more than that through a body.

**How fault current divides**
When a phase faults to a pole ground, current splits between the earth, the neutral, and anything else connected. The lower a path's resistance, the more current it takes. A person bridging two points at different voltages becomes one of those paths.

**Grounding in the substation**
A buried grid of copper ties every structure together so that during a fault, everything rises together. The fence is grounded to the grid so a person outside touching it isn't at a different voltage than their feet.

**In the field**
A truck boom contacts a primary line. The truck becomes energized, and the ground around it has a voltage gradient. Someone on the ground touching the truck takes the full touch potential. Stay off the truck, keep people back, and de-energize.

**Common mistakes**
- Thinking rubber tires insulate a truck. They don't.
- Treating a neutral as always safe. During a fault or a lost neutral it can carry voltage.`,

  m11: `**The four steps, in detail**
1. **Open:** every source into the section, including ties, generators and back-feeds you know about.
2. **Tag:** a hold tag on each open point, with the clearance number and holder.
3. **Test:** prove absence of voltage with a tester checked on a known live source first.
4. **Ground:** install grounds on every phase, at or near the work, to the same point.

**Equipotential zone**
Grounds placed so the worker stands in a zone where everything, structure, line and themselves, is at nearly the same voltage. Grounds placed far away can still leave a dangerous difference between the line and the worker if the line is re-energized.

**Step and touch potential**
Near a downed energized wire, voltage in the ground drops off with distance. A long stride spans more of that gradient than a short shuffle, which is why the field advice is to shuffle or hop out. A worker touching a grounded truck while standing on charged earth feels the difference between them.

**Common mistakes**
- Testing with a tester that wasn't checked on a live source.
- Grounding at the substation only, miles from the work.
- Removing grounds before everyone is clear.`,

  m12: `**What drives incident energy**
- **Fault current:** more current, more energy.
- **Clearing time:** energy grows roughly in proportion to time. A fault cleared in 6 cycles releases about a tenth of the energy of one cleared in 60.
- **Working distance:** energy falls off quickly as distance grows.
- **Arc gap and enclosure:** an arc inside a box focuses energy toward the opening.

**PPE in practice**
Arc-rated clothing has an ATPV or EBT rating in cal/cm². Layers add up. Wear arc-rated gear as the outer layer, with no meltable fabrics underneath. Face and hand protection count as much as the shirt.

**Labels**
A studied cabinet's label gives the incident energy or PPE category at a working distance, the arc flash boundary, and the shock approach boundaries. If the system changes, the study and the label must be updated.

**The control room's part**
- Apply hot-line tags (non-reclose) before energized work, and confirm them.
- If your utility uses a maintenance setting that speeds up tripping, turn it on when asked and off when released.
- Never remove either without the crew's release.

**Common mistakes**
- Using the label from another cabinet "of the same type."
- Wearing a non-arc-rated layer under arc-rated gear.`,

  m13: `**A good switching order**
- Each step names: device number, action, location, and who performs it.
- Steps are in the order they must happen.
- Isolation steps come before grounding; grounding before work.
- Restoration is a separate order, written before work starts.

**Three-way communication on the radio**
- **Control:** "Truck 233, switching order 1041, step 1: open switch S-2114 at Bell and Oak. Repeat."
- **Crew:** "233 repeating, step 1: open switch S-2114 at Bell and Oak."
- **Control:** "That's correct, 233. Perform."
- **Crew:** "233, step 1 complete, S-2114 is open, 14:32."

**Loop switching**
Closing a tie with both feeders energized makes a loop. Before closing, check that the two sides are in phase and close in voltage, and that the loop current won't overload anything. Then open the other point to break the loop.

**Clearances**
A clearance holder is one named person. Others work under their protection. Only that person can release it, and only after confirming everyone is clear and grounds are off.

**Common mistakes**
- "Same as last time" orders not checked against today's configuration.
- Repeating back from memory instead of from the order.
- Two crews working under one clearance without both being named.`,

  m14: `**After the storm, before the work**
- **Assess:** patrol, log every wire down, broken pole and damaged device.
- **Identify:** trace the line from a known point, read pole tags, and use phasing or identification tools where circuits share poles.
- **Isolate:** open and tag every source, including laterals that could be back-fed.
- **Test and ground:** at every work location.

**Hazards that show up after storms**
- Wires down that are still energized, or that get energized when someone closes a switch elsewhere.
- Back-feed from generators and solar with failed protection.
- Crossed circuits: a fallen tree puts one feeder's conductor on another.
- Weakened poles and stored energy in tangled conductors and guys.
- Water hiding a wire down; slick, unstable ground.

**Working with mutual aid**
Brief visiting crews on your system's voltages, grounding practices, device numbering and radio procedures. Give them a guide crew where possible. Read every switching step slowly and don't rush repeat-backs.

**Common mistakes**
- Re-energizing a feeder to "see what's left" with crews still patrolling.
- Assuming a quiet line is a dead line.`,

  m15: `**How an overcurrent relay decides**
A 51 time-overcurrent relay has a pickup (the current it starts timing at) and a curve (how fast it trips at higher current). Twice pickup might trip in a few seconds; ten times pickup in a fraction of a second. A 50 instantaneous element trips with no intended delay above its setting.

**Ground relays**
On a grounded-wye system, balanced load puts little current in the neutral. A 51N ground relay can be set much more sensitively than the phase relays, so it catches ground faults that don't draw much current.

**Microprocessor relay event reports**
After a trip, the relay stores the fault current on each phase, which elements picked up, the trip time, and often an estimated distance to fault. Protection engineering can download these to tell you where to look and whether the relay did what it should.

**Station DC**
The station battery powers trip coils, close circuits and relays. "DC ground" alarms mean a path from the DC system to ground: one is tolerable for a while, a second can trip or block breakers unpredictably.

**Common mistakes**
- Treating "relay fail" as a maintenance item for tomorrow.
- Assuming a feeder that didn't trip had no fault, when its relay may have been out of service.`,

  m16: `**Why lockout relays exist**
Some faults should never be re-energized automatically: transformer internal faults, bus faults and breaker failures. An 86 trips every breaker needed to isolate the zone and then holds them open until someone resets it by hand, so nobody can close into the damage by mistake.

**Typical 86 operations**
- **Transformer differential (87T) or sudden pressure:** possible internal transformer fault.
- **Bus differential (87B):** fault on the substation bus.
- **Breaker failure (50BF):** a breaker didn't clear a fault, so its neighbors tripped.

**What to do**
1. Log the alarms and targets.
2. Pick up affected feeders from other stations through ties, if you can.
3. Get a qualified person to the station to inspect.
4. Protection engineering reviews the event before anyone resets the 86.

**Common mistakes**
- Resetting the 86 remotely to restore customers faster.
- Restoring a transformer after a sudden-pressure trip without oil testing.`,

  m17: `**Time-current curves**
Every protective device has a curve: how long it takes to operate at a given current. Coordination means the curves of devices in series never cross in the range of fault current that can flow at that point. The downstream device must always be faster.

**Fuse saving vs fuse blowing, side by side**
- **Fuse saving:** recloser fast shot trips first, so temporary faults on taps clear with no blown fuse. The whole feeder sees a blink.
- **Fuse blowing:** recloser waits, the tap fuse blows for any tap fault, and the rest of the feeder doesn't blink.
Utilities choose based on whether customers mind blinks (sensitive loads) more than longer tap outages.

**Sectionalizers**
A sectionalizer downstream of a recloser counts how many times the recloser interrupted fault current. After a set count (say 2), it opens during the next dead interval. The recloser then recloses successfully on the rest of the feeder.

**In the field**
A fault on a fused tap far down the feeder. The tap fuse should blow. Instead the substation breaker trips and locks out. Either the fuse was oversized, or the fault current at that point was high enough that the breaker's instantaneous was faster than the fuse. Report it.

**Common mistakes**
- Replacing a blown fuse with a bigger one "so it holds."
- Forgetting that cold load after a long outage looks like overcurrent to the relays.`,

  m18: `**Why frequency matters**
Generation and load must balance every second. If a big generator trips, load exceeds supply and frequency falls below 60 Hz. If it falls far enough, generators trip to protect themselves and the system can collapse. Shedding load fast stops the fall.

**UFLS steps**
UFLS is set in steps: for example, a block of load at 59.3 Hz, another at 59.0 Hz, another at 58.7 Hz. Each step drops a percentage of the system's load automatically, in fractions of a second.

**Manual load shed**
During an energy emergency, the transmission operator tells you how many MW to shed and when. You:
1. Shed the pre-planned blocks, avoiding critical loads.
2. Log each feeder, time and MW.
3. Rotate blocks (often every 30 to 60 minutes) so no area stays out too long.
4. Restore only when released.

**Common mistakes**
- Restoring shed load on your own because customers are calling.
- Putting critical facilities on shed blocks because nobody updated the list.`,

  m19: `**Inside a breaker**
- **Interrupting medium:** vacuum bottles (most distribution breakers today), SF6 gas, or oil on older units.
- **Mechanism:** a spring charged by a motor stores the energy to close; trip uses a separate spring or stored energy.
- **Controls:** trip and close coils on station DC, plus position switches that tell SCADA open or closed.

**Ratings**
- **Continuous current:** what it can carry all day.
- **Interrupting rating:** the most fault current it can clear safely.
- **Close-and-latch rating:** the fault current it can close into and hold.

**Maintenance signals**
Operation counters, contact wear, slow trip times found in testing, low gas pressure, and spring-charge alarms all point to a breaker that may not do its job next time.

**Closing a feeder breaker after a lockout**
1. Patrol found and isolated the fault, or confirmed nothing found.
2. No clearances or tags in the zone.
3. Consider cold load: sectionalize if the outage was long.
4. Close once. If it trips, don't repeat. Patrol further.

**Common mistakes**
- Repeated test closes into a permanent fault.
- Ignoring a low SF6 alarm until after the next fault.`,

  m20: `**Worked example: reliability indices**
A utility serves 10,000 customers. In a year it has three sustained outages:
- 2,000 customers out for 90 minutes = 180,000 customer-minutes.
- 500 customers out for 240 minutes = 120,000 customer-minutes.
- 1,500 customers out for 60 minutes = 90,000 customer-minutes.
Totals: 4,000 customers interrupted, 390,000 customer-minutes.
- SAIFI = 4,000 ÷ 10,000 = 0.40 interruptions per customer.
- SAIDI = 390,000 ÷ 10,000 = 39 minutes per customer.
- CAIDI = 39 ÷ 0.40 = 97.5 minutes per interruption.

**How operators move these numbers**
Isolating a fault and restoring the unfaulted sections in 10 minutes instead of 60 cuts customer-minutes sharply even if the repair takes hours. That's why switching to restore matters more than how fast the repair is.

**Networks**
In a spot network, a building is fed by two or more transformers from different feeders, tied together on the secondary through network protectors. Lose a feeder and its protectors open on reverse power; the building never notices. Grid networks do the same across a whole downtown.

**Common mistakes**
- Counting a 4-minute outage as sustained (IEEE 1366 calls it momentary).
- Clearing a network feeder without opening its protectors.`,

  m21: `**Sags, swells and flicker**
- **Sag:** voltage drops briefly, usually from a fault on a nearby feeder clearing. Computers and drives may trip.
- **Swell:** voltage rises briefly, often on the unfaulted phases during a ground fault.
- **Flicker:** repeated dips you can see in lights. Welders, rock crushers and frequent motor starts are common causes.

**Transformer bank connections**
- **Grounded wye–grounded wye:** the common choice on four-wire systems.
- **Delta–delta:** no neutral on the primary; often older industrial services.
- **Open delta:** two transformers do the job of three, at 57.7% of a full bank's capacity (86.6% of the two units' combined rating).
- **Grounded wye primary–delta secondary:** acts as a ground source and can feed faults; avoided on four-wire distribution.

**Ferroresonance, step by step**
Cable has capacitance. A lightly loaded transformer is an inductor. When one or two phases of a three-phase bank are energized through cable, the capacitance and inductance can resonate, driving voltage several times normal. Signs: loud humming, failed arresters, damaged transformers. Prevention: switch all three phases together, switch at the transformer, or keep load on it.

**Common mistakes**
- Fusing a three-phase URD transformer with single-phase cutouts and opening them one at a time.
- Chasing flicker at the substation when the cause is one customer's equipment.`,

  m22: `**A maintenance program**
- **Time-based:** test every breaker every few years, check batteries monthly, inspect lines on a cycle.
- **Condition-based:** maintain when tests or sensors show wear.
- **Reliability-centered:** spend the most on the equipment whose failure costs the most.

**Substation inspection walk-down**
- Transformer oil level, temperature, gas, leaks, fans.
- Breaker counters, gas pressure, spring-charge indicators.
- Battery voltage, electrolyte, connections.
- Regulators: position indicators, counters.
- Yard: fence, gates, grounds, signage, animal guards.

**Line inspection**
Pole rot and cracks, crossarms, insulators, guy tension, hardware, tree clearance, and hot spots by infrared.

**Planned outage checklist**
1. Work request with scope and dates.
2. Switching order written and peer-checked.
3. Customer and critical-facility notices.
4. Morning-of check against current configuration.
5. Clearance issued, work done, clearance released, restore order run.

**Common mistakes**
- Writing the switching order the morning of the work.
- Not updating maps and records after the work changes the system.`,

  m23: `**AMI in operations**
Smart meters send a "last gasp" message as they lose power, so outages show up before anyone calls. After restoration, a ping tells you which meters are back, so you can find nested outages, a blown service fuse on a feeder you thought was fully restored.

**FLISR in a few seconds**
1. A fault trips a recloser on the feeder.
2. Automated switches on either side report fault current.
3. The system identifies the faulted section between them.
4. It opens switches around that section.
5. It closes ties to restore the unfaulted sections from other feeders.
6. The operator reviews and sends a crew to the faulted section only.

**DER and the operator**
Solar and batteries can backfeed, change the direction of power flow, confuse regulators and protection set for one-way flow, and keep a de-energized line alive if anti-islanding fails. Verify every clearance with test and ground, no matter what the screen shows.

**Cybersecurity basics**
- Unique logins and multi-factor authentication for control systems.
- Least privilege: people get only the controls they need.
- Log and review remote operations.
- An unexpected operation: secure the device, restore safely, report.

**Common mistakes**
- Trusting automation without checking what it did.
- Sharing a single login across the control room.`,
};

export const GLOSSARY: [string, string][] = [
  ['ADMS', 'Advanced distribution management system: SCADA, OMS, DMS and DERMS on one platform.'],
  ['AMI', 'Advanced metering infrastructure: smart meters with two-way communication.'],
  ['Anti-islanding', 'Inverter protection that stops exporting when the utility source is lost (IEEE 1547).'],
  ['Arc flash boundary', 'Distance where incident energy falls to 1.2 cal/cm².'],
  ['Backfeed', 'Power flowing into a line from an unexpected source, such as a generator or solar.'],
  ['BES', 'Bulk electric system: the high-voltage grid covered by NERC standards.'],
  ['BIL', 'Basic insulation level: impulse voltage insulation is built to withstand.'],
  ['CAIDI', 'Average restoration time per interruption (SAIDI ÷ SAIFI).'],
  ['Clearance', 'Protection given to a named person on a section bounded by open, tagged points.'],
  ['Cold load pickup', 'High current when restoring after a long outage because load diversity is lost.'],
  ['Coordination', 'Setting devices so the one nearest the fault operates first.'],
  ['CT', 'Current transformer: scales current down for relays and meters (about 5 A).'],
  ['DER', 'Distributed energy resources: solar, batteries and generators on distribution.'],
  ['Equipotential zone', 'Work area grounded so everything a worker touches is at the same voltage.'],
  ['Ferroresonance', 'Resonance between cable capacitance and a lightly loaded transformer, causing overvoltage.'],
  ['FLISR', 'Fault location, isolation and service restoration, done automatically.'],
  ['Fuse blowing', 'Recloser waits so the tap fuse clears faults; fewer blinks for everyone else.'],
  ['Fuse saving', 'Recloser fast trip clears temporary faults before the tap fuse melts.'],
  ['GPR', 'Ground potential rise: earth voltage near where fault current enters the ground.'],
  ['Hold tag', 'Tag on a device meaning it must not be operated.'],
  ['Hot-line tag', 'Non-reclose setting applied during energized work.'],
  ['Incident energy', 'Heat energy at a working distance from an arc, in cal/cm².'],
  ['Line-drop compensation', 'Regulator setting that holds voltage at the load center.'],
  ['Load-break elbow', 'Underground connector rated to make and break load with a hot stick.'],
  ['Lockout', 'A breaker or recloser that tripped through its full sequence and stays open.'],
  ['MAIFI', 'Momentary interruptions per customer.'],
  ['MCOV', 'Maximum continuous operating voltage of an arrester.'],
  ['NEC', 'National Electrical Code: wiring on the customer side.'],
  ['NESC', 'National Electrical Safety Code: utility lines, clearances and work rules.'],
  ['Network protector', 'Secondary breaker in a network that opens on reverse power.'],
  ['Normal-open point', 'Switch kept open in normal service, usually a tie between feeders.'],
  ['OMS', 'Outage management system: groups calls into incidents and predicts devices.'],
  ['One-line diagram', 'Drawing of how equipment is connected, each circuit as a single line.'],
  ['PT', 'Potential transformer: scales voltage down for relays and meters (about 120 V).'],
  ['RAS', 'Remedial action scheme: automatic action to protect the wider grid.'],
  ['Recloser', 'Self-contained breaker that recloses automatically.'],
  ['Regulator', 'Device that raises or lowers voltage in small steps (32 steps, ±10%).'],
  ['Repeat-back', 'The crew reading a switching step back word for word before performing it.'],
  ['RTU', 'Remote terminal unit: collects field data and carries out SCADA commands.'],
  ['SAIDI', 'Average outage minutes per customer.'],
  ['SAIFI', 'Average sustained interruptions per customer.'],
  ['SCADA', 'Supervisory control and data acquisition.'],
  ['Sectionalizer', 'Device that counts recloser operations and opens dead; can\'t break fault current.'],
  ['Select-before-operate', 'SCADA control that confirms the device before the command executes.'],
  ['Stale data', 'A SCADA value no longer updating; treat as unknown.'],
  ['Step potential', 'Voltage between a person\'s feet across a ground gradient.'],
  ['Sustained interruption', 'An outage longer than 5 minutes (IEEE 1366).'],
  ['Touch potential', 'Voltage between a person\'s hand and feet.'],
  ['UFLS', 'Underfrequency load shedding.'],
];
