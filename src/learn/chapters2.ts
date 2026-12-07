// Textbook chapters, modules 10–14 (electrical safety).
export const CH2: Record<string, string> = {
  m10: `**The rules behind the work**
Electrical safety on utility systems rests on a stack of regulations and standards.

**OSHA 1910.269** is the federal standard for operation and maintenance of electric power generation, transmission and distribution. It covers training, job briefings, minimum approach distances, insulating and protective equipment, de-energizing lines and equipment, grounding for employee protection, work near overhead lines, underground work, and substation work.

**OSHA 1926 Subpart V** covers construction of transmission and distribution lines and equipment. Since 2014 it has been closely aligned with 1910.269.

**NFPA 70E** sets electrical safety requirements for employee workplaces, mainly premises wiring and equipment such as switchgear and panels inside buildings. It's the source of many arc flash and shock approach boundary concepts.

The **NESC** contains work rules for utility employees alongside its construction requirements. Utilities then add their own safety manuals, switching and tagging rules, and procedures.

**How electricity injures people**
Electrical injury comes from three things: **shock** (current through the body), **arc flash** (heat and light from an arc), and **arc blast** (pressure, sound and flying debris). Falls after a shock are a fourth.

The harm from shock depends on current, its path through the body, and how long it flows. A few milliamps is a tingle. Around 10 to 20 mA, muscles can lock so a person can't let go. Around 50 to 100 mA through the chest can cause ventricular fibrillation. Distribution voltages can push amps, not milliamps, through a body.

**Grounding**
Grounding does two jobs. It provides a low-impedance path for fault current, so protection operates quickly. And it limits the voltage difference between things people can touch.

At **substations**, a buried grid of bare copper ties all structures, equipment and the fence together. During a fault, everything rises in voltage together, so a person touching equipment while standing on the grid feels little difference. The fence is bonded to the grid and the grid extends outside it so people outside aren't exposed.

On **distribution lines**, the multi-grounded neutral is connected to ground rods at every transformer and at intervals along the line. It provides the return path for fault current and keeps neutral voltage low.

**Power faults and current distribution**
When a phase faults to ground, current returns to the source through every available path: the neutral, the earth, overhead shield wires, metal water pipes, cable sheaths, and anything else connected. Each path carries current in inverse proportion to its impedance. A person who touches two points at different voltages becomes one more path.

Current flowing into the earth creates a **voltage gradient**: voltage is highest at the point of entry and falls off with distance. This is the basis of step and touch potential, covered in the next module.

**The control room's role in safety**
Most fatal electrical contacts happen on lines or equipment that someone believed was de-energized. The control room is the last line of defense:
- Switching orders are written, checked and executed step by step with repeat-back.
- Clearances are issued only on sections that are verified isolated by open, tagged points on every source.
- No device is closed into a section under clearance.
- Tags come off only when the clearance holder releases them.

Every one of those rules exists because someone was hurt when it was skipped.

**Job briefings**
OSHA 1910.269 requires a job briefing before each job: hazards, procedures, special precautions, energy source controls, and PPE. Control room operators take part when switching and clearances are involved, confirming which points are open and tagged and how the crew will be protected.`,

  m11: `**Arc flash and the regulations**
An arc flash happens when current flows through air between conductors or from a conductor to ground. The arc reaches temperatures far hotter than the sun's surface for a fraction of a second, producing intense heat, light, pressure and molten metal. OSHA 1910.269 requires employers to assess arc hazards and provide arc-rated protection to employees exposed to them. Module 12 covers arc flash analysis and PPE in detail.

**Ground potential rise**
When fault current flows into the earth through a ground rod, a pole ground, a downed conductor or a truck in contact with a line, the earth around that point rises in voltage. That's **ground potential rise (GPR)**. The voltage is highest at the point of entry and decreases with distance, like ripples spreading from a stone dropped in water.

The area where the voltage gradient is dangerous is the **zone of influence**. Its size depends on fault current, soil resistivity and how long the fault lasts.

**Step and touch potential**
**Step potential** is the voltage difference between a person's feet. Standing near a fault, one foot is closer to the source than the other, and current flows up one leg and down the other. A long stride spans more of the gradient.

**Touch potential** is the voltage difference between a person's hand, touching an energized or grounded object, and their feet. A worker touching a truck that's in contact with a line, while standing on the ground, experiences touch potential.

Field rules follow from this: stay away from energized vehicles and downed conductors; if you must move inside the zone, shuffle with feet together or hop; keep the public back; and don't touch a truck in contact with a line from the ground.

**Working de-energized**
The safest way to work is on de-energized, grounded lines and equipment. The sequence never changes:
1. **Open** every source that could energize the work: feeders, ties, taps, transformers that could backfeed.
2. **Tag** every open point with a hold tag naming the clearance and its holder, and make sure it can't be operated.
3. **Test** for absence of voltage with a tester proven on a known live source first.
4. **Ground** every phase at the work location.

Only after all four are done is the line treated as de-energized for work.

**Equipotential grounding**
Grounds don't just give fault current a path. They're placed to create an **equipotential zone**: an area where everything the worker can touch is at essentially the same voltage. If the line is accidentally re-energized or a nearby line induces voltage, the worker's body is not the path between two different voltages. Grounds at a distant point may still trip the protection, but they can leave a dangerous voltage difference at the worksite.

**Induced voltage**
Lines that run parallel to energized lines pick up voltage by induction, even when opened and grounded at one end. Long de-energized lines next to energized circuits must be grounded at the work location, and sometimes at several points, to keep induced voltage safe.

**Minimum approach distances**
OSHA 1910.269 sets minimum approach distances (MAD) that unqualified and qualified workers must maintain from energized parts, based on voltage. Qualified workers may come closer only with insulating protection. Operators should know that switching plans affect which lines are energized near a crew.

**The operator's piece**
The control room owns the open-and-tag part of the sequence. The crew owns test and ground. The operator should:
- Issue a clearance only after every isolation point is open and tagged.
- Never close into a section under clearance.
- Release tags only when the clearance holder reports grounds removed and all personnel clear.
- Keep a clear record of who holds each clearance.`,

  m12: `**What happens in an arc flash**
An arc flash is an electrical explosion. Current jumps through ionized air between conductors or to ground, and the arc releases enormous energy as heat and light in a fraction of a second. Copper and aluminum vaporize and expand, producing a pressure wave, molten metal and shrapnel. Burns from the heat are the most common serious injury; the blast can also cause hearing loss, lung injury and falls.

**Incident energy**
The hazard is measured as **incident energy**: the heat energy reaching a surface at a given working distance, in calories per square centimeter (cal/cm²). Around 1.2 cal/cm² is roughly the onset of a second-degree burn on bare skin.

Incident energy depends on:
- **Available fault current:** more current, more energy.
- **Clearing time:** the longer the arc lasts, the more energy. Energy rises roughly in proportion to time.
- **Working distance:** energy falls off quickly with distance.
- **Configuration:** an arc in a box (switchgear, pad-mounts) directs energy out of the opening toward the worker.

**Regulatory requirements and standards**
OSHA 1910.269 requires employers to assess workplaces for arc hazards, estimate incident energy, and provide arc-rated clothing and equipment with a rating at least equal to the estimated exposure. Utilities use the tables in 1910.269 Appendix E and the NESC, or software, for overhead lines. **IEEE 1584** is the standard method for calculating incident energy in enclosed equipment and premises systems. **NFPA 70E** sets workplace practices for premises equipment.

**Boundaries**
- The **arc flash boundary** is the distance from the arc where incident energy falls to 1.2 cal/cm². Inside it, arc-rated protection is required.
- **Shock approach boundaries** (limited and restricted approach in NFPA 70E; minimum approach distances in OSHA 1910.269) control how close workers can come to exposed energized parts.

**Protective equipment**
**Arc-rated (AR) clothing** is tested and labeled with an arc rating in cal/cm², as ATPV or EBT. The rating must meet or exceed the incident energy. Layers add protection. Garments that can melt or ignite, such as many synthetics, must not be worn under arc-rated outer layers, because they can melt into burns.

A full kit for high incident energy includes an arc-rated face shield or hood, balaclava, arc-rated jacket and pants or coverall, rubber insulating gloves with leather protectors, hearing protection, and leather footwear.

**Labeling**
Equipment that has been studied, such as pad-mounted switchgear and substation cabinets, carries labels showing the incident energy or PPE category at a working distance, the arc flash boundary, the nominal voltage, and shock boundaries. When the system changes (new transformer, different protection settings), the study and labels must be updated.

**How the control room reduces the hazard**
Because incident energy depends so heavily on clearing time, protection settings matter:
- **Non-reclose (hot-line tag):** blocks automatic reclosing during energized work, so a contact or flash doesn't get hit again by a reclose.
- **Maintenance or "arc flash reduction" settings:** some utilities enable faster instantaneous tripping on a feeder while crews work on it, cutting incident energy.

The operator applies these when the crew asks, confirms them on the radio before work starts, and removes them only when the crew releases them.

**Field practices that reduce exposure**
Work de-energized whenever possible. Use remote racking and switching. Stand to the side of cabinet doors. Use hot sticks to increase working distance. Plan the job so the fewest people are in the line of fire.`,

  m13: `**Why switching discipline exists**
Switching changes what's energized and what isn't. A single wrong step (the wrong switch, the right switch at the wrong time, a step skipped) can put voltage on a crew, drop a hospital, or close a feeder into a fault. Every utility's switching rules come from accidents. They feel slow and formal because they are meant to be.

**Industry standards**
OSHA 1910.269(m) sets federal requirements for de-energizing transmission and distribution lines and equipment for employee protection: a designated employee in charge of the clearance, a request for the clearance, opening and tagging of disconnecting means, testing, grounding, and an orderly release. OSHA 1910.147 covers lockout/tagout for general industry. Utilities write detailed switching and tagging procedures that implement these rules.

**The switching order**
A switching order lists, step by step:
- The device (by its unique number).
- The action (open, close, apply hold tag, remove tag, place on non-reclose, rack out).
- The location.
- Who performs it.
- The time it was performed, filled in as the work happens.

Orders are written ahead of time for planned work and checked by a second qualified person. Isolation comes first, then tagging, then the clearance. Restoration is a separate order, written before work begins, so it isn't improvised at the end of a long day.

**Three-way communication**
Each step goes out the same way:
1. The operator reads the step exactly as written.
2. The person performing it repeats it back word for word.
3. The operator confirms "That's correct" or corrects it.
4. The crew performs the step and reports it complete, with the time.

Never combine steps on the radio to save time. Never let a crew perform from memory. If the repeat-back is wrong, say "negative" and read the step again.

**Tags**
A **hold tag** (or do-not-operate tag) on a device means it must not be operated under any circumstances while the tag is on. It names the clearance number and the holder. Only the person authorized, usually after the clearance holder releases, may remove it.

Other tags include **information** or **caution** tags (abnormal conditions to know about) and **hot-line** or **non-reclose** tags (automatic reclosing blocked for energized work).

**Clearances**
A clearance is a guarantee to a named person that a defined section of the system is isolated from every source and will stay that way until they release it. The section is bounded by open, tagged points. The holder is responsible for test and ground and for every person working under the clearance. Several crews may work under one clearance only if the utility's rules allow it and each is accounted for, or each may have its own.

**Loop switching**
Closing a normally open tie while both sides are energized creates a loop. Before closing:
- Confirm both sides are in phase (phasing check if the tie is new or the system has changed).
- Confirm voltages are close.
- Confirm the circulating current won't overload anything.
Then close the tie and open the other point to break the loop. Mark loop closures clearly on the order.

**Common errors and how rules catch them**
- **Wrong device:** unique device numbers, repeat-back, and verifying the number at the device.
- **Wrong action:** reading the action explicitly on every step.
- **Skipped step:** performing and reporting one step at a time.
- **Out-of-order step:** written orders with isolation before grounding.
- **Closing into a clearance:** hold tags and a control room that checks tags before every close.

**In Sparks Command**
Switching Operations includes an intentionally wrong repeat-back. The sim blocks tagged devices, flags out-of-order steps, and records any close into a clearance or fault as a violation.`,

  m14: `**Why after the storm is dangerous**
The period right after a major storm is one of the most dangerous times in line work. Damage is widespread and unfamiliar, circuits are tangled, crews are tired and working long hours, many are from outside the area, customers run generators, and the system is in an abnormal state that changes every hour.

**Electrical review**
Before the work starts, take stock:
- Which breakers and reclosers locked out, and which reclosed successfully?
- Which sections are known de-energized, and which are only assumed to be?
- Where are wires down, and who is standing by them?
- Which switches are open, which are tagged, and which ties are closed temporarily?
- Where could backfeed come from: generators, solar, a neighboring feeder through a closed tie?

**Line identification**
Storms move things. A tree can drop one circuit's conductor onto another's; a broken pole can swing a line across a street; underbuild circuits on joint poles can be confused. Before work, crews must positively identify the line: trace it from a known point, read pole and device tags, compare with maps, and use identification or phasing tools when circuits share structures. Never identify a line by location alone.

**Post-storm hazards**
- **Downed conductors:** may be energized, may become energized when someone closes a switch elsewhere, and may energize fences, puddles and vehicles.
- **Backfeed:** from portable generators, standby generators with failed transfer switches, and solar with failed anti-islanding.
- **Crossed circuits:** contact between a de-energized line and an energized one.
- **Stored mechanical energy:** conductors and guys under tension in tangled trees and broken poles can release violently.
- **Damaged structures:** cracked poles and broken crossarms that may fall.
- **Environment:** flooding, debris, unstable ground, darkness and fatigue.

**Safety measures**
- Treat every line as energized until it is tested and grounded.
- Stand by every wire down until it is made safe; keep the public back.
- Test before touch, every time, even on lines the control room opened.
- Ground at the work location.
- Use proper rigging for broken poles and tangled conductors.
- Manage fatigue: enforce rest periods.

**Working with visiting crews**
Mutual-aid and contractor crews are essential after major storms, but they don't know your system. Brief them on voltages, grounding and neutral practices, device numbering, radio procedures and switching and tagging rules. Assign local guides where possible. Read every switching step slowly and insist on full repeat-backs.

**The operator's job**
- Keep an accurate, current list of wires down, crews, clearances and abnormal switching.
- Don't re-energize to "see what's left" while crews are patrolling.
- Before closing anything, confirm no crew or wire down is in the section.
- Document every action. After a storm, the logs are how you return the system to normal and learn for next time.`,
};
