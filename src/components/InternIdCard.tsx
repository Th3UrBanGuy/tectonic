import { useRef, useState } from 'react';
import { BadgeCheck, Building2, CalendarDays, Layers } from 'lucide-react';
import { TectonicBrandLogo } from './TectonicBrandLogo';

export interface InternIdCardData {
  fullName: string;
  internCode: string;
  roleTitle: string;
  wing: string;
  track: string;
  cohort: string;
  photoUrl: string | null;
  issuedAt: string;
  status: string;
}

/**
 * Hanging intern ID card: a lanyard (ফিতা) with clip, the card swinging
 * gently like a real badge. Drag it sideways and it swings back.
 */
export function InternIdCard({ data }: { data: InternIdCardData }) {
  const [swing, setSwing] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);

  const initials = data.fullName
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const issued = data.issuedAt
    ? new Date(data.issuedAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
  // Deterministic barcode stripes from the intern code.
  const bars = Array.from(data.internCode).flatMap((ch) => {
    const code = ch.charCodeAt(0);
    return [1 + (code % 3), 1 + ((code >> 2) % 2), 1 + ((code >> 4) % 3)];
  });

  return (
    <div className="flex flex-col items-center select-none">
      <div
        className="origin-top"
        style={{
          transform: `rotate(${swing}deg)`,
          transition: dragging
            ? 'none'
            : 'transform 1.1s cubic-bezier(0.22, 1.4, 0.36, 1)',
        }}
        onPointerDown={(e) => {
          setDragging(true);
          startX.current = e.clientX;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          const dx = e.clientX - startX.current;
          setSwing(Math.max(-16, Math.min(16, dx / 9)));
        }}
        onPointerUp={() => {
          setDragging(false);
          setSwing(0);
        }}
        onPointerCancel={() => {
          setDragging(false);
          setSwing(0);
        }}
      >
        {/* Lanyard straps */}
        <div className="relative mx-auto h-28 w-40" aria-hidden="true">
          <div className="absolute top-0 left-1/2 h-full w-3.5 origin-top -translate-x-[26px] rotate-[13deg] rounded-b bg-gradient-to-b from-teal-700 via-teal-600 to-teal-500 shadow-inner" />
          <div className="absolute top-0 left-1/2 h-full w-3.5 origin-top translate-x-[12px] -rotate-[13deg] rounded-b bg-gradient-to-b from-teal-700 via-teal-600 to-teal-500 shadow-inner" />
          <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-md bg-slate-800 px-2 py-1 shadow-md">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            <span className="font-mono text-[7px] font-bold tracking-[0.18em] text-slate-200">
              TECTONIC
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          </div>
        </div>
        {/* Clip + slot */}
        <div className="mx-auto -mt-1 h-4 w-10 rounded-t-lg border border-slate-300 bg-gradient-to-b from-slate-100 to-slate-300 shadow-sm" aria-hidden="true" />

        {/* Card */}
        <div
          className={`relative w-[300px] overflow-hidden rounded-[22px] border border-slate-200 bg-white text-slate-900 shadow-[0_30px_60px_rgba(2,6,23,0.28)] ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          role="img"
          aria-label={`Intern ID card for ${data.fullName}, ${data.internCode}`}
        >
          <div className="bg-gradient-to-br from-[#0a0a0a] via-[#0d2b2b] to-teal-700 px-5 pt-4 pb-14 text-white">
            <div className="flex items-center justify-between">
              <TectonicBrandLogo variant="compact" inverted />
              <span className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-[9px] font-bold tracking-[0.16em]">
                INTERN
              </span>
            </div>
          </div>

          <div className="relative px-5 pb-5">
            <div className="-mt-12 flex items-end justify-between">
              {data.photoUrl ? (
                <img
                  src={data.photoUrl}
                  alt=""
                  className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow-lg"
                  draggable={false}
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-teal-500 to-emerald-700 text-3xl font-black text-white shadow-lg">
                  {initials || 'T'}
                </div>
              )}
              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[9.5px] font-bold tracking-wide text-emerald-700 uppercase">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {data.status || 'Active'}
              </span>
            </div>

            <h3 className="mt-3 text-[19px] leading-tight font-black tracking-tight">
              {data.fullName}
            </h3>
            <p className="mt-0.5 text-[12.5px] font-semibold text-teal-700">{data.roleTitle}</p>

            <dl className="mt-4 space-y-2 text-[12px]">
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <dt className="w-16 shrink-0 font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                  Wing
                </dt>
                <dd className="font-semibold">{data.wing}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <dt className="w-16 shrink-0 font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                  Track
                </dt>
                <dd className="font-semibold">{data.track}</dd>
              </div>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <dt className="w-16 shrink-0 font-mono text-[10px] tracking-wide text-slate-400 uppercase">
                  Cohort
                </dt>
                <dd className="font-semibold">
                  {data.cohort} · Issued {issued}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-dashed border-slate-200 pt-3.5">
              <div className="flex h-9 items-stretch gap-[2px]" aria-hidden="true">
                {bars.map((width, i) => (
                  <span
                    key={i}
                    className={i % 2 === 0 ? 'bg-slate-900' : 'bg-transparent'}
                    style={{ width: `${width * 2}px` }}
                  />
                ))}
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] font-bold tracking-[0.22em] text-slate-700">
                <span>{data.internCode}</span>
                <span className="tracking-normal text-slate-400">tect0nic.com</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 font-mono text-[10.5px] text-slate-400">Drag the card — it swings.</p>
    </div>
  );
}
