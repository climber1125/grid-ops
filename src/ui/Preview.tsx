// /preview — a plain "how it works" page: the narrated walkthrough video and a way into the live tour.
import './preview.css';

export default function Preview() {
  return (
    <div className="pv">
      <header className="pvh">
        <span className="pvlogo">SME</span>
        <b>Sparks Command</b>
        <span className="sp" />
        <a href="/tour">Live tour</a>
        <a href="/">Open the simulator</a>
      </header>

      <main>
        <h1>How Sparks Command works</h1>
        <p className="lead">A distribution control room simulator for training system operators and the line crews who work with them. Watch a feeder lockout handled start to finish, with the crew radio, the switching and the clearance. About four minutes.</p>

        <video className="pvvid" src="/tour/sparks-command-tour.mp4" poster="/tour/poster.jpg" controls playsInline preload="metadata" />

        <div className="pvbtns">
          <a className="pvgo" href="/tour">▶ Watch it live in the simulator</a>
          <a className="pvghost" href="/">Run a scenario yourself</a>
        </div>

        <section className="pvgrid">
          <div><h3>A living system</h3><p>Three substations, six feeders and about four thousand customers, with real power flow, load and protection. Breakers trip, reclosers operate, and the map shows what's energized.</p></div>
          <div><h3>Crews on the radio</h3><p>Dispatch by voice or by tap. Crews drive, patrol, report what they find and talk back in their own voices, using 10-codes and repeat-backs.</p></div>
          <div><h3>Switching discipline</h3><p>Written switching orders, step-by-step repeat-back and confirm, SCADA control from the one-line, and clearances issued only on an isolated, dead section.</p></div>
          <div><h3>Safety violations caught</h3><p>Energize a faulted section or close into a clearance, and the sim records it, the same as an incident review would.</p></div>
          <div><h3>Debrief on facts</h3><p>Every scenario ends in an after-action report: dispatch times, customer minutes out, objectives met or missed, and every violation with a timestamp.</p></div>
          <div><h3>Scenarios and exercises</h3><p>Normal operations, feeder lockout, storm response, critical facility, communications failure, electrical contact rescue, plus an exercise builder for instructors.</p></div>
        </section>

        <section className="pvdev">
          <div className="pvkick">Now in development</div>
          <h2>Your yard. Your crews.</h2>
          <p>Your own training yard built into the map, with real crews in the field: phones in their pockets, tags on the poles, switching orders sent to the truck, and clearances requested from the pole. The control room and the yard running the same exercise.</p>
        </section>

        <p className="pvfoot">Runs in a browser on a laptop, across a multi-monitor control room, or on a phone.</p>
      </main>
    </div>
  );
}
