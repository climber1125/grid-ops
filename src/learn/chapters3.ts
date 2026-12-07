// Textbook chapters, modules 15–23 (protection and advanced distribution).
export const CH3: Record<string, string> = {
  m15: `**What a relay does**
A protective relay watches the power system through instrument transformers and decides, in milliseconds, whether something is wrong. If it is, the relay closes a contact that energizes the trip coil of a breaker. A good relay is **sensitive** enough to see every fault in its zone, **selective** enough to ignore faults outside it, **fast** enough to limit damage, and **reliable**: it operates when it should and only then.

**Relay inputs**
- **Current** from CTs, typically 5 A secondary at rated primary current.
- **Voltage** from PTs or CCVTs, typically about 120 V secondary.
- **Status** from breaker auxiliary contacts (52a and 52b), switch positions and other devices.
- **DC power** from the station battery, which runs the relay and the trip circuit.

**Categories of relays**
- **Overcurrent (50 and 51):** the workhorse of distribution. The 51 time-overcurrent element trips after a delay that gets shorter as current gets higher, following an inverse curve. The 50 instantaneous element trips with no intentional delay above its setting.
- **Ground overcurrent (50N, 51N):** looks at the residual current, the sum of the three phases, which is near zero under balanced load. It can be set much more sensitively than phase elements.
- **Directional (67):** trips only for faults in one direction. Used where power can flow both ways, such as on loops and with distributed generation.
- **Distance (21):** measures impedance to the fault. Common on transmission.
- **Differential (87):** compares current entering and leaving a zone, such as a transformer or bus. If they don't match, the fault is inside. Very fast and very selective.
- **Voltage (27 under, 59 over)** and **frequency (81):** used for load shedding, generator protection and DER interconnection.

**Time-current curves**
A 51 relay has a **pickup** (the current at which it starts timing) and a **curve** (moderately, very or extremely inverse) with a **time dial** that shifts the curve up or down. At twice pickup it might take several seconds; at ten times pickup, a fraction of a second. Engineers choose curves so relays coordinate with fuses and reclosers downstream.

**Electromechanical and microprocessor relays**
Electromechanical relays use induction discs, springs and magnets. They're reliable but each does one job, and they keep no records. Microprocessor relays combine many functions (overcurrent, reclosing, metering, breaker failure, event recording) in one box and communicate with SCADA.

After a trip, a microprocessor relay stores an **event report**: current and voltage on each phase before and during the fault, which elements picked up, timing, and often an estimated **distance to fault**. Protection engineers download it to confirm the relay worked correctly and help find the fault.

**Station DC**
The station battery is the heart of protection. Relays, trip coils and close coils all run on it. Alarms that matter:
- **DC ground:** an unintended path from the DC system to ground. One ground may not cause a problem; a second can cause false trips or block real ones.
- **Charger fail** and **low voltage:** the battery will run down.
- **Relay fail** or **self-test fail:** the relay may not trip.

Any of these can turn the next fault into a backup trip that takes out far more of the system. Treat them as urgent.

**For operators**
You don't set relays, but you read their outputs: targets, alarms, SCADA indications and event summaries. Understanding what each element means tells you where a fault probably is and whether the protection did what it should.`,

  m16: `**Relays that don't detect faults**
Not every relay in a substation measures current or voltage. **Auxiliary relays** take the output of protective relays and extend it: multiplying contacts, adding time delays, latching, and interlocking. They make protection schemes work as a system.

**Lockout relay (86)**
The **86 lockout relay** is the most important auxiliary relay to understand. When a protective relay such as a transformer differential (87T) or bus differential (87B) operates, it energizes the 86. The 86:
- Trips every breaker needed to isolate the faulted zone.
- Blocks those breakers from closing, by local or remote command or by automatic reclosing.
- **Latches** in the tripped position until someone resets it by hand at the relay panel.

The reason is simple. Faults inside transformers, buses and switchgear are almost never temporary, and re-energizing them can cause catastrophic failure, fire or explosion. The 86 forces a human to look before anything closes.

**Trip relays (94)** repeat a trip signal to several breakers at once.

**Reclosing relay (79)** controls automatic reclosing on feeders: how many shots, how long between them, and when to lock out. It can be blocked (non-reclose) for hot-line work.

**Timers (2, 62)** add delays for sequencing, such as waiting for a motor-operated switch to finish before the next step.

**Breaker failure (50BF)** watches whether a breaker actually cleared after it was told to trip. If current keeps flowing past a short delay, it trips the surrounding breakers, usually through an 86.

**Interlocks** prevent unsafe operations, such as closing a breaker while its disconnect is open, or closing a ground switch on an energized bus.

**What an 86 operation means**
An 86 trip is serious. It usually means:
- An internal transformer fault (differential or sudden pressure).
- A bus fault.
- A breaker that failed to clear a fault.

**What to do when an 86 operates**
1. Log every alarm, target and breaker position.
2. Notify supervision and protection engineering.
3. Restore customers from other sources where possible: pick up affected feeders through ties from neighboring substations, within their capacity.
4. Send qualified personnel to inspect the station: look, listen, smell; check the transformer for gas, oil leaks and pressure-relief operation.
5. Do not reset the 86 or re-energize until inspection and engineering review say it's safe. A transformer may need oil and gas testing first.

**Common mistakes**
- Resetting an 86 remotely or by habit to restore load faster.
- Assuming a differential trip was a "false" operation without evidence.
- Forgetting that an 86 blocks closing: crews trying to close a breaker locally will find it won't, and that's by design.`,

  m17: `**Fault current along a feeder**
Fault current depends on the total impedance between the source and the fault. Close to the substation, impedance is low and fault current is high, often several thousand amps or more. Farther out, the conductor adds impedance and fault current drops. At the end of a long rural feeder, a ground fault may draw only a few hundred amps, not much more than load. Protection must see the smallest fault at the end of its zone and survive the largest one at its location.

**Time-current coordination**
Each protective device has a characteristic: fuses have minimum-melt and total-clearing curves; reclosers and relays have fast and delayed curves. Coordination means arranging them so that for any fault, the nearest upstream device operates first and the others wait. On a time-current plot, the downstream device's curve must stay below (faster than) the upstream device's curve across the range of fault current at that point, with a safety margin.

**Fuse saving**
In a **fuse-saving** scheme, the recloser's fast curve is set faster than the tap fuses. For a fault on a tap, the recloser trips first on its fast shot, before the fuse melts. If the fault was temporary, the recloser recloses and everyone is back with only a blink. If the fault is still there, the recloser switches to its delayed curve, the fuse melts first, and only that tap stays out.

Benefit: fewer blown fuses and truck rolls for temporary faults. Cost: every customer on the feeder sees a momentary interruption for every tap fault.

**Fuse blowing**
In a **fuse-blowing** (or trip-saving) scheme, the recloser waits and lets the tap fuse clear every tap fault. Only customers on that tap lose power, but they lose it for every fault, temporary or not, until a crew replaces the fuse.

Utilities with many sensitive customers (computers, manufacturing) often choose fuse blowing to reduce momentaries; others choose fuse saving to reduce sustained outages. Some switch schemes seasonally or during storms.

**Sectionalizers**
A sectionalizer sits downstream of a recloser. It doesn't interrupt fault current. It counts how many times the recloser interrupts fault current that also passed through the sectionalizer. After a set count, typically two or three, it opens during the next dead interval while the line is de-energized. The recloser then recloses successfully, restoring everyone upstream of the sectionalizer.

**Backup protection**
Every fault should have a backup. If a fuse fails to clear, the recloser or breaker clears it after its delay, putting more customers out. If a breaker fails to trip, breaker-failure protection or upstream relays clear it. Backup operations are a sign something didn't work and should be investigated.

**Miscoordination**
When the wrong device operates (the breaker for a tap fault, or a recloser for a fault beyond a downstream recloser), something is out of coordination: a fuse replaced with the wrong size, settings changed, load growth, or a device that failed. Report it to protection engineering.

**Cold load and inrush**
Restoring after a long outage looks like an overload to relays: high current that lasts. Transformer inrush on energization looks like a short burst of fault current. Relays may have cold load pickup or inrush restraint features to avoid tripping on these. Sectionalizing the pickup is the operator's tool.

**In Sparks Command**
Watch which device operates for each fault: a lateral fuse, a recloser, or the substation breaker. Compare the customers affected. That's coordination in action.`,

  m18: `**Keeping the whole grid alive**
The interconnected grid must keep generation and load in balance every second. When they fall out of balance (a large generator trips, a major transmission line opens, a heat wave pushes demand past supply), frequency and voltage start to move. If nothing is done, generators protect themselves by tripping, which makes the imbalance worse, and the system can collapse into a blackout.

**Remedial action schemes**
A **remedial action scheme (RAS)**, sometimes called a special protection system, is an automatic scheme designed to detect a specific system condition and take predetermined action to keep the grid stable: tripping generators, shedding load, opening lines or switching capacitors. Unlike normal protection, which isolates a faulted element, a RAS protects the system as a whole. NERC standards govern RAS design, review and testing on the bulk electric system.

**Underfrequency load shedding (UFLS)**
If generation suddenly falls short of load, frequency drops below 60 Hz. **UFLS** relays (device 81U) at distribution substations trip feeders in steps as frequency falls through set thresholds. For example, a first block at 59.3 Hz, a second at 59.0 Hz, a third at 58.7 Hz, each shedding a percentage of total load. Regional reliability organizations set the required amounts and thresholds. UFLS acts in fractions of a second, faster than any person could.

**Undervoltage load shedding (UVLS)**
In some areas, heavy load and weak transmission can lead to voltage collapse. **UVLS** relays (27) shed load when voltage stays low for a set time, giving the system room to recover.

**Manual load shed**
During an energy emergency, when the transmission operator or reliability coordinator can't balance the system by other means, they direct distribution operators to shed a specific amount of load, in MW, by a set time. Distribution utilities keep a **load shed plan**: pre-identified blocks of feeders, each with an approximate MW value, that can be opened quickly.

Good practice:
- Shed exactly what's directed, quickly.
- Keep critical facilities (hospitals, 911, water and wastewater, emergency services) off shed blocks where the system allows.
- **Rotate** blocks, typically every 30 to 60 minutes, so no area stays out too long, while keeping the total shed amount.
- Log every operation with time and MW.
- Restore only when the transmission operator releases load, and in the amounts and order directed.

**Restoring after UFLS**
After UFLS operates, frequency may recover quickly. Don't restore shed feeders on your own. Picking up load before generation has recovered can drive frequency down again and trigger more shedding or a wider collapse. Wait for the transmission operator's direction.

**Critical load lists**
The load shed plan is only as good as its critical-load list. Hospitals open, water plants expand, and feeders get reconfigured. Review the list regularly, and check it before every high-risk season.`,

  m19: `**What a circuit breaker does**
A circuit breaker carries load current continuously, interrupts load current on command, and interrupts fault current automatically when its relays tell it to. It can also close into a fault and hold until it trips again. No other switching device does all of that.

**How breakers interrupt current**
When contacts part under load, an arc forms between them. The breaker's job is to extinguish that arc, usually at a current zero (alternating current passes through zero 120 times a second), and keep it from re-striking.
- **Vacuum breakers:** contacts separate inside a sealed vacuum bottle. With nothing to ionize, the arc dies at the first current zero. Most modern distribution breakers and reclosers use vacuum.
- **SF6 breakers:** sulfur hexafluoride gas absorbs electrons and cools the arc. Common at higher voltages. Low gas pressure alarms matter because the breaker may not interrupt safely.
- **Oil breakers:** contacts in oil, which cools and quenches the arc. Still found in older stations.

**Operating mechanisms**
Most breakers use a **spring mechanism**: a motor charges a closing spring, which releases to close the breaker, while a trip spring is charged in the process. A "spring not charged" alarm means the breaker can't close. Larger breakers may use pneumatic or hydraulic mechanisms. **Trip and close coils** are energized by station DC.

**Ratings**
- **Continuous current:** what it can carry indefinitely.
- **Interrupting rating:** the maximum fault current it can clear. Exceeding it can cause the breaker to fail violently.
- **Close-and-latch rating:** the fault current it can close into and hold.
- **Voltage and BIL.**

**Maintenance**
Breakers wear with every operation, especially fault interruptions. Utilities track operation counts and fault duty, test trip times, measure contact resistance, check gas or oil, and inspect mechanisms. A breaker with slow trip times, high contact resistance or low gas is a breaker that may fail when it's needed.

**Operating breakers**
- **Opening** a breaker de-energizes everything downstream. Know who and what is on it: critical facilities, crews, customers on life support.
- **Closing** a breaker energizes everything downstream. Before closing, confirm: the fault is isolated (or a patrol found nothing); no clearance or hold tag is in the zone; and the load can be picked up without tripping on cold load.
- **Test once.** If a breaker trips again after one close following a patrol, stop and patrol further. Repeated closes into a permanent fault damage the breaker, the line and the transformer, and endanger anyone nearby.

**Racking and isolation**
For maintenance, metal-clad breakers are **racked out** to a disconnected position, giving a visible break. Racking is a high-hazard task for arc flash; many utilities use remote racking devices.

**Alarms to act on**
- **Trip circuit fail:** the breaker may not trip on a fault.
- **Spring not charged:** the breaker may not close or reclose.
- **Low gas pressure (SF6)** or **low oil:** interrupting ability is reduced.
- **Breaker failure operation:** the breaker didn't clear; neighbors tripped.`,

  m20: `**Measuring reliability**
Customers judge a utility by how often the lights go out and for how long. IEEE Standard 1366 defines the indices utilities use to measure that.

- **SAIFI (System Average Interruption Frequency Index):** total customers interrupted by sustained outages ÷ total customers served. On average, how many times was each customer out?
- **SAIDI (System Average Interruption Duration Index):** total customer-minutes of sustained interruption ÷ total customers served. On average, how many minutes was each customer out?
- **CAIDI (Customer Average Interruption Duration Index):** SAIDI ÷ SAIFI. When customers were out, how long did it take to restore them?
- **MAIFI (Momentary Average Interruption Frequency Index):** momentary interruptions per customer.

IEEE 1366 defines a **sustained** interruption as one lasting more than five minutes; shorter ones are **momentary**. It also defines **major event days**, statistically unusual days such as big storms, that are reported separately so normal performance can be tracked.

**Improving reliability**
Reliability improves by preventing outages, reducing how many customers each outage affects, and restoring faster.
- **Prevention:** vegetation management, animal guards, lightning protection, pole and equipment replacement, covered conductor, undergrounding.
- **Fewer customers per outage:** more sectionalizing devices, fused taps, reclosers on long feeders.
- **Faster restoration:** better outage detection (AMI), fault location, and especially **automatic restoration schemes** that isolate a faulted section and restore the rest from another source in seconds or minutes.

Operators move these numbers every day. Isolating a fault and picking up the unfaulted sections from a neighbor in ten minutes instead of an hour cuts customer-minutes dramatically, even if the repair takes all afternoon.

**Telecommunications and reliability**
Automation depends on communication. Reclosers and switches that report faults and accept remote commands let operators, and automated schemes, act in seconds. Fiber, private radio and cellular networks each have strengths and weaknesses, and reliable automation needs reliable telecom with backup power.

**Spot and grid networks**
Where an outage is unacceptable (downtown business districts, hospitals, big office buildings), utilities use **secondary networks**.

A **spot network** serves one building from two or more network transformers, each fed by a different primary feeder. Their secondaries are tied together through **network protectors**: low-voltage breakers with relays that close when power flows into the network and **open on reverse power**, when power would flow back from the network into a faulted or de-energized primary feeder.

A **grid network** does the same across many city blocks: a mesh of secondary cables fed by many network transformers from several primary feeders.

When a primary feeder faults, its breaker trips, and all the network protectors on that feeder open on reverse power. The remaining feeders carry the load, and customers never notice.

**Network safety**
A network primary feeder is not de-energized just because its substation breaker is open. The network can backfeed it through any network protector that didn't open. Before clearing a network feeder for work, confirm every network protector on it is open and tagged. Network protectors that fail to open are a known hazard.`,

  m21: `**What power quality means**
Power quality is about how closely the voltage customers receive matches the ideal: the right magnitude, a clean 60 Hz sine wave, balanced between phases, with no interruptions. Modern electronics, drives and sensitive processes notice problems that older loads never did.

**Common power quality issues**
- **Voltage sags (dips):** short drops in voltage, typically lasting a few cycles to a second, usually caused by a fault elsewhere on the system being cleared. Computers, drives and contactors may drop out.
- **Swells:** short rises in voltage, often on unfaulted phases during a ground fault.
- **Interruptions:** momentary (recloser operations) and sustained.
- **Flicker:** rapid, repeated small voltage changes visible as flickering lights. Arc furnaces, welders, rock crushers and frequent motor starts are common sources.
- **Harmonics:** distortion of the sine wave by non-linear loads such as drives, rectifiers, LED drivers and computers. Harmonics heat transformers and neutrals and can interfere with controls.
- **Unbalance:** unequal voltages between phases, often from unevenly distributed single-phase load or an open phase, which overheats three-phase motors.
- **Transients:** very short spikes from lightning or capacitor switching.

**Reduced motor starting**
Starting a large motor across the line draws five to seven times running current and can cause a noticeable sag. Methods to reduce it:
- **Wye-delta starters:** start the motor in wye (about one-third of the starting current), then switch to delta.
- **Autotransformer starters:** start at reduced voltage through taps.
- **Soft starters:** ramp voltage up with power electronics.
- **Variable-frequency drives (VFDs):** start at low frequency and voltage, drawing little more than running current.

**Transformer bank connections**
Three-phase loads are served by banks of single-phase transformers or by three-phase units in several connections:
- **Grounded wye–grounded wye:** standard on four-wire multi-grounded systems; supplies 208Y/120 V or 480Y/277 V.
- **Delta–delta:** no neutral on the primary; supplies 240 V delta, sometimes with a high leg.
- **Open delta:** two transformers serving a three-phase load. Capacity is 57.7 percent of a full three-transformer bank of the same units (86.6 percent of the two units' combined kVA). Common where three-phase load is light.
- **Grounded wye primary to delta secondary:** creates a ground source that can feed faults and circulate current; generally avoided on four-wire distribution. Floating (ungrounded) wye–delta is used instead.

Mistakes in bank connections show up as wrong voltages, phase rotation problems, overheated units, or banks that backfeed during single-phasing.

**Ferroresonance**
Ferroresonance is an oscillation between the capacitance of cable (or long lines) and the magnetizing inductance of a lightly loaded transformer. It happens when a three-phase transformer is energized or de-energized one or two phases at a time through cable, for example by single-phase cutouts or elbows at the riser pole, especially with ungrounded primary connections. Voltages several times normal can result. Signs include loud, irregular humming, failed arresters, damaged transformers and burned-out customer equipment.

Prevention:
- Use three-phase gang-operated switching for cable-fed three-phase transformers.
- Switch at the transformer rather than at the far end of the cable.
- Keep some load on the transformer when switching.
- Use grounded-wye primary connections where appropriate.

**Radio and television interference**
Loose hardware, cracked insulators, failing arresters and small arcs on lines generate radio-frequency noise that customers notice on AM radio and other receivers. Crews use RF locators to find the source. RF noise often points to a component that will fail later.

**Handling power quality complaints**
Collect details: when it happens, how long, what equipment is affected, whether neighbors notice. Check for recent operations, capacitor switching, or a nearby customer's large motor or welder. Many complaints are on the customer's side, but some reveal real system problems such as a loose connection or open phase.`,

  m22: `**Why maintain**
Equipment fails. Planned maintenance aims to find and fix problems before they cause outages or injuries, at a time chosen by the utility rather than by the weather.

**Approaches to maintenance**
- **Time-based:** maintain on a fixed schedule, such as test breakers every few years or inspect poles every ten.
- **Condition-based:** maintain when inspections, tests or monitoring show the equipment needs it.
- **Reliability-centered:** focus effort on equipment whose failure would cost the most in customers, safety or money.
Most utilities blend all three.

**Test equipment**
- **Relay test sets** inject current and voltage to prove relays operate at their settings.
- **Breaker analyzers** time contact movement and measure contact resistance.
- **Insulation resistance testers** check cable and equipment insulation.
- **Transformer turns-ratio and oil testers**, including dissolved gas analysis, find internal problems early.
- **Infrared cameras** find hot connections and overloaded equipment.
- **Power quality meters** record voltage, current and disturbances.
- **Phasing sets and voltage detectors** confirm phase relationships and absence of voltage.

**Substation inspections**
A regular walk-through of the distribution switchyard looks at:
- **Transformers:** oil level and temperature, pressure-relief devices, leaks, fan and pump operation, gas detector readings, bushings.
- **Breakers and reclosers:** operation counters, gas pressure or oil level, spring-charge indicators, heaters.
- **Regulators:** position indicators, operation counters, control settings.
- **Station battery and charger:** voltage, electrolyte, connections, ground alarms.
- **Structures, bus and switches:** damaged insulators, hot spots, animal intrusion.
- **Yard:** fence and gates locked and intact, grounding visible and intact, signage, vegetation, drainage.
Inspectors also use their senses: unusual sounds, smells or vibration are often the first sign of a problem.

**Facility inspections (line equipment)**
Distribution lines are patrolled on a cycle:
- **Poles:** decay at the groundline, woodpecker damage, cracks, leaning.
- **Crossarms and hardware:** splits, loose bolts.
- **Insulators:** cracks, flashover marks, contamination.
- **Conductors:** broken strands, sag, clearance to ground and buildings.
- **Guys and anchors:** tension, corrosion.
- **Equipment:** transformers, cutouts, arresters, reclosers, capacitors, regulators.
- **Vegetation:** clearance and hazard trees.
Infrared patrols find hot connections before they burn down.

**Planned outages and switching**
Much maintenance needs equipment de-energized. A planned outage begins with a work request: scope, location, dates and crew. The operator then:
1. Writes the switching order and has it checked by a second qualified person.
2. Coordinates customer notifications, critical facilities and life-support customers.
3. On the day, checks the order against the current system configuration.
4. Executes isolation, issues the clearance, and monitors the work.
5. Receives the release, executes the restoration order, and returns the system to normal.

**Records**
Inspection findings, test results and maintenance history belong in the work order or asset management system. Good records let planners target the weakest equipment and help storm crews know what was already marginal.`,

  m23: `**The smart grid**
"Smart grid" is a broad term for using sensors, communications, automation and computing to run the power system more reliably and efficiently. For distribution operators, it shows up as smart meters, automated devices, distributed generation, new control systems and new security responsibilities.

**Advanced metering infrastructure (AMI)**
AMI meters record usage in short intervals and communicate over radio mesh, cellular or powerline networks. For operations, AMI provides:
- **Last gasp:** a message sent as the meter loses power, giving early outage detection, often before customers call.
- **Power restore messages** and **pings:** confirmation that customers have power, which finds nested outages after restoration.
- **Voltage data:** for voltage optimization and spotting problems such as lost neutrals.
- Remote connect and disconnect.

**Substation and distribution automation**
**Substation automation** uses microprocessor relays, communication networks and automation logic within the substation. **Distribution automation (DA)** puts sensors and remotely controlled switches and reclosers out on the feeders.

The best-known DA application is **FLISR**: fault location, isolation and service restoration. When a fault occurs:
1. Protection trips a breaker or recloser.
2. Automated switches report whether they saw fault current.
3. The system determines the faulted section.
4. It opens switches on each side of the fault.
5. It closes ties to restore the unfaulted sections from other feeders, checking capacity.
6. The operator reviews the result and sends a crew to the faulted section.
FLISR can restore most customers in seconds to minutes instead of an hour or more.

**Distributed generation and microgrids**
**Distributed energy resources (DER)** include rooftop and community solar, batteries, small wind, combined heat and power, and backup generators. They change how distribution works:
- Power can flow backward on feeders, confusing regulators and protection designed for one-way flow.
- Voltage can rise at midday on feeders with heavy solar.
- A de-energized feeder may not be dead if DER keeps it energized.

**IEEE 1547** sets interconnection requirements for DER, including **anti-islanding**: inverters must stop energizing the grid within a short time after the utility source is lost, plus ride-through requirements so DER doesn't drop off for every brief disturbance.

A **microgrid** is a group of loads and generation that can disconnect from the utility and run on its own, intentionally islanded, then reconnect. Hospitals, military bases and campuses use them for resilience.

**Communication with smart devices**
Devices talk over radio mesh, cellular, fiber and private LTE, using protocols such as DNP3 and IEC 61850. Reliable communication is essential; so is knowing what happens when it fails.

**Cybersecurity and access control**
Every connected device is a potential entry point. Utilities protect control systems with:
- Network segmentation separating control systems from business networks.
- **Access control:** unique accounts, strong passwords and multi-factor authentication, and least privilege, so each person gets only what they need.
- Logging and monitoring of remote access and control actions.
- Patch management and secure configuration of devices.
NERC CIP standards apply to bulk electric system assets; many utilities apply similar practices to distribution.

For operators, the practical rule is: an operation you didn't command, an unexpected change of settings, or unexplained loss of control is a **possible cyber incident until proven otherwise**. Secure the device (put it in local control or disable remote operation), restore safely, and report it through your incident process.

**Smart buildings and demand response**
Building automation systems, smart thermostats, water heater controls and electric vehicle chargers can reduce or shift load when the utility asks. **Demand response** programs pay customers to cut load at peak, giving operators a resource during emergencies.

**ADMS and trending technologies**
An **advanced distribution management system** brings SCADA, outage management, power-flow analysis, switching management, FLISR, voltage optimization and DER management into one platform with a shared model of the network. Emerging tools include DER management systems (DERMS), real-time hosting capacity, machine learning for outage prediction, and drone and satellite inspections.

**The operator's changing role**
With automation, operators supervise more than they act: reviewing what automated schemes did, handling exceptions, and taking over when something unexpected happens. The fundamentals (verify, isolate, test and ground, communicate clearly) don't change.`,
};
