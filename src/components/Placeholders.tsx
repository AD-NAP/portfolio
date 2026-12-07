// Temporary sections. Contact is a placeholder until it is designed (Lessons learned and Skills were dropped 07-12-2026).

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
      <section className="ph-sec" id="contact"><Tag n="04" name="Contact" />
        <h2>Say hello.</h2>
        <div className="paper r2" style={{ maxWidth: 640 }}><Lines n={2} /><div className="contact-row"><b>Email</b><b>GitHub</b><b>LinkedIn</b></div></div>
        <div className="end-sun" />
      </section>
    </div>
  );
}
