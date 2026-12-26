/** Image for the "About StackVeya" section: a developer workspace with a wireframe, an ERD and a checklist. Pure SVG/HTML, no external images. */
export function WorkspaceVisual() {
  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-[560px]" aria-hidden="true">
      <div className="absolute inset-0 rounded-[2.5rem] bg-sage-soft/40" />
      <div className="absolute -right-4 -top-4 h-28 w-28 rounded-full bg-peach/70" />
      {/* Browser with wireframe */}
      <div className="absolute left-[7%] top-[9%] w-[64%] rounded-2xl border border-sand bg-surface p-3 shadow-xl">
        <div className="mb-3 flex gap-1.5"><span className="h-2 w-2 rounded-full bg-sand" /><span className="h-2 w-2 rounded-full bg-sand" /><span className="h-2 w-2 rounded-full bg-sand" /></div>
        <div className="h-4 w-1/2 rounded bg-navy/80" />
        <div className="mt-2 h-2 w-3/4 rounded bg-sand" />
        <div className="mt-1.5 h-2 w-2/3 rounded bg-sand" />
        <div className="mt-3 h-6 w-24 rounded-full bg-terracotta" />
        <div className="mt-4 grid grid-cols-3 gap-2">{[0, 1, 2].map(i => <div key={i} className="h-14 rounded-lg border border-sand bg-pale" />)}</div>
      </div>
      {/* ERD */}
      <div className="absolute bottom-[8%] right-[6%] w-[52%] rounded-2xl border border-sand bg-surface p-4 shadow-xl">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">ERD</p>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 rounded-lg border border-sand text-[11px]"><div className="rounded-t-lg bg-navy px-2 py-1 font-bold text-white">students</div><div className="px-2 py-1 text-ink">id (PK)<br />name</div></div>
          <div className="h-px w-5 bg-terracotta" />
          <div className="flex-1 rounded-lg border border-sand text-[11px]"><div className="rounded-t-lg bg-terracotta-dark px-2 py-1 font-bold text-white">bookings</div><div className="px-2 py-1 text-ink">id (PK)<br />student_id (FK)</div></div>
        </div>
      </div>
      {/* Checklist */}
      <div className="absolute bottom-[14%] left-[4%] w-[40%] rounded-2xl border border-sand bg-surface p-4 shadow-xl">
        {["Requirements", "Wireframes", "API tested"].map((item, i) => (
          <p key={item} className="flex items-center gap-2 py-1 text-xs font-semibold text-navy">
            <span className={`grid h-4 w-4 place-items-center rounded ${i < 2 ? "bg-sage text-ink" : "border border-sand"}`}>{i < 2 ? "✓" : ""}</span>{item}
          </p>
        ))}
      </div>
    </div>
  );
}
