// Temporary sections, in the current portfolio's order. Every one is a placeholder until it is designed.

/** Paper cards are turned a little, in four repeating tilts. */
const tilt = (i: number) => `r${(i % 4) + 1}`;

function Tag({ n, name }: { n: string; name: string }) {
  return <div className="ph-tag"><span className="label">{n} / {name}</span><i>Placeholder</i><i>Scroll technique: TBD</i></div>;
}

/** Grey bars standing in for text: `n` lines, the last one short. */
function Lines({ n = 3 }: { n?: number }) {
  return <div className="lines">{[...Array(n - 1)].map((_, i) => <i key={i} />)}<i className="short" /></div>;
}

export function Placeholders() {
  return (
    <div id="placeholders">
      <section className="ph-sec" id="projects"><Tag n="03" name="Projects" />
        <h2>Projects</h2>
        <div className="grid4">
          {["One", "Two", "Three", "Four"].map((name, k) => (
            <div key={name} className={`paper ${tilt(k + 1)}`}>
              <span className="mini">Project 0{k + 1}</span><div className="img" style={{ marginTop: 12 }}>IMAGE</div><h3>Project {name}</h3><Lines n={2} />
            </div>
          ))}
        </div>
      </section>
      <section className="ph-sec" id="notes"><Tag n="04" name="Lessons learned" />
        <h2>Lessons learned</h2>
        <div className="grid3">
          {[1, 2, 3].map((i) => <div key={i} className={`paper ${tilt(i)}`}><span className="mini">Note 0{i}</span><h3>A lesson title</h3><Lines n={3} /></div>)}
        </div>
      </section>
      <section className="ph-sec" id="skills"><Tag n="05" name="Skills" />
        <h2>Skills</h2>
        <div className="grid3">
          {["Languages", "Frontend", "Cloud and tools"].map((g, i) => (
            <div key={g} className={`paper ${tilt(i)}`}><span className="mini">{g}</span><div className="chips">{[...Array(5)].map((_, j) => <b key={j}>Skill</b>)}</div></div>
          ))}
        </div>
      </section>
      <section className="ph-sec" id="contact"><Tag n="06" name="Contact" />
        <h2>Say hello.</h2>
        <div className="paper r2" style={{ maxWidth: 640 }}><Lines n={2} /><div className="contact-row"><b>Email</b><b>GitHub</b><b>LinkedIn</b></div></div>
        <div className="end-sun" />
      </section>
    </div>
  );
}
