import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe,
  LayoutDashboard,
  Monitor,
  Play,
  Smartphone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import {
  DECK_BATCH_SIZE,
  getBatchForProjectIndex,
  getBatchSlice,
  stepDeckIndex,
} from '../utils/fanDeck';
import { ProjectCardArtwork } from './ProjectCardArtwork';

type SheetView = 'mobile' | 'pc' | 'live';

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}


function LiveDemoPanels({ project }: { project: { links?: { previewNormalUrl?: string; previewAdminUrl?: string } } }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full bg-white px-7 text-[13px] font-semibold text-[#101114] shadow-lg transition-transform hover:scale-[1.03] active:scale-95"><Play className="h-4 w-4" />Live Demo</button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="p" initial={{opacity:0,height:0,y:-8}} animate={{opacity:1,height:'auto',y:0}} exit={{opacity:0,height:0,y:-8}} transition={{duration:.34,ease:[0.16,1,0.3,1]}} className="overflow-hidden">
            <div className="flex w-[min(440px,84vw)] flex-col gap-2.5 pt-4">
              {([['Normal Site',Globe,project.links?.previewNormalUrl],['Admin Panel',LayoutDashboard,project.links?.previewAdminUrl]] as const).map(([label,Icon,url])=>url?(
                <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-between rounded-2xl bg-white px-4 text-[13px] font-semibold text-[#101114] shadow-lg transition-transform hover:scale-[1.015] active:scale-[0.99]"><span className="flex items-center gap-3"><Icon className="h-5 w-5"/>{label}</span><Play className="h-4 w-4"/></a>
              ):(
                <div key={label} aria-disabled="true" className="flex min-h-[48px] items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 text-[13px] font-semibold text-white/40"><span className="flex items-center gap-3"><Icon className="h-5 w-5"/>{label}</span><span className="font-mono text-[10px]">demo link admin থেকে যোগ করো</span></div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ProjectsFanSection({
  onOpenAllProjects,
}: {
  onOpenAllProjects?: () => void;
} = {}) {
  const { projects: TECTONIC_PROJECTS } = useSiteData();
  const sectionRef = useRef<HTMLElement | null>(null);
  const sheetSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const fanDragRef = useRef<{ id: number; startX: number; startProgress: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  // Sticky FAN (owner 2026-12-31): distinct from Products rail.
  // Five cards held like a hand fan — rotated around a bottom pivot,
  // overlapping. Vertical scroll rotates the fan: next card swings
  // up to centre upright+bigger, previous swings down-left.
  // Click/tap any visible card opens the sheet.
  const [progress, setProgress] = useState(0);
  const targetRef = useRef(0);
  const rafRef = useRef(0);
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const apply = () => setIsDesktop(mq.matches);
    apply(); mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
  const count = TECTONIC_PROJECTS.length;

  useEffect(() => {
    if (prefersReducedMotion || count < 2) return;
    let raf = 0;
    const tick = () => {
      rafRef.current = 0;
      setProgress((cur) => {
        const diff = targetRef.current - cur;
        if (Math.abs(diff) < 0.0004) return targetRef.current;
        rafRef.current = requestAnimationFrame(tick);
        return cur + diff * 0.085; // slower damped glide — buttery, no jump
      });
    };
    const update = () => {
      raf = 0;
      const outer = sectionRef.current;
      if (!outer) return;
      const rect = outer.getBoundingClientRect();
      const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
      targetRef.current = Math.min(1, Math.max(0, -rect.top / scrollable));
      if (!rafRef.current) rafRef.current = requestAnimationFrame(tick);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [prefersReducedMotion, count]);

  // Project Detail Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [sheetView, setSheetView] = useState<SheetView>('mobile');
  const [liveMode, setLiveMode] = useState<'choose'|'phone'|'pc'>('choose');

  // Preload photo card assets so spiral batch transitions render without decode stutter
  useEffect(() => {
    for (const p of TECTONIC_PROJECTS) {
      if (p.artwork.kind === 'photo' && p.artwork.src) {
        const img = new Image();
        img.src = p.artwork.src;
      }
    }
  }, [TECTONIC_PROJECTS]);

  useEffect(() => {
    if (!sheetOpen) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, left: b.left, right: b.right, overflow: b.overflow };
    b.position = 'fixed'; b.top = `-${y}px`; b.left = '0'; b.right = '0'; b.overflow = 'hidden';
    return () => {
      Object.assign(b, prev);
      window.scrollTo(0, y);
    };
  }, [sheetOpen]);


  const sheetBatch = useMemo(() => {
    const activeBatchIdx = getBatchForProjectIndex(activeProjectIndex, DECK_BATCH_SIZE);
    return getBatchSlice(TECTONIC_PROJECTS, activeBatchIdx, DECK_BATCH_SIZE);
  }, [TECTONIC_PROJECTS, activeProjectIndex]);

  // Sheet opens on pointerup; the click that follows lands on the
  // freshly-mounted backdrop and would instantly close it (phone tap
  // bug). Backdrop clicks within 450ms of opening are that echo.
  const sheetOpenedAtRef = useRef(0);
  const openProjectSheet = (globalIndex: number) => {
    if (suppressClickRef.current) return;
    sheetOpenedAtRef.current = Date.now();
    setActiveProjectIndex(globalIndex);
    setSheetView('mobile');
    setSheetOpen(true);
  };
  const handleBackdropClick = () => {
    if (Date.now() - sheetOpenedAtRef.current < 450) return;
    closeProjectSheet();
  };

  const closeProjectSheet = () => setSheetOpen(false);

  const stepActiveProject = (delta: 1 | -1) => {
    setActiveProjectIndex((prev) => stepDeckIndex(prev, TECTONIC_PROJECTS.length, delta));
  };

  useEffect(() => {
    const handleInspectProject = (event: Event) => {
      const customEvent = event as CustomEvent<{ projectId?: string }>;
      const targetId = customEvent.detail?.projectId;
      if (!targetId) return;
      const idx = TECTONIC_PROJECTS.findIndex((p) => p.id === targetId);
      if (idx === -1) return;
      sheetOpenedAtRef.current = Date.now();
      setActiveProjectIndex(idx);
      setSheetView('mobile');
        setSheetOpen(true);
    };

    window.addEventListener('tectonic:inspect-project', handleInspectProject);
    return () => window.removeEventListener('tectonic:inspect-project', handleInspectProject);
  }, [TECTONIC_PROJECTS]);

  useEffect(() => {
    if (!sheetOpen) return;
    // Sheet lives inside the projects section: never lock body scroll
    // (that reset the page to the main interface/top on phones).

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeProjectSheet();
      } else if (event.key === 'ArrowRight') {
        stepActiveProject(1);
      } else if (event.key === 'ArrowLeft') {
        stepActiveProject(-1);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sheetOpen, activeProjectIndex]);


  const activeRailIndex = Math.min(count - 1, Math.max(0, Math.round(progress * (count - 1))));
  const displayProject = TECTONIC_PROJECTS[activeRailIndex];
  const sheetProject = TECTONIC_PROJECTS[activeProjectIndex];


  const sheet = (
    <>
      {/* Project sheet: data on top, view buttons below, frame last.
          No long text, no Copy Spec (owner redesign 2026-12-31). */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            key="project-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleBackdropClick}
            className="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden bg-black/55 backdrop-blur-[3px] touch-none sm:items-center sm:p-4 lg:p-6"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-sheet-title"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={(e) => {
                const t = e.touches[0];
                sheetSwipeRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                const origin = sheetSwipeRef.current;
                sheetSwipeRef.current = null;
                if (!origin) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - origin.x;
                const dy = t.clientY - origin.y;
                if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  stepActiveProject(dx < 0 ? 1 : -1);
                }
              }}
              initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', stiffness: 300, damping: 34, mass: 0.9 }
              }
              style={{
                background: `radial-gradient(120% 60% at 50% 0%, ${sheetProject.artwork.accent}33 0%, transparent 55%), linear-gradient(180deg, #17181d 0%, #101114 100%)`,
              }}
              className="relative flex h-[min(96dvh,100%)] max-h-full w-full max-w-[980px] flex-col overflow-hidden rounded-t-[24px] text-white shadow-2xl sm:h-[min(94dvh,680px)] sm:rounded-[24px]"
            >
              <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" />

              {/* Left info stays; right space = phone OR small PC frame.
                  Live Demo = full-screen, back/cross returns to info. */}
              <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto text-left overscroll-contain touch-pan-y min-[900px]:flex-row min-[900px]:overflow-hidden">
                <button type="button" onClick={closeProjectSheet} aria-label="Close project detail sheet" className="absolute top-3.5 right-4 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#111111] shadow-lg transition-transform hover:scale-105 active:scale-95 min-[900px]:top-5 min-[900px]:right-6"><X className="h-4 w-4" /></button>
                <div className="flex shrink-0 flex-col px-5 pt-4 pb-1 sm:px-7 min-[900px]:w-[48%] min-[900px]:overflow-y-auto min-[900px]:px-8 min-[900px]:py-7">
                  <div className="font-mono text-[10px] tracking-[0.14em] text-white/55 uppercase tabular-nums">{sheetProject.index} / {padTwo(TECTONIC_PROJECTS.length)} · {sheetProject.category}</div>
                  <h3 id="project-sheet-title" className="mt-2 pr-12 font-['Michroma',sans-serif] text-[clamp(18px,5vw,24px)] leading-[1.15] font-normal tracking-[0.02em] uppercase [text-wrap:balance] min-[900px]:pr-0 min-[900px]:text-[clamp(22px,2.6vw,30px)]">{sheetProject.title}</h3>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-white/70">
                    <span className="font-semibold text-white">{sheetProject.client}</span><span className="text-white/30">·</span><span>{sheetProject.year}</span><span className="text-white/30">·</span><span>{sheetProject.duration}</span>
                    <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold text-[#101114]" style={{backgroundColor:sheetProject.artwork.accent}}>{sheetProject.headlineMetric}</span>
                  </div>
                  <p className="mt-3 max-w-[48ch] text-[12.5px] leading-[1.65] text-white/75 sm:text-[13px]">{sheetProject.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{sheetProject.techStack.map(t=><span key={t} className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[9.5px] text-white/75">{t}</span>)}</div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-5" role="tablist" aria-label="Project view">
                    <button type="button" role="tab" aria-selected={sheetView==='mobile'} onClick={()=>setSheetView('mobile')} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] sm:px-5 sm:text-[12.5px] font-semibold shadow-lg transition-all hover:scale-[1.03] active:scale-95 ${sheetView==='mobile'?'bg-white text-[#101114]':'border border-white/25 bg-white/8 text-white hover:bg-white/15'}`}><Smartphone className="h-4 w-4"/>Phone View</button>
                    <button type="button" role="tab" aria-selected={sheetView==='pc'} onClick={()=>setSheetView('pc')} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] sm:px-5 sm:text-[12.5px] font-semibold shadow-lg transition-all hover:scale-[1.03] active:scale-95 ${sheetView==='pc'?'bg-white text-[#101114]':'border border-white/25 bg-white/8 text-white hover:bg-white/15'}`}><Monitor className="h-4 w-4"/>PC View</button>
                    <button type="button" onClick={()=>{setLiveMode('choose');setSheetView('live');}} className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] sm:px-5 sm:text-[12.5px] font-semibold text-[#101114] shadow-lg transition-transform hover:scale-[1.03] active:scale-95" style={{backgroundColor:sheetProject.artwork.accent}}><Play className="h-4 w-4"/>Live Demo</button>
                  </div>
                </div>

                {/* Allocated right space — same box for phone and PC frame */}
                <div className="relative flex min-h-[min(340px,44dvh)] shrink-0 items-center justify-center px-5 pt-3 pb-5 min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:shrink min-[900px]:px-6 min-[900px]:py-6">
                  <div aria-hidden="true" className="pointer-events-none absolute h-[62%] w-[62%] rounded-full opacity-25 blur-3xl" style={{backgroundColor:sheetProject.artwork.accent}} />
                  <AnimatePresence mode="wait" initial={false}>
                    {sheetView==='pc' ? (
                      <motion.div key="pc" initial={{opacity:0,scale:.94,y:14,rotateX:6}} animate={{opacity:1,scale:1,y:0,rotateX:0}} exit={{opacity:0,scale:.96,y:-10}} transition={{duration:.42,ease:[0.16,1,0.3,1]}} className="relative w-[min(430px,88vw)]">
                        <div className="relative overflow-hidden rounded-xl border border-white/20 bg-[#14151a] shadow-[0_24px_50px_rgba(0,0,0,0.55)] ring-1 ring-black/40">
                          <div aria-hidden="true" className="flex h-7 items-center gap-1.5 bg-[#1d1e24] px-3"><span className="h-2 w-2 rounded-full bg-[#ff5f57]"/><span className="h-2 w-2 rounded-full bg-[#febc2e]"/><span className="h-2 w-2 rounded-full bg-[#28c840]"/><span className="ml-2 truncate rounded-md bg-white/8 px-2 py-0.5 font-mono text-[9px] text-white/55">{sheetProject.title}</span></div>
                          <div className="relative aspect-[16/10] w-full bg-black">
                            {sheetProject.screenshots?.pc ? <img src={sheetProject.screenshots.pc} alt={`${sheetProject.title} PC screenshot`} className="block h-full w-full object-contain"/> : <><ProjectCardArtwork project={sheetProject}/><div className="absolute inset-x-3 bottom-3 mx-auto w-fit rounded-full bg-black/70 px-3 py-1.5 text-center font-mono text-[10px] text-white">PC screenshot admin থেকে যোগ করো</div></>}
                          </div>
                        </div>
                        <div aria-hidden="true" className="mx-auto h-2.5 w-[38%] rounded-b-xl bg-gradient-to-b from-white/25 to-white/5" />
                      </motion.div>
                    ) : (
                      <motion.div key="phone" initial={{opacity:0,scale:.94,y:14}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.96,y:-10}} transition={{duration:.42,ease:[0.16,1,0.3,1]}} className="relative flex items-start justify-center gap-3 sm:gap-4">
                        {(sheetProject.screenshots?.mobile?.length?sheetProject.screenshots.mobile.slice(0,2):[undefined]).map((shot,i)=>(
                          <div key={i} className={`relative aspect-[9/19] shrink-0 ${i===1?'mt-5 hidden min-[480px]:block':''} w-[min(146px,42vw,20.5dvh)] sm:w-[min(156px,32vw,22dvh)] min-[900px]:w-[min(168px,25dvh)]`}>
                            <div aria-hidden="true" className="absolute top-[18%] -right-[2.5px] h-10 w-[3px] rounded-full bg-white/35" />
                            <div aria-hidden="true" className="absolute top-[16%] -left-[2.5px] h-6 w-[3px] rounded-full bg-white/35" />
                            <div aria-hidden="true" className="absolute top-[24%] -left-[2.5px] h-9 w-[3px] rounded-full bg-white/35" />
                            <div className="relative h-full w-full overflow-hidden rounded-[30px] bg-black p-[5px] shadow-[0_24px_48px_rgba(0,0,0,0.55),inset_0_0_0_1px_rgba(255,255,255,0.22)] ring-1 ring-white/25">
                              <div className="relative h-full w-full overflow-hidden rounded-[25px] bg-black">
                                <motion.div initial={{opacity:0,scale:1.04}} animate={{opacity:1,scale:1}} transition={{delay:.38,duration:.45,ease:[0.16,1,0.3,1]}} className="absolute inset-0">
                                {shot?<img src={shot} alt={`${sheetProject.title} mobile screenshot ${i+1}`} className="block h-full w-full object-contain"/>:<><ProjectCardArtwork project={sheetProject}/><div className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-black/70 px-2.5 py-1.5 text-center font-mono text-[9px] text-white">Mobile screenshot admin থেকে যোগ করো</div></>}
                                </motion.div>
                                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" viewBox="0 0 100 211" preserveAspectRatio="none"><motion.rect x="1.5" y="1.5" width="97" height="208" rx="16" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" initial={{pathLength:0,opacity:1}} animate={{pathLength:1,opacity:0}} transition={{pathLength:{duration:.55,ease:[0.16,1,0.3,1]},opacity:{delay:.6,duration:.3}}} /></svg>
                                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/6 to-white/14" />
                                <div aria-hidden="true" className="absolute top-1.5 left-1/2 flex h-[14px] w-14 -translate-x-1/2 items-center justify-end rounded-full bg-black pr-1.5"><span className="h-1.5 w-1.5 rounded-full bg-white/25" /></div>
                                <div aria-hidden="true" className="absolute bottom-1 left-1/2 h-[3px] w-10 -translate-x-1/2 rounded-full bg-white/45" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Demo full-screen overlay */}
                <AnimatePresence initial={false}>
                  {sheetView==='live' && (
                    <motion.div key="live-full" initial={{opacity:0,scale:.97,y:22}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.98,y:14}} transition={{duration:.4,ease:[0.16,1,0.3,1]}} className="absolute inset-0 z-40 flex flex-col overflow-y-auto px-5 py-5 sm:px-8" style={{background:`radial-gradient(110% 70% at 50% 0%, ${sheetProject.artwork.accent}40 0%, transparent 55%), linear-gradient(180deg,#17181d,#0d0e11)`}}>
                      {liveMode==='choose' && (<div className="flex items-center justify-between">
                        <button type="button" onClick={()=>setSheetView('mobile')} aria-label="Back to project info" className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/8 px-4 text-[12.5px] font-semibold text-white transition-all hover:bg-white/15 active:scale-95"><ArrowLeft className="h-4 w-4"/>Back</button>
                        <button type="button" onClick={()=>setSheetView('mobile')} aria-label="Close live demo, back to info" className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#111111] shadow-lg transition-transform hover:scale-105 active:scale-95"><X className="h-4 w-4" /></button>
                      </div>)}
                      {liveMode==='choose' ? (
                      <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center py-8">
                        <div className="font-mono text-[10px] tracking-[0.16em] text-white/55 uppercase">Live Demo</div>
                        <h4 className="mt-2 font-['Michroma',sans-serif] text-[clamp(19px,4.5vw,28px)] leading-[1.15] font-normal uppercase [text-wrap:balance]">{sheetProject.title}</h4>
                        <p className="mt-2.5 text-[12.5px] leading-relaxed text-white/70">কোন interface-এ দেখবা বেছে নাও।</p>
                        <div className="mt-6 grid grid-cols-2 gap-2.5">
                          <button type="button" onClick={()=>setLiveMode('phone')} className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-3xl bg-white px-4 text-[13.5px] font-semibold text-[#101114] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"><Smartphone className="h-7 w-7"/>Phone<span className="text-[11px] font-normal text-black/55">full interface</span></button>
                          <button type="button" onClick={()=>setLiveMode('pc')} className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-3xl border border-white/20 bg-white/8 px-4 text-[13.5px] font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"><Monitor className="h-7 w-7"/>PC<span className="text-[11px] font-normal text-white/55">full interface</span></button>
                        </div>
                        <div className="mt-2.5 flex flex-col gap-2.5">
                          {([['Normal Site',Globe,sheetProject.links?.previewNormalUrl],['Admin Panel',LayoutDashboard,sheetProject.links?.previewAdminUrl]] as const).map(([label,Icon,url])=>url?(
                            <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 text-[13px] font-semibold text-white transition-transform hover:scale-[1.01] active:scale-[0.99]"><span className="flex items-center gap-3"><Icon className="h-4 w-4"/>{label}</span><Play className="h-4 w-4"/></a>
                          ):(
                            <div key={label} aria-disabled="true" className="flex min-h-[48px] items-center justify-between rounded-2xl border border-white/10 bg-white/3 px-4 text-[13px] font-semibold text-white/35"><span className="flex items-center gap-3"><Icon className="h-4 w-4"/>{label}</span><span className="font-mono text-[10px]">demo link admin থেকে যোগ করো</span></div>
                          ))}
                        </div>
                      </div>
                      ) : (
                      <div className="relative -mx-5 -mb-5 flex flex-1 flex-col pt-4 sm:-mx-8 sm:-mb-5">
                        <button type="button" onClick={()=>setLiveMode('choose')} aria-label="Back to live demo options" className="absolute top-6 left-5 z-20 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-black/70 px-4 text-[12.5px] font-semibold text-white shadow-lg backdrop-blur-md transition-transform hover:scale-105 active:scale-95"><ArrowLeft className="h-4 w-4"/>Back</button>
                        {sheetProject.links?.previewNormalUrl ? (
                          <iframe title={`${sheetProject.title} ${liveMode} live demo`} src={sheetProject.links.previewNormalUrl} className="min-h-0 w-full flex-1 border-0 bg-white" loading="lazy" />
                        ) : (
                          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
                            <ProjectCardArtwork project={sheetProject}/>
                            <div className="absolute rounded-full bg-black/75 px-4 py-2 text-center font-mono text-[11px] text-white">{liveMode==='phone'?'Phone':'PC'} live demo link admin থেকে যোগ করো</div>
                          </div>
                        )}
                      </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ── Footer: prev / batch thumbs / next ── */}
              <div className="flex shrink-0 items-center justify-center gap-2.5 border-t border-white/10 bg-white/4 px-3 py-2.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => stepActiveProject(-1)}
                  aria-label="Previous project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/6 text-white transition-colors hover:bg-white hover:text-[#101114] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2">
                  {sheetBatch.items.map(({ item, globalIndex }) => {
                    const isCurrent = globalIndex === activeProjectIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveProjectIndex(globalIndex)}
                        aria-label={`Switch to ${item.client}`}
                        className={`h-11 w-9 cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                          isCurrent ? 'scale-105 border-white opacity-100' : 'border-transparent opacity-55 hover:opacity-95'
                        }`}
                      >
                        <ProjectCardArtwork project={item} compact />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => stepActiveProject(1)}
                  aria-label="Next project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/6 text-white transition-colors hover:bg-white hover:text-[#101114] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );


  // Rotary-dial drag (owner 2026-12-31): left-right finger/mouse drag
  // rotates the fan following the finger, both directions. Drag maps
  // to page scroll so sticky progress stays in sync; vertical scroll
  // stays native (touch-action: pan-y). A real drag suppresses the
  // card click so the sheet doesn't open after rotating.
  const onFanPointerDown = (e: React.PointerEvent) => {
    if (prefersReducedMotion || count < 2) return;
    fanDragRef.current = { id: e.pointerId, startX: e.clientX, startProgress: targetRef.current, moved: false };
  };
  const onFanPointerMove = (e: React.PointerEvent) => {
    const drag = fanDragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 8) return;
    drag.moved = true;
    const outer = sectionRef.current;
    if (!outer) return;
    const perCard = isDesktop ? 190 : 150; // px of drag per card step
    const next = Math.min(1, Math.max(0, drag.startProgress - dx / (perCard * (count - 1))));
    targetRef.current = next;
    const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
    window.scrollTo(0, outer.offsetTop + next * scrollable);
    if (!rafRef.current) {
      const tick = () => {
        rafRef.current = 0;
        setProgress((cur) => {
          const diff = targetRef.current - cur;
          if (Math.abs(diff) < 0.0004) return targetRef.current;
          rafRef.current = requestAnimationFrame(tick);
          return cur + diff * 0.22; // tighter follow while dragging
        });
      };
      rafRef.current = requestAnimationFrame(tick);
    }
  };
  const onFanPointerEnd = (e: React.PointerEvent) => {
    const drag = fanDragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => { suppressClickRef.current = false; }, 80);
    }
    fanDragRef.current = null;
  };

  const heading = (
    <div className="px-4 text-center">
      <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
        Our Featured Work · {padTwo(activeRailIndex + 1)} / {padTwo(count)}
      </p>
      <h2 id="projects-heading" className="mt-1.5 text-[17px] leading-none font-normal text-[var(--tc-ink)] sm:text-[21px]">
        Built for Impact
        <span className="mt-1.5 block font-['Michroma',sans-serif] text-[clamp(24px,3.6vw,40px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
          PROJECTS
        </span>
      </h2>
    </div>
  );

  const renderCard = (project: (typeof TECTONIC_PROJECTS)[number], i: number) => {
    // Fan geometry: continuous offset from centre slot.
    const offset = i - progress * (count - 1);
    const abs = Math.abs(offset);
    const dist = Math.min(1, abs);
    const eased = dist * dist * (3 - 2 * dist);
    const focus = prefersReducedMotion ? 1 : 1 - eased;
    const isCentre = i === activeRailIndex;
    // Fan: rotate around bottom pivot, arc drop, overlap spacing.
    const rotate = offset * (isDesktop ? 6.5 : 9);
    const tx = offset * (isDesktop ? 64 : 36);
    const ty = abs * abs * (isDesktop ? 26 : 16);
    const scale = isDesktop ? 0.82 + focus * 0.2 : 0.8 + focus * 0.2;
    const visible = abs <= 2.6;
    return (
      <button
        key={project.id}
        data-project-card
        data-focus={focus.toFixed(3)}
        type="button"
        onClick={() => openProjectSheet(i)}
        aria-label={`Open ${project.client} — ${project.title}`}
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        style={{
          transform: prefersReducedMotion
            ? undefined
            : `translate(-50%, 0) translateX(${tx}%) translateY(${ty}px) rotate(${rotate}deg) scale(${scale})`,
          transformOrigin: '50% 115%',
          opacity: prefersReducedMotion ? 1 : visible ? 0.55 + focus * 0.45 : 0,
          pointerEvents: visible ? 'auto' : 'none',
          filter: prefersReducedMotion ? undefined : `saturate(${0.75 + focus * 0.35}) brightness(${0.82 + focus * 0.18})`,
          boxShadow: `0 ${14 + focus * 30}px ${34 + focus * 50}px rgba(0,0,0,${0.18 + focus * 0.24})`,
          zIndex: Math.round((3 - abs) * 10),
          borderRadius: 'var(--tc-radius)',
          borderColor: isCentre ? project.artwork.accent : undefined,
        }}
        className="absolute top-0 left-1/2 h-[min(300px,38dvh)] [-webkit-user-drag:none] w-[min(56vw,214px)] shrink-0 cursor-pointer overflow-hidden border-2 border-[var(--tc-border)] bg-[#18191D] text-left will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)] sm:h-[min(340px,44dvh)] sm:w-[240px] lg:h-[min(344px,46dvh)] lg:w-[252px]"
      >
        <ProjectCardArtwork project={project} />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-black/80 via-black/10 to-white/14" />
        <span aria-hidden="true" className="pointer-events-none absolute -top-1 right-1 z-[6] font-['Michroma',sans-serif] text-[52px] leading-none font-bold text-white/16 select-none sm:text-[68px]">
          {project.index}
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.08em] text-white uppercase backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: project.artwork.accent }} />
          {isCentre ? 'Tap to open' : project.category}
        </span>
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 rounded-2xl border border-white/14 bg-black/42 px-3 py-2.5 text-white backdrop-blur-md">
          <span className="block truncate text-[13px] leading-tight font-bold sm:text-[15px]">{project.title}</span>
          <span className="mt-0.5 flex items-center justify-between gap-1.5">
            <span className="truncate font-mono text-[9px] tracking-[0.06em] text-white/75 uppercase sm:text-[10px]">{project.client}</span>
            <span className="shrink-0 rounded-full px-1.5 py-px font-mono text-[8.5px] font-bold text-[#101114]" style={{ backgroundColor: project.artwork.accent }}>
              {project.headlineMetric}
            </span>
          </span>
        </div>
      </button>
    );
  };

  const readout = (
    <div className="px-4 text-center">
      <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-ink)] uppercase">
        {displayProject.client} · {displayProject.headlineMetric}
      </div>
      <div className="mt-2 flex items-center justify-center gap-1.5" aria-hidden="true">
        {TECTONIC_PROJECTS.map((p, i) => (
          <span
            key={p.id}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{ width: i === activeRailIndex ? 26 : 8, backgroundColor: i === activeRailIndex ? p.artwork.accent : 'var(--tc-border)' }}
          />
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => openProjectSheet(activeRailIndex)}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-6 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] hover:bg-[var(--tc-ink)] hover:text-[var(--tc-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
        >
          Inspect {displayProject.client}
        </button>
        {onOpenAllProjects && (
          <a
            href="/portfolio"
            onClick={(event) => { event.preventDefault(); onOpenAllProjects(); }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--tc-ink)] px-6 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
          >
            View all projects as cards
          </a>
        )}
      </div>
    </div>
  );

  if (prefersReducedMotion || count < 2) {
    return (
      <>
      <section ref={sectionRef} id="projects" aria-labelledby="projects-heading" className="relative overflow-x-clip bg-[var(--tc-bg)] py-16 text-center sm:py-24">
        {heading}
        <div className="relative mx-auto mt-10 h-[360px] max-w-[900px] sm:h-[440px]">
          {TECTONIC_PROJECTS.map(renderCard)}
        </div>
        <div className="mt-4">{readout}</div>
      </section>
      {sheet}
      </>
    );
  }

  return (
    <>
      <section
        ref={sectionRef}
        id="projects"
        aria-labelledby="projects-heading"
        className="relative bg-[var(--tc-bg)] text-center"
        style={{ height: `calc(100dvh + ${(count - 1) * 48}dvh)` }}
      >
        <div className="sticky top-0 flex h-[100dvh] flex-col justify-center overflow-x-clip overflow-y-visible pt-[64px] pb-3">
          {heading}
          <div
            role="presentation"
            aria-label="Drag left or right to rotate projects"
            onPointerDown={onFanPointerDown}
            onPointerMove={onFanPointerMove}
            onPointerUp={onFanPointerEnd}
            onPointerCancel={onFanPointerEnd}
            className="relative mx-auto mt-5 h-[min(336px,41dvh)] w-full max-w-[1120px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:mt-6 sm:h-[min(382px,47dvh)] lg:max-w-[1180px]"
          >
            {/* fan pivot glow */}
            <div aria-hidden="true" className="absolute bottom-[-70px] left-1/2 h-[180px] w-[420px] -translate-x-1/2 rounded-full bg-[var(--tc-accent)] opacity-15 blur-3xl" />
            {TECTONIC_PROJECTS.map(renderCard)}
          </div>
          <div className="mt-3">{readout}</div>
        </div>
        {sheet}
      </section>
    </>
  );
}
