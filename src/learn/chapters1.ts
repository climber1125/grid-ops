// Textbook chapters, modules 1–9 (basic distribution). Same markup as lessons.
export const CH1: Record<string, string> = {
  m01: `**From the power plant to the meter**
Electric power is made at generating stations, often at 13 to 25 kV, and immediately stepped up to transmission voltages of 69 kV, 138 kV, 345 kV or higher. High voltage moves large amounts of power with low current, and low current means smaller conductors and less energy lost as heat. Transmission lines carry that power across long distances to substations near the load.

At the distribution substation, a power transformer steps transmission voltage down to a distribution voltage. In North America the most common are 12.47 kV, 13.2 kV, 13.8 kV, 24.9 kV and 34.5 kV. From the substation bus, several feeders leave through their own breakers. Each feeder is a circuit that may run several miles and serve anywhere from a few hundred to several thousand customers.

Along the feeder, distribution transformers on poles or pads step the voltage down again to the service voltage customers use: 120/240 V for most homes, and 208Y/120 V or 480Y/277 V for commercial and industrial customers. The service drop or underground service lateral connects the transformer to the customer's meter.

**Voltage, current and power**
Voltage is the electrical pressure that pushes current through a circuit, measured in volts. Current is the flow of charge, measured in amperes. Resistance and impedance oppose that flow. Ohm's law ties them together: voltage equals current times resistance.

Power is the rate of doing work. In a simple resistive circuit, watts equal volts times amps. Real distribution circuits also carry reactive power, which flows back and forth to build the magnetic fields motors and transformers need. The ratio of real power (kW) to apparent power (kVA) is the power factor. A load at 0.9 power factor draws more current than a load at 1.0 for the same real work.

On a three-phase circuit, power is kV × A × 1.732 × power factor. The 1.732 is the square root of three, and it shows up because the three phases are spaced 120 degrees apart.

**Three-phase and single-phase**
Feeder backbones are almost always three-phase: three conductors, labeled A, B and C (or 1, 2, 3), plus a neutral on most systems. Three-phase power runs large motors smoothly and moves more power per conductor. Single-phase taps branch off the backbone to serve neighborhoods, using one phase conductor and the neutral.

On a wye system, voltage is quoted two ways. Line-to-line (phase to phase) is the full rating, such as 12.47 kV. Line-to-ground is smaller by a factor of 1.732: 12.47 kV ÷ 1.732 ≈ 7.2 kV. A single-phase transformer on a 12.47 kV wye system is connected from one phase to neutral and sees 7.2 kV.

**Load and how it behaves**
Load is everything connected and running. It changes through the day and the year: low overnight, rising in the morning, peaking in late afternoon in summer and early morning in winter. Different loads behave differently:
- **Resistive loads** such as water heaters and stoves draw steady current in phase with voltage.
- **Inductive loads** such as motors draw lagging current and a large inrush when they start.
- **Electronic loads** such as computers, LED drivers and variable-speed drives draw distorted, non-sinusoidal current.

Because customers don't all use their maximum at the same moment, a feeder's peak is far less than the sum of every customer's connected load. That difference is called **diversity**. After a long outage, diversity disappears: every heater, freezer and air conditioner calls for power at once. This **cold load pickup** can draw two to four times normal current for many minutes.

**The bulk electric system**
NERC, the North American Electric Reliability Corporation, writes reliability standards for the bulk electric system (BES): generally the interconnected transmission grid at 100 kV and above and the large generators that feed it. Most distribution is outside the BES, but what happens on distribution affects it. Load shedding, distributed generation and large load swings all show up on the transmission system, which is why distribution operators follow directions from transmission operators during emergencies.

**Why this matters to the operator**
Everything a distribution operator does rests on these basics. You read amps and voltage on SCADA, you know which loads are critical, you know a feeder's normal peak and its emergency limit, and you understand that the number on the screen at 3 a.m. says little about what the feeder will carry at 5 p.m. in August.`,

  m02: `**Who writes the rules**
Electrical work in the United States follows several overlapping codes and regulations, each with its own territory.

The **National Electrical Safety Code (NESC)**, published as IEEE C2, covers utility facilities: overhead and underground lines, substations, grounding, clearances from the ground, buildings and other lines, and the strength required of poles, crossarms and guys. It also sets work rules for utility employees. Most states adopt the NESC by law.

The **National Electrical Code (NEC)**, NFPA 70, covers premises wiring: everything on the customer's side of the service point. Panels, branch circuits, grounding of building systems and standby generator connections are all NEC territory. Electrical inspectors enforce it through local building departments.

**OSHA** sets federal workplace safety law. OSHA 1910.269 covers operation and maintenance of electric power generation, transmission and distribution, and OSHA 1926 Subpart V covers construction of those systems. They set minimum approach distances, rules for de-energizing and grounding, PPE requirements, and training requirements.

Utilities then write their own construction standards, switching and tagging rules, and safety manuals, which usually go further than the codes. A code is the minimum the law requires, not the best practice.

**Planning the system**
Distribution planning answers a simple question: will the system carry tomorrow's load, safely and reliably, at reasonable cost? Planners forecast load growth by area, study each feeder's loading and voltage, and decide when to reconductor a line, add a feeder, add a substation transformer, or move a normal-open point.

Good planning leaves room. A feeder planned to run at 60 to 70 percent of its rating at peak can usually pick up part of a neighboring feeder in an emergency. A feeder already at 90 percent cannot, and an outage on its neighbor becomes a long outage for everyone on both.

**Integrated resource planning** looks at the whole picture of supply and demand together: generation, purchased power, energy efficiency, demand response and distributed generation such as rooftop solar. More and more, what happens on distribution (solar, batteries, electric vehicle charging) shapes what the utility needs to build.

**Reading electrical drawings**
Operators live by drawings. Three kinds matter most.

A **one-line diagram** shows how equipment is connected, with each three-phase circuit drawn as a single line. Substation one-lines show the transmission supply, power transformers, buses, breakers and feeders. Feeder one-lines show the backbone, sectionalizing switches, reclosers, regulators, capacitor banks and ties.

A **circuit map** (or GIS map) shows where the lines actually run, street by street, with pole and device numbers. Crews use it to find things; operators use it to understand which customers sit on which section.

A **switching diagram** marks the normal state of every switch: normally closed or normally open. Normal-open (N.O.) points are usually ties between feeders. Closing one lets one feeder pick up part of another.

Common symbols: a breaker is a square, a switch is a line with a gap, a fuse is a small rectangle or S-curve, a transformer is two overlapping circles, a capacitor is two parallel lines, and a regulator is a circle with an arrow.

**Keeping records true**
A drawing is only useful if it matches the field. Every time a crew changes the system (a new tap, a moved switch, a reconductored span), the maps and one-lines must be updated. An undocumented change is how a "normal-open" switch turns out to be closed, or a section believed to have one source turns out to have two. Switching from an out-of-date map is one of the most dangerous things an operator can do.

**In Sparks Command**
The GIS map is a circuit map; the SCADA screen is a set of one-lines. Normal-open ties are drawn in green. Before you close any tie in a scenario, check which two feeders it joins and how loaded each one is.`,

  m03: `**The distribution substation**
A typical distribution substation takes one or two transmission lines in, steps the voltage down, and sends four to eight feeders out. Walk through one from the high side to the low side.

The **power transformer** is the largest piece of equipment, often 10 to 50 MVA. It has its own protection: differential relays, sudden-pressure relays, and temperature and oil-level alarms. Many have a **load tap changer (LTC)** that adjusts voltage under load.

The **regulators**, if there's no LTC, sit on each phase of the bus or each feeder. A step voltage regulator is an autotransformer with a tap changer, typically 32 steps of 5/8 percent each for a range of plus or minus 10 percent. Controls raise or lower taps to hold a set voltage.

The **bus** is the set of conductors that connects the transformer to the feeder breakers.

Each **feeder breaker** interrupts load and fault current when its relays tell it to. Breakers are rated for continuous current and for interrupting current, the most fault current they can safely clear.

**Capacitor banks** supply reactive power to support voltage and improve power factor. **Reactors** do the opposite, absorbing reactive power or limiting fault current.

**Air switches** and disconnects give a visible open point to isolate equipment for maintenance. Most are not rated to interrupt load.

**Devices on the feeder**
Out on the line, operators deal with several kinds of switching and protective devices, and knowing what each one can do is basic safety.

A **recloser** is a self-contained circuit breaker with its own controls. When it sees a fault, it trips, waits, and recloses, usually up to three times before locking out. Most temporary faults clear on the first reclose.

A **sectionalizer** works with a recloser upstream. It counts how many times the recloser interrupts fault current and opens during a dead interval after a set count. It cannot interrupt fault current itself.

A **load-break switch** can make and break normal load current but not fault current.

A **fuse cutout** protects a tap. The fuse melts on fault current and the cutout door drops open, giving a visible indication. Opening a loaded cutout requires a loadbuster tool.

A **disconnect** or air switch without a load-break rating gives a visible break only. Opening it under load can draw an arc that destroys the switch and injures the person operating it.

**Feeder configurations**
A **radial** feeder has one source. If the source goes, everything downstream goes. A **loop** feeder can be fed from two ends, with one normally open point; if one end fails, the open point closes and the other end picks up. A **network** feeds the same load from several feeders at once, so losing one causes no outage.

Services can be single-phase or three-phase. Three-phase services are wye (with a neutral, such as 208Y/120 V) or delta (with no neutral, or with a center-tapped "high leg").

**Overhead construction**
Overhead lines are carried on wood, steel or concrete poles. Crossarms hold the conductors apart. Insulators (porcelain or polymer) keep the conductors from touching the structure. Conductors are aluminum, sometimes steel-reinforced. The neutral runs below the phases and is grounded at every transformer and at intervals along the line. Guy wires and anchors hold poles against unbalanced tension at corners and dead-ends.

**Underground construction**
Underground circuits begin at a **riser pole** (transition structure), where overhead conductor connects to cable through terminations, with surge arresters to protect the cable. The cable runs in conduit or direct-buried to **pad-mounted transformers** and **switchgear**.

Most residential underground (URD) is built as a loop with one open point. Connections are made with **elbows**: load-break elbows can be operated with a hot stick to make or break load current, following the manufacturer's procedure. Elbows are not rated to close into or break a fault. **Splices** join cable lengths, and a failed splice is a common cause of underground faults.

**Operator takeaways**
- Know what each device is rated to do before you ask a crew to operate it.
- Regulators must be in neutral before bypassing.
- Capacitor banks must be allowed to discharge before re-energizing.
- An underground loop has two sources: isolating a cable section means opening both ends.`,

  m04: `**What a fault is**
A fault is any abnormal path for current. On a healthy circuit, current flows from the source through the load and back. During a fault, current takes a shortcut: from a phase to ground, from one phase to another, or between all three. Because the shortcut has little impedance, fault current can be ten to a hundred times normal load current.

On overhead distribution, the most common fault by far is **single phase to ground**: a limb falls across one phase and the neutral, an animal bridges a bushing to the tank, or lightning flashes an insulator. **Phase-to-phase** and **three-phase** faults are less common and usually involve something big, like a broken crossarm or a vehicle into a pole.

Faults are also **temporary** or **permanent**. A temporary fault goes away once the circuit is opened for a moment: the limb burns clear, the animal falls off, the flashover stops. A permanent fault stays: a wire on the ground, a failed cable, a broken insulator. Studies consistently show most overhead faults are temporary, which is why automatic reclosing works.

**Instrument transformers**
Relays can't handle thousands of amps or thousands of volts directly. Instrument transformers scale them down.

A **current transformer (CT)** surrounds a conductor and produces a small secondary current, typically 5 A at the CT's rated primary current. CTs must always have their secondary connected to a burden (a relay or a shorting block). An open CT secondary under load develops a very high voltage that can injure people and destroy the CT.

A **potential transformer (PT)**, or voltage transformer, scales primary voltage down to about 120 V. A **coupling capacitor voltage transformer (CCVT)** does the same job at transmission voltages.

**Relays and the DC system**
A protective relay compares measured current and voltage to its settings and closes a contact to trip a breaker when it sees a fault. Older relays are electromechanical, with induction discs and springs. Modern relays are microprocessor-based: one device does overcurrent, reclosing, metering and event recording.

Relays and breaker trip coils run on **station DC**, usually a 125 V battery bank with a charger. If the battery fails, relays can't trip breakers. That's why battery and charger alarms are urgent.

**Coordination**
On a radial feeder, several protective devices sit in series between the substation and the end of the line: the substation breaker, perhaps a line recloser, sectionalizers, and fuses on every tap. Coordination means setting them so the device closest to the fault operates first, and the ones upstream wait. Done right, a fault on a tap blows only that tap's fuse, and everyone else stays on.

Coordination is done with **time-current curves**. Each device has a curve showing how long it takes to operate at each level of current. The downstream device's curve must sit below and to the left of the upstream device's curve across the whole range of fault current possible at that point.

**Reclosing**
Because most faults are temporary, feeder breakers and reclosers reclose automatically. A typical sequence is one fast trip, a short open interval, a reclose, then one or two delayed trips with longer open intervals, and finally lockout. A **lockout** means the fault did not clear on its own. Re-energizing a locked-out feeder without a patrol risks closing into a wire down, a damaged structure or a person.

**Device numbers**
Relays and functions are identified by ANSI device numbers. The ones every operator should know:
- **50:** instantaneous overcurrent.
- **51:** time overcurrent.
- **N** or **G** after a number: ground or neutral element (50N, 51N).
- **79:** reclosing relay.
- **86:** lockout relay.
- **87:** differential.
- **27** and **59:** under- and overvoltage.
- **81:** frequency.

**Reading targets after a trip**
Targets tell you which elements operated. Phase B and ground instantaneous targets suggest a phase-B-to-ground fault close to the substation, where fault current is high. A ground time-overcurrent target alone, with no instantaneous, suggests a lower-current ground fault farther out, sometimes a conductor lying on the ground. Pass targets to the patrol crew; they tell them where to look first.`,

  m05: `**Where overvoltages come from**
Distribution insulation is designed for a few kilovolts to ground in normal service, but it sees much higher voltages for brief moments.

**Lightning** is the big one. A direct strike to a distribution line injures almost anything, but direct strikes are relatively rare. Far more common are **induced surges**: lightning strikes the ground or a tree near the line, and the changing magnetic field induces a surge of tens of kilovolts on the conductors.

**Switching surges** come from operating capacitor banks, breakers and switches. They are smaller than lightning surges but happen every day.

**Temporary overvoltages** last longer: during a ground fault on an effectively grounded system, the unfaulted phases can rise toward 1.25 to 1.4 times normal line-to-ground voltage; on ungrounded systems they can approach full line-to-line voltage.

**Basic insulation level**
Every piece of equipment is built to withstand a certain impulse voltage without flashing over or breaking down. That rating is its **basic insulation level (BIL)**. Common distribution BILs are 95 kV for 15 kV-class equipment and 125 or 150 kV for 25 and 35 kV classes. A surge above BIL can puncture a transformer winding, crack an insulator, or fail a cable.

**Surge arresters**
A **surge arrester** is connected from each phase to ground. At normal voltage it acts as an insulator. When a surge arrives, its metal-oxide blocks become conductive almost instantly, sending the surge current to ground and clamping the voltage to a level the equipment can withstand. When the surge passes, the arrester returns to insulating.

Arresters are rated by **duty-cycle voltage** and **maximum continuous operating voltage (MCOV)**. The MCOV must be higher than the normal line-to-ground voltage the arrester will see all the time. On a 12.47 kV effectively grounded wye system, the normal line-to-ground voltage is about 7.2 kV, so a 10 kV duty-cycle arrester with an 8.4 kV MCOV is typical. On ungrounded or impedance-grounded systems, arresters need higher ratings because line-to-ground voltage rises much higher during ground faults.

**Protective margin**
The difference between the equipment's BIL and the voltage the arrester lets through is the **protective margin**. Engineers usually want 20 percent or more. The voltage that reaches the equipment includes the arrester's own discharge voltage plus the voltage across its leads. Lead length matters: every foot of lead adds roughly 1.5 kV or more during a fast surge. That's why arresters are mounted right on transformer tanks and riser terminations, with short, direct ground leads.

**Coordinating insulation**
Insulation coordination means arranging things so that if something flashes over, it's the cheap, self-restoring insulation (an air gap or a line insulator) rather than the expensive, non-restoring insulation inside a transformer or cable. Arresters protect the expensive equipment; the line insulation flashes over and recovers after the breaker or recloser opens.

**When arresters fail**
Arresters can fail from repeated surges, moisture getting into the housing, or long periods of overvoltage. A failed arrester usually shorts to ground. Distribution arresters have a **disconnector** at the bottom that blows apart when the arrester fails, dropping the ground lead so the line can reclose successfully. The dangling lead is a visual clue for patrols.

**In operations**
During lightning season, expect momentary interruptions, blown tap fuses and the occasional lockout. Track momentary operations: repeated momentaries on the same recloser after a storm often point to a damaged arrester or cracked insulator that a patrol, sometimes with infrared or a radio-interference detector, can find before it fails completely.`,

  m06: `**What SCADA does**
SCADA, supervisory control and data acquisition, lets operators see and control equipment miles away. It does three jobs: it collects data (status, analog values and alarms), it sends commands (open, close, raise, lower), and it presents everything on screens the operator can act on.

**The parts**
At the field end is the **remote terminal unit (RTU)** or an intelligent electronic device such as a microprocessor relay or recloser control. It reads status contacts (open or closed), analog values from **transducers** (amps, volts, watts, vars), and alarms, and it drives output relays that operate breakers and switches.

**Communications** connect field devices to the control center: fiber optic, licensed radio, unlicensed radio mesh, cellular, or leased lines. Protocols such as DNP3 carry the data.

At the control center, the **master station** or SCADA server polls the RTUs, stores the data, raises alarms and passes operator commands out. The **human-machine interface (HMI)** is the set of screens: one-lines, tabular displays, alarm lists and trends.

**Control: select before operate**
To prevent a single mis-click from operating the wrong device, most SCADA systems use **select-before-operate**. The operator selects a device; the master sends a select to the RTU; the RTU confirms the selection (checkback); only then does the operator execute. The screen should change state only when the device's status contact reports back, not when the command is sent.

Screen color conventions vary, but the common utility convention is **red for closed (energized)** and **green for open**. Learn your system's conventions and never assume.

**Data quality and stale data**
Every point on a SCADA screen has a quality. **Good** means it's updating normally. **Stale** or **old** means the RTU hasn't reported, and the value shown is simply the last one received. **Manually entered** means an operator typed in a status, which is a claim, not a measurement. **Alarm inhibited** means alarms are suppressed.

Stale data is dangerous because it looks normal. A recloser shown open on a stale RTU may have closed since. Treat stale points as unknown, mark them, and verify in the field before any switching or clearance that depends on them.

**EMS, DMS and ADMS**
An **energy management system (EMS)** runs the transmission system and generation: state estimation, automatic generation control, contingency analysis. On distribution, a **distribution management system (DMS)** adds power-flow analysis, fault location and switching planning to SCADA. An **outage management system (OMS)** groups customer calls and AMI messages into incidents. An **advanced distribution management system (ADMS)** combines SCADA, DMS and OMS, and often DER management, into one platform.

**Utility telecommunications**
The control room depends on telecom more than most people realize. Fiber is fast and reliable but expensive to run to every device. Licensed radio is common for substations and reclosers. Cellular is inexpensive but can fail in storms, when towers lose power or networks overload, exactly when operators need it most. Know which devices go dark first and how you'll operate them if they do: by sending a crew.

**When comms fail**
Loss of communication is an abnormal condition. The operator should:
- Identify which RTUs or devices are affected.
- Mark their points as unknown.
- Avoid any switching that depends on their status until it is verified.
- Arrange field verification and local operation if needed.
- Log it and notify telecom or SCADA support.

In Sparks Command, the Communication Failure scenario trains exactly this: an RTU goes stale, a crew goes silent, and you have to work safely without trusting what the screen shows.`,

  m07: `**The service point**
The service point is where the utility's facilities end and the customer's begin. Up to that point, the NESC and the utility's standards govern; past it, the NEC and local inspectors do. Most of the time the service point is at the meter or the weatherhead, but it varies by utility.

**Residential services**
Most homes in North America are served at **120/240 V single-phase three-wire**. A pole or pad transformer has a center-tapped secondary: two 120 V legs and a neutral. Lights and outlets connect between one leg and neutral (120 V); ranges, dryers, water heaters and air conditioners connect across both legs (240 V).

The **neutral** carries the difference between the two legs' currents. If the neutral connection fails (a "lost" or "floating" neutral), the two 120 V legs become a series circuit across 240 V. Loads on the lightly loaded leg see high voltage and loads on the heavily loaded leg see low voltage. Customers report lights brightening and dimming, appliances failing, and sometimes tingling from fixtures. It's a shock and fire hazard that needs a crew right away.

**Commercial and industrial services**
Larger customers usually take three-phase service:
- **208Y/120 V:** offices, apartments, small commercial. Lighting and outlets at 120 V, motors at 208 V.
- **480Y/277 V:** large commercial and industrial. Lighting at 277 V, motors at 480 V, with dry-type transformers inside the building for 120 V outlets.
- **240 V delta with a high leg:** older shops. One phase reads about 208 V to neutral and must not supply 120 V loads.

**Motors and motor starting**
Induction motors draw five to seven times their running current while starting. A large motor starting across the line can dip voltage on the service and on neighboring customers. Customers reduce inrush with **reduced-voltage starters**: wye-delta starters, autotransformer starters, solid-state soft starters, and variable-frequency drives.

Motors also draw lagging reactive current, lowering **power factor**. Many industrial customers install **power factor correction capacitors**. Poorly applied capacitors can raise voltage when the plant is lightly loaded, or interact with drives to cause harmonic problems.

**Standby generators and UPS**
Many customers have standby power. A **transfer switch** connects the building either to the utility or to the generator, never both at once. Automatic transfer switches do this on loss of utility power; manual transfer switches require someone to throw them.

A generator connected without a transfer switch, such as a portable generator plugged into a dryer outlet, can **backfeed** through the service and the distribution transformer. The transformer steps 240 V up to primary voltage, energizing a line the utility believes is dead. That's one reason every crew tests and grounds before work, even on lines the control room has opened.

An **uninterruptible power supply (UPS)** uses batteries and an inverter to carry critical loads such as servers through short outages until the generator starts.

**Metering**
Small services use **self-contained meters** that carry the full load current. Larger services use **CT metering**: current transformers scale current down for the meter, and sometimes PTs scale voltage down too. Commercial meters may record demand (the highest 15- or 30-minute average) and power factor.

Most utilities now use **AMI** (advanced metering infrastructure). AMI meters report usage remotely, send a "last gasp" message when they lose power, and answer "pings" so operators can confirm whether a customer has power without sending a truck.

**Operator takeaways**
- A single-customer outage report may be a blown transformer fuse, a service problem, or the customer's own main breaker. Ping the meter before rolling a truck.
- Half-power or flickering reports can mean a lost neutral: dispatch promptly.
- Expect generator backfeed during long outages and remind crews to test and ground.`,

  m08: `**What normal looks like**
Most shifts in a distribution control room are not emergencies. Normal operations means keeping the system in its normal configuration, watching loading and voltage, dispatching routine work, coordinating planned outages, and handling a steady stream of single-customer calls and alarms. Doing normal well is what makes emergencies manageable.

**Basic distribution equipment and its purpose**
Every device on a feeder has a job:
- **Breakers and reclosers** protect the feeder and clear faults.
- **Switches** let you reconfigure the system: isolate a section, transfer load, open a tie.
- **Fuses** protect taps and transformers.
- **Regulators and capacitors** hold voltage.
- **Transformers** step voltage down to customers.
- **Arresters** protect against surges.

Know where each sits on your feeders and which ones you can operate remotely.

**Voltage and why it matters**
Customer equipment is designed for a narrow voltage range. ANSI C84.1 sets two ranges on a 120 V base. **Range A**, the normal service range, is plus or minus 5 percent: **114 to 126 V**. **Range B**, acceptable for short periods, is wider. Too low, and motors overheat and lights dim; too high, and electronics fail early and lighting burns out.

Voltage drops along a feeder as current flows through the conductor's impedance. The heavier the load and the longer the feeder, the bigger the drop. At peak, the far end of a long feeder can fall below Range A even when the substation is fine.

**Voltage control tools**
- **Substation regulators or LTCs** set the starting voltage for every feeder on the bus or each feeder individually.
- **Line regulators** out on the feeder boost voltage partway down long lines.
- **Line-drop compensation (LDC)** lets a regulator estimate the voltage drop out to the load center from the current it measures, and raise its output so the load center stays on target.
- **Capacitor banks** supply reactive power locally, reducing current and voltage drop. Fixed banks stay on; switched banks turn on with time, temperature, voltage or var controls, often only at peak.

**Conservation voltage reduction (CVR)** deliberately runs voltage in the lower part of Range A to reduce energy use and peak demand. It only works if end-of-line voltage stays within limits.

**Situational awareness**
Situational awareness is knowing what is happening on your system right now, what it means, and what is likely to happen next. It's built from:
- **Configuration:** what's open, what's closed, and what's out of normal.
- **Protection:** what's tagged, what's on non-reclose, what's out of service.
- **People:** which crews are where, doing what, under which clearances.
- **Conditions:** load, voltage, weather, and anything scheduled.

The biggest threats to situational awareness are distraction, alarm floods, and shift change. A good **shift turnover** is written and covers open incidents, active clearances and tags, abnormal switching, crew locations, weather, planned work, and any promises made.

**Alarms**
SCADA generates alarms for status changes, limit violations and equipment problems. Acknowledge them promptly, but acknowledging is not the same as understanding. For each alarm, ask what it means, whether it's real, and what, if anything, needs to happen. An alarm that keeps coming back is telling you something.

**Routine work**
Normal shifts include dispatching crews to trouble calls, issuing switching for planned work, coordinating with other departments, and keeping logs. Every action that changes the system or affects safety gets logged with a time and who did it.

**In Sparks Command**
Normal Operations runs a routine shift with work orders, single-customer calls and alarms. Objectives reward fast alarm acknowledgement and dispatch. Practice building the picture: before you act, know what's open, who's where and what's coming.`,

  m09: `**When the system breaks at scale**
Emergency operations start when the system takes damage faster than normal operations can handle it: a severe thunderstorm, an ice storm, a hurricane, a tornado, a wildfire, a major substation failure. Dozens of feeders may lock out, hundreds of wires come down, and thousands of customers call at once.

**First priority: life safety**
Before restoration, make things safe. That means:
- Getting a person or barricade on every **wire down**, starting with those near schools, roads and homes.
- Responding to **contacts**: vehicles into poles with lines down, people in contact with lines.
- De-energizing anything that's an immediate danger, even if it puts more customers out.

**Assessment**
You can't restore what you can't see. Damage assessment crews patrol feeders and report broken poles, wires down, damaged equipment and blocked roads. SCADA tells you which breakers and reclosers locked out; AMI tells you which meters lost power. The OMS rolls it all into incidents. Early in a big event, accurate assessment saves more time than rushing crews to the first call.

**Restoration priorities**
Utilities follow a general order:
1. Transmission lines and substations, because nothing downstream works without them.
2. Feeder backbones, from the breaker out: each backbone repair restores the most customers.
3. Critical facilities: hospitals, 911 centers, water and wastewater plants, emergency shelters.
4. Taps, largest first.
5. Individual services.

Critical facilities can move up the list depending on their backup power and the length of the outage.

**Emergency load transfers**
When a feeder or substation is out, its customers can often be picked up from a neighboring feeder through a tie switch. Before closing a tie:
- Make sure the faulted section is isolated: you don't want to close a healthy feeder into the fault.
- Check that no clearance or hold tag sits in the path.
- Check the source feeder's capacity: current load plus the load you'll pick up, including cold load, must stay under its emergency rating.
- Check voltage at the far end of the combined circuit.

Pick up load in blocks, not all at once, especially after long outages.

**Managing abnormal conditions**
Every temporary tie, every switch left open, every jumper and every non-reclose setting is an abnormal condition. Keep a running list and hand it off at every shift change. After the event, a planned return to normal puts every switch back and closes out every abnormal condition. Systems left abnormal for weeks after a storm cause the next storm's surprises.

**Cold load pickup**
After an outage of more than an hour or so, especially in very hot or very cold weather, load comes back at two to four times its normal level. Every thermostat calls for heat or cooling, every freezer and well pump starts at once. That inrush can trip the breaker you just closed. Restore in sections, and some relays have a cold load pickup setting that temporarily raises their pickup after a close.

**Mutual assistance**
Large events bring crews from other utilities and contractors. They don't know your system, your device numbering, your radio procedures or your switching rules. Brief them, give them guides where possible, and slow down your switching communications.

**Prevention**
The cheapest storm restoration is the outage that never happens. Vegetation management, pole inspections and replacement, stronger construction in high-risk areas, undergrounding, sectionalizing devices and automation all reduce the damage and speed recovery. After every major event, review what failed and why.

**In Sparks Command**
Storm Response throws multiple lockouts, a wire down and critical-facility outages at you at once. Make it safe first, protect critical facilities, then restore the most customers per crew-hour, and keep track of every abnormal switch.`,
};
