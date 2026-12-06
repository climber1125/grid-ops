// Course modules 1–9: basic distribution.
import type { Module } from './types';

export const BASIC: Module[] = [
  {
    id: 'm01', ref: '301-09', section: 'basic', title: 'Introduction to distribution systems',
    core: `Power moves from generation over transmission (69 kV and up) to distribution substations, where transformers step it down to a distribution voltage such as 12.47 kV or 13.2 kV. Feeders leave the substation through a breaker and carry power to distribution transformers, which step it down again to the service voltage customers use.

- **Voltage** is electrical pressure (volts). **Current** is the flow (amps). **Power** is the work done (watts); kW = kV × A × power factor (× 1.732 on three-phase).
- **Load** is everything customers are running. It swings by hour and season: peaks on hot afternoons and cold mornings.
- **Load types** behave differently: resistive (heaters) draw steady current, motors draw a big inrush when they start, and electronics draw distorted current.
- The **bulk electric system (BES)** is the high-voltage grid that NERC standards cover. Distribution is mostly outside it, but what happens on distribution (load, DER, load shed) affects it.

In Sparks Command, the map shows three substations, six feeders and about 4,000 customers. Every feeder's amps, MW and percent loading are on the SCADA feeder metering table.`,
    operator: `Operators track three numbers on every feeder: amps against the breaker and conductor rating, end-of-line voltage, and power factor. Load diversity matters: 500 homes with 10 kW services don't draw 5 MW at once, because their peaks don't line up. After a long outage that diversity is lost (cold load). Know your feeders' normal peak amps and their emergency ratings before you ever plan a load transfer.`,
    quiz: [
      { q: 'Where is power stepped down to a distribution voltage like 12.47 kV?', options: ['At the generator', 'At the distribution substation', 'At the customer meter', 'At the pole-mounted transformer'], answer: 1, why: 'Distribution substations take transmission voltage down to the feeder voltage. Pole and pad transformers then step it down to service voltage.' },
      { q: 'Which load draws a large inrush current when it starts?', options: ['Resistive heater', 'Incandescent lighting', 'Induction motor', 'LED lighting'], answer: 2, why: 'A starting induction motor can draw roughly 5–7 times its running current until it comes up to speed.' },
      { q: 'What does the BES refer to?', options: ['Bus energy storage', 'The bulk electric system covered by NERC standards', 'Breaker emergency settings', 'Base electrical service'], answer: 1, why: 'The bulk electric system is the high-voltage grid that NERC reliability standards cover.' },
      { q: 'Why does a feeder draw more than normal right after a long outage?', options: ['Voltage is higher', 'Load diversity is lost, so many loads start at once', 'Conductors heat up', 'Meters reset'], answer: 1, why: 'After a long outage every thermostat and motor calls at once. That is cold load pickup.', operator: true },
    ],
    drill: { scen: 'T', text: 'Run the Tutorial. Find each substation, open the SCADA feeder metering table and note every feeder\'s amps and percent loading.' },
  },
  {
    id: 'm02', ref: '301-10', section: 'basic', title: 'Distribution design and planning',
    core: `Two codes split the job. The **NESC** (National Electrical Safety Code) covers the utility side: lines, clearances, grounding and work rules up to the service point. The **NEC** (National Electrical Code) covers wiring on the customer side of the meter. OSHA 1910.269 sets the federal work rules for line and substation work.

- **Distribution planning** keeps feeders able to carry forecast load with room to pick up a neighbor in an emergency.
- **Integrated resource planning** looks at supply, demand response and distributed generation together.
- **Electrical drawings** you'll use: one-line diagrams (the system in single lines), circuit maps (where each line runs), and switching diagrams (normal open and closed points).

The Sparks map is a circuit map; the SCADA screen is a one-line. Normal-open tie switches (green) are where one feeder can pick up another.`,
    operator: `Planning sets the limits operators work inside. A feeder planned at 60–70% of its rating can usually take part of a neighbor's load during an outage. One planned at 90% cannot. Know your normal-open points and which ties are rated for a full pickup. When you close a tie, both feeders' load and voltage drop matter, not just amps. Keep switching diagrams current: an undocumented field change is how a "normal open" becomes a surprise backfeed.`,
    quiz: [
      { q: 'Which code covers the utility\'s lines and clearances?', options: ['NEC', 'NESC', 'NFPA 70E', 'IBC'], answer: 1, why: 'The NESC (IEEE C2) covers utility facilities. The NEC covers premises wiring.' },
      { q: 'What does a one-line diagram show?', options: ['Exact pole locations', 'The electrical connections drawn as single lines', 'Customer billing', 'Underground depths'], answer: 1, why: 'A one-line diagram shows how equipment is connected, with each three-phase circuit drawn as one line.' },
      { q: 'What is a normally open tie switch for?', options: ['Metering', 'Connecting two feeders when one needs to pick up the other', 'Lightning protection', 'Voltage regulation'], answer: 1, why: 'Ties sit open in normal service and close to transfer load between feeders.' },
      { q: 'Why do planners leave spare capacity on a feeder?', options: ['To lower losses only', 'So it can pick up part of a neighboring feeder in an emergency', 'Because codes require 50%', 'To reduce voltage'], answer: 1, why: 'Spare capacity is what makes emergency load transfers possible.', operator: true },
    ],
    drill: { scen: 'A', text: 'In Normal Operations, find every normal-open tie (green) on the map and note which two feeders each one connects.' },
  },
  {
    id: 'm03', ref: '301-11', section: 'basic', title: 'Substation and feeder equipment',
    core: `**Substation equipment**
- **Power transformer:** steps transmission voltage down to distribution voltage.
- **Regulator:** raises or lowers voltage in small steps (typically 32 steps, ±10%).
- **Breaker:** interrupts load and fault current, tripped by relays.
- **Recloser:** a self-contained breaker with its own controls that recloses automatically.
- **Air switch:** opens and closes a visible break; most aren't rated to interrupt load.
- **Capacitors and reactors:** supply or absorb reactive power to hold voltage.

**Feeders** are radial (one source), loop (two sources, one open point) or network. Services are single-phase or three-phase, wye or delta.

**Overhead:** poles, crossarms, insulators, conductors, and grounds at every transformer and arrester.

**Underground:** riser poles (transition structures), cable, terminations, load-break elbows and splices. Elbows are only rated to make or break load when the manufacturer's procedure is followed with a hot stick.`,
    operator: `Know the ratings of what you operate. An air switch without a load-break rating can draw an arc that destroys it and hurts the person operating it. Gang-operated load-break switches are fine for load. Never use a disconnect to break fault current. Regulators must be in neutral before bypassing, or you short a winding. In Sparks, regulator bypass with the regulator off neutral is a blocked step and a violation. Capacitor banks must discharge for about five minutes before re-energizing.`,
    quiz: [
      { q: 'What does a recloser do that a plain breaker does not, on its own?', options: ['Steps voltage down', 'Has its own controls and recloses automatically', 'Stores energy', 'Measures kWh'], answer: 1, why: 'A recloser is a self-contained breaker with built-in controls and an automatic reclosing sequence.' },
      { q: 'A typical step regulator has how many steps?', options: ['8', '16', '32', '64'], answer: 2, why: 'Most distribution regulators have 32 steps (16 raise and 16 lower), about 5/8% each for ±10%.' },
      { q: 'What is a load-break elbow?', options: ['A cable splice', 'An underground connector that can make or break load with a hot stick', 'A pole bracket', 'A meter base'], answer: 1, why: 'Load-break elbows are rated to make and break load current when operated per procedure.' },
      { q: 'Before bypassing a step regulator, it must be:', options: ['At full boost', 'In neutral', 'De-energized for 5 minutes', 'Grounded'], answer: 1, why: 'Bypassing off neutral shorts part of the series winding.', operator: true },
    ],
    drill: { scen: 'D', text: 'In Switching Operations, click the regulator and a load-break switch. Read their equipment and ratings in the inspector before you run the order.' },
  },
  {
    id: 'm04', ref: '301-12', section: 'basic', title: 'Distribution protection',
    core: `A **fault** is current going where it shouldn't: phase to ground (most common), phase to phase, or three-phase. Faults are **temporary** (a limb brushes the line, lightning) or **permanent** (wire down, failed cable).

**Instrument transformers** feed the relays:
- PTs (potential transformers) scale voltage down to about 120 V.
- CTs (current transformers) scale current down to about 5 A. Never open a CT secondary under load; the voltage climbs dangerously.

**Relays** sense the fault and trip the breaker. They run off the substation DC battery, so a dead battery means no tripping.

**Coordination** means the device closest to the fault clears it first, so the fewest customers go out. From the end of the line back: fuse, then recloser or sectionalizer, then breaker.`,
    operator: `Read targets before you reclose anything. A 50/51 instantaneous target on phase B and ground points to a close-in phase-B-to-ground fault. A ground-only target on a long feeder points far out. A breaker that locks out after its full reclose sequence is a permanent fault: don't test it again without a patrol. Know the sequence: a common scheme is one fast shot and two delayed, then lockout. Device numbers to know: 50 instantaneous overcurrent, 51 time overcurrent, N ground, 79 reclosing relay, 86 lockout relay.`,
    quiz: [
      { q: 'Which fault type is most common on overhead distribution?', options: ['Three-phase', 'Phase to phase', 'Single phase to ground', 'Open conductor'], answer: 2, why: 'Most overhead faults involve one phase and ground.' },
      { q: 'Why is opening a loaded CT secondary dangerous?', options: ['It blows a fuse', 'The secondary voltage can climb to dangerous levels', 'It trips the breaker', 'It reverses power'], answer: 1, why: 'With no burden, the CT tries to push its current anyway and the voltage spikes.' },
      { q: 'In good coordination, which device should clear a fault on a tap line?', options: ['The substation breaker', 'The tap fuse closest to the fault', 'The transmission breaker', 'The meter'], answer: 1, why: 'The protective device closest to the fault should operate first, so the fewest customers go out.' },
      { q: 'What does device number 79 mean?', options: ['Lockout relay', 'Reclosing relay', 'Differential relay', 'Undervoltage relay'], answer: 1, why: '79 is the reclosing relay. 86 is the lockout relay.', operator: true },
    ],
    drill: { scen: 'B', text: 'In Feeder Lockout, read the alarm and the crew\'s relay-target report, then decide where the patrol should start.' },
  },
  {
    id: 'm05', ref: '301-13', section: 'basic', title: 'Overvoltage protection',
    core: `Lightning and switching surges drive voltage far above normal for microseconds. **Surge arresters** clamp those surges and send them to ground before they flash over insulation.

- **BIL (basic insulation level)** is the impulse voltage equipment is built to withstand. A common 15 kV-class rating is 95 kV BIL.
- The **protective margin** is how far the arrester's clamping level sits below the BIL. Bigger is safer; 20% or more is a common target.
- **Arrester selection:** the arrester's MCOV (maximum continuous operating voltage) must exceed the normal line-to-ground voltage. On a 12.47 kV grounded system (7.2 kV line to ground), a 10 kV duty-cycle arrester with 8.4 kV MCOV is typical.
- Arresters only work with a solid, short ground lead. Every foot of lead adds voltage during a surge.

A failed arrester often shows up as a blown tap fuse or a lockout after a storm, with a blown disconnector hanging below the arrester.`,
    operator: `During lightning activity, expect momentary operations and blown fuses, and track MAIFI as well as SAIDI. If you see repeated momentaries on the same recloser after a storm, a failed arrester or cracked insulator is a likely cause. Ungrounded or high-impedance systems see higher line-to-ground voltage during ground faults, so they need higher MCOV arresters. Apply that when anyone suggests swapping arresters between systems.`,
    quiz: [
      { q: 'What does BIL describe?', options: ['Normal operating voltage', 'The impulse voltage insulation is built to withstand', 'Breaker interrupting rating', 'Battery life'], answer: 1, why: 'Basic insulation level is the lightning-impulse voltage the equipment is designed to withstand.' },
      { q: 'An arrester\'s MCOV must be:', options: ['Below the line-to-ground voltage', 'Above the normal line-to-ground voltage', 'Equal to BIL', 'Zero'], answer: 1, why: 'If MCOV is below the normal voltage, the arrester conducts continuously and fails.' },
      { q: 'Why keep arrester ground leads short?', options: ['Cost', 'Every foot adds voltage during a surge', 'Looks better', 'Code color rules'], answer: 1, why: 'Lead inductance adds voltage on top of the arrester\'s clamping level.' },
      { q: 'Repeated momentaries on one recloser after a storm suggest:', options: ['Overload', 'A failed arrester or cracked insulator', 'Low voltage', 'A meter fault'], answer: 1, why: 'Damaged insulation or arresters cause repeated temporary faults.', operator: true },
    ],
    drill: { scen: 'C', text: 'In Storm Response, watch the momentary and lockout alarms as the storm moves through. Track MAIFI on the Reliability tab.' },
  },
  {
    id: 'm06', ref: '301-14', section: 'basic', title: 'SCADA and EMS',
    core: `**SCADA** (supervisory control and data acquisition) lets the control room see and operate field equipment.

- **RTUs** (remote terminal units) at substations and devices collect status and send commands.
- **Sensors and transducers** turn amps, volts and position into data.
- **Control** is select-before-operate: pick the device, confirm, then execute.
- **State monitoring** shows open or closed, alarms and analog values.
- **EMS** (energy management system) runs transmission and generation. On distribution, an ADMS or DMS plays that role.
- **Telecom** carries it all: fiber, radio and cellular. If comms drop, the screen shows the last value it got, which may be wrong.

Utility convention on SCADA screens: **red = closed (energized), green = open**.`,
    operator: `Stale data is the trap. When an RTU loses comms, the screen freezes at the last good value, and that point is now unknown, not unchanged. Mark it, verify with a crew before any switching that depends on it, and never issue a clearance off a stale point. In Sparks, Communication Failure trains exactly that: a crew goes silent, an RTU goes stale, and you have to verify, welfare-check, and not get pressured into closing.`,
    quiz: [
      { q: 'On a SCADA one-line, red usually means:', options: ['Open', 'Closed', 'Alarm', 'Stale'], answer: 1, why: 'Utility convention: red is closed, green is open.' },
      { q: 'What is select-before-operate?', options: ['Choosing a crew', 'Selecting the device and confirming before the command executes', 'An alarm filter', 'A relay setting'], answer: 1, why: 'It prevents operating the wrong device with a single mis-click.' },
      { q: 'When an RTU loses comms, the displayed status is:', options: ['Always correct', 'The last value received, possibly wrong', 'Blank', 'Reset to open'], answer: 1, why: 'Data goes stale. Treat it as unknown until verified.' },
      { q: 'Can you issue a clearance based on a stale SCADA point?', options: ['Yes, if it shows open', 'No, verify in the field first', 'Only at night', 'Only with two operators'], answer: 1, why: 'Clearance points must be verified open. Stale data isn\'t verification.', operator: true },
    ],
    drill: { scen: 'F', text: 'Run Communication Failure. Handle the stale RTU and the silent crew without closing anything you haven\'t verified.' },
  },
  {
    id: 'm07', ref: '301-15', section: 'basic', title: 'Service entrance equipment',
    core: `**Residential:** usually 120/240 V single-phase three-wire, through a meter base to the main panel.

**Commercial and industrial:** three-phase services such as 208Y/120 V or 480Y/277 V. Large motors may use reduced-voltage starters, and many sites add capacitors for **power factor correction**.

**Standby generators and UPS:** a generator must connect through a transfer switch. One wired straight into a panel can **backfeed** through the transformer and energize a line crews think is dead.

**Metering:** small services use self-contained meters. Large services use CT metering, where instrument transformers scale current down for the meter. AMI meters also report outages and voltage.`,
    operator: `Backfeed is the reason crews test and ground even when you've opened every source. Generators, solar and mis-wired transfer switches can all energize a de-energized line through a distribution transformer. In a big storm, expect generator backfeed calls. When a customer reports "power on one side of the house," think lost neutral or a single-phasing problem, both service hazards that need a crew, not just a ticket.`,
    quiz: [
      { q: 'A typical residential service is:', options: ['480Y/277 V', '120/240 V single-phase', '12.47 kV', '208 V delta'], answer: 1, why: 'Most homes have 120/240 V single-phase three-wire service.' },
      { q: 'Why must standby generators use a transfer switch?', options: ['Efficiency', 'To prevent backfeeding the utility line', 'Metering', 'Noise'], answer: 1, why: 'Without one, the generator can energize the transformer and the primary line.' },
      { q: 'CT metering is used for:', options: ['Small residential services', 'Large services where current is too high for a self-contained meter', 'Streetlights', 'Generators only'], answer: 1, why: 'Current transformers scale large currents down for the meter.' },
      { q: 'A customer has power on half the house and dim lights on the other half. Likely cause:', options: ['Overvoltage', 'A lost or loose neutral', 'Low load', 'Meter fault'], answer: 1, why: 'A lost neutral unbalances the two 120 V legs. That is a shock and fire hazard.', operator: true },
    ],
    drill: { scen: 'A', text: 'In Normal Operations, work the single-customer calls. Use the AMI ping to confirm before you send a truck.' },
  },
  {
    id: 'm08', ref: '301-16', section: 'basic', title: 'Normal operations and voltage control',
    core: `On a normal shift you watch feeder loading, voltage and alarms; dispatch routine work; and keep the system in its normal configuration.

**Voltage control** keeps customers near their nominal service voltage (ANSI C84.1 Range A is ±5% on a 120 V base, so 114–126 V):
- **Regulators** in the substation and out on the line step voltage up or down.
- **Capacitors** add reactive power to support voltage at peak.
- Line-drop compensation lets a regulator hold voltage at the load center instead of the substation.

**Situational awareness** means knowing what's open, what's tagged, who's where and what's coming (weather, planned work) before you act.`,
    operator: `Build a picture before you touch anything: open incidents, active clearances and tags, crews and their locations, abnormal switches, weather. Shift turnover is when that picture is most likely to break, so hand off in writing. Watch end-of-line voltage on long feeders at peak. Low voltage complaints at the same time every day mean a capacitor or regulator problem, not a customer problem.`,
    quiz: [
      { q: 'ANSI Range A on a 120 V base is about:', options: ['100–140 V', '114–126 V', '118–122 V', '110–130 V'], answer: 1, why: 'Range A is ±5%, or 114 to 126 V.' },
      { q: 'What do capacitors do for voltage?', options: ['Lower it', 'Support it by supplying reactive power', 'Nothing', 'Interrupt faults'], answer: 1, why: 'Capacitors offset reactive load, which raises voltage, especially at peak.' },
      { q: 'Situational awareness starts with:', options: ['Closing ties', 'Knowing what\'s open, tagged and where crews are', 'Acking all alarms', 'Calling customers'], answer: 1, why: 'You can\'t make a safe move without the current picture.' },
      { q: 'Low voltage at the same time every afternoon suggests:', options: ['A customer problem', 'A capacitor or regulator problem', 'A broken meter', 'Lightning'], answer: 1, why: 'Daily patterns point to voltage support equipment not doing its job at peak.', operator: true },
    ],
    drill: { scen: 'A', text: 'Run Normal Operations for 20 minutes. Keep every alarm acknowledged inside 2 minutes and keep dispatch times under 8 minutes.' },
  },
  {
    id: 'm09', ref: '301-17', section: 'basic', title: 'Emergency operations and restoration',
    core: `Storms and major events turn one outage into dozens.

- **Triage by priority:** life safety (wires down, contacts) first, then critical facilities (hospitals, 911, water), then the most customers per crew-hour.
- **Restoration order:** substations and feeder backbones first, then taps, then individual services.
- **Emergency load transfers:** pick up dead load from a neighbor through a tie, but only within that feeder's capacity.
- **Abnormal conditions:** keep a running list of every switch out of normal, every tag and every temporary pickup.
- **Prevention:** tree trimming, inspections and good records reduce the next storm's damage.`,
    operator: `Restore in blocks, not all at once. Cold load after a long outage can pull two to four times normal current and trip the breaker you just closed. Sectionalize: open downstream switches, close the breaker, then pick up section by section. Before closing any tie for an emergency transfer, confirm the source feeder's amps and voltage can take it, the fault is isolated, and no clearance or tag sits on the path. Log every abnormal switch so the return to normal is complete.`,
    quiz: [
      { q: 'What comes first in storm triage?', options: ['Largest outage', 'Life-safety hazards like wires down', 'Oldest call', 'Closest crew'], answer: 1, why: 'Life safety outranks restoration.' },
      { q: 'Why restore backbones before taps?', options: ['They\'re easier', 'One backbone repair restores the most customers', 'Rules say so', 'Taps don\'t matter'], answer: 1, why: 'Fix the parts that feed the most customers first.' },
      { q: 'Before an emergency load transfer, confirm:', options: ['Only that the tie is open', 'Source capacity, fault isolated, no tags in the path', 'Weather', 'Meter readings'], answer: 1, why: 'Overloading the source or closing into a fault turns one outage into two.' },
      { q: 'Why sectionalize when restoring after a long outage?', options: ['Saves switching', 'Cold load inrush can trip the breaker', 'Better metering', 'Code requirement'], answer: 1, why: 'Picking up load in blocks keeps cold load inrush under the protection settings.', operator: true },
    ],
    drill: { scen: 'C', text: 'Run Storm Response. Prioritize the wire down and critical facilities, then restore by customer count.' },
  },
];
