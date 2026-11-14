import { useState, useEffect } from 'react';
import { Phone, AlertTriangle, Heart, Clock, Play, Pause, RotateCcw } from 'lucide-react';

const HOTLINES = [
  { name: 'National Tele-MANAS (India)', number: '14416', description: '24/7 Government Tele-Mental Health Programme. Free, confidential counselling.', available: '24/7' },
  { name: 'KIRAN Mental Health Helpline', number: '1800-599-0019', description: 'Ministry of Social Justice & Empowerment 24/7 toll-free helpline.', available: '24/7' },
  { name: 'Vandrevala Foundation', number: '+919999666555', description: '24/7 free clinical counseling & emotional distress support across India.', available: '24/7' },
  { name: 'iCall Psychosocial Helpline (TISS)', number: '9152987821', description: 'Psychosocial support by trained professionals at TISS. Mon–Sat 8am–10pm.', available: '8am – 10pm' },
  { name: 'NIMHANS Helpline', number: '080-46110007', description: 'National Institute of Mental Health and Neurosciences crisis line.', available: '24/7' },
];

const CrisisSupportPage = () => {
  // Mindful breathing exercise timer state (Part 3 requirement)
  const [breathingActive, setBreathingActive] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0); // 0: Inhale (4s), 1: Hold (4s), 2: Exhale (4s), 3: Rest (4s)
  const [secondsLeft, setSecondsLeft] = useState(4);

  const PHASES = [
    { label: 'Gently Inhale...', instruction: 'Fill your lungs with slow, calm air.' },
    { label: 'Hold Gently...', instruction: 'Rest in this still, quiet space.' },
    { label: 'Slowly Exhale...', instruction: 'Release all tension and tightness.' },
    { label: 'Rest & Pause...', instruction: 'Notice the peace in your breath.' },
  ];

  useEffect(() => {
    if (!breathingActive) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhaseIndex((p) => (p + 1) % 4);
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [breathingActive]);

  const resetBreathing = () => {
    setBreathingActive(false);
    setPhaseIndex(0);
    setSecondsLeft(4);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ── Emergency Reassurance Banner ── */}
      <section className="relative rounded-2xl p-6 sm:p-8 overflow-hidden bg-[#B35638] dark:bg-[#8D3B23] text-white border border-[#B35638]/40 shadow-sm">
        <div className="relative z-10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={20} className="text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
              You Are Safe & Not Alone
            </h1>
          </div>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
            If you are in immediate physical danger, feeling overwhelmed, or experiencing thoughts of self-harm, please reach out to professional emergency personnel immediately. There are caring individuals waiting to listen without judgment.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="tel:112"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#B35638] font-bold text-sm hover:bg-[#FBFBF9] transition-colors shadow-xs min-h-[44px]"
            >
              <Phone size={16} />
              <span>Call Emergency: 112</span>
            </a>
            <a
              href="tel:14416"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-medium text-sm transition-colors min-h-[44px]"
            >
              <Phone size={16} />
              <span>Tele-MANAS (14416)</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── Interactive Mindful Breathing Exercise (Audio/Timer Resilience) ── */}
      <section className="mindful-card p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-2">
              <Heart size={20} className="text-[#2E5A44] dark:text-[#528D6D]" />
              Box Breathing Grounding Space
            </h2>
            <p className="text-xs sm:text-sm text-[#586860] dark:text-[#94A39A] mt-0.5">
              Follow the rhythmic 4-4-4-4 tempo to downregulate your nervous system and soothe acute distress.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setBreathingActive((a) => !a)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-xs font-semibold transition-colors min-h-[44px]"
            >
              {breathingActive ? <Pause size={14} /> : <Play size={14} />}
              <span>{breathingActive ? 'Pause' : 'Start Breathing'}</span>
            </button>
            <button
              onClick={resetBreathing}
              className="p-2.5 rounded-xl border border-[rgba(30,41,35,0.1)] dark:border-[rgba(255,255,255,0.1)] text-[#586860] dark:text-[#94A39A] hover:bg-[#F4F2EC] dark:hover:bg-[#18201D] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Reset"
              aria-label="Reset timer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* Breathing Animation Canvas */}
        <div className="py-8 flex flex-col items-center justify-center text-center space-y-4">
          <div
            className={`w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-1000 border-2 ${
              breathingActive
                ? 'scale-110 bg-[#EBF2ED] dark:bg-[#222B27] border-[#2E5A44] dark:border-[#528D6D] shadow-md shadow-[#2E5A44]/10'
                : 'bg-[#F4F2EC] dark:bg-[#18201D] border-[rgba(30,41,35,0.1)] dark:border-[rgba(255,255,255,0.1)]'
            }`}
          >
            <span className="text-3xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
              {secondsLeft}s
            </span>
            <span className="text-xs font-medium text-[#2E5A44] dark:text-[#528D6D]">
              {PHASES[phaseIndex].label}
            </span>
          </div>
          <p className="text-xs text-[#8E9E96] max-w-xs">
            {PHASES[phaseIndex].instruction}
          </p>
        </div>
      </section>

      {/* ── 24/7 Verified Indian Crisis Lines ── */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8] flex items-center gap-2">
            <Phone size={20} className="text-[#2E5A44] dark:text-[#528D6D]" />
            Direct Support Helplines
          </h2>
          <p className="text-xs sm:text-sm text-[#586860] dark:text-[#94A39A] mt-0.5">
            Free, confidential, and staffed by compassionate professionals.
          </p>
        </div>

        <div className="space-y-3">
          {HOTLINES.map((h) => (
            <div
              key={h.name}
              className="mindful-card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Phone size={20} />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                      {h.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E5A44] dark:text-[#528D6D] bg-[#EBF2ED] dark:bg-[#222B27] px-2 py-0.5 rounded-full">
                      <Clock size={11} />
                      {h.available}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#586860] dark:text-[#94A39A]">
                    {h.description}
                  </p>
                </div>
              </div>

              <a
                href={`tel:${h.number.replace(/\s+/g, '')}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs w-full sm:w-auto min-h-[44px]"
              >
                <Phone size={14} />
                <span>Call {h.number}</span>
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* ── Grounding Techniques ── */}
      <section className="space-y-4">
        <h2 className="text-xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
          5-4-3-2-1 Grounding Method
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {[
            { count: '5', label: 'See', desc: '5 things around you' },
            { count: '4', label: 'Feel', desc: '4 textures you touch' },
            { count: '3', label: 'Hear', desc: '3 distinct sounds' },
            { count: '2', label: 'Smell', desc: '2 scents nearby' },
            { count: '1', label: 'Taste', desc: '1 physical sensation' },
          ].map(({ count, label, desc }) => (
            <div
              key={count}
              className="mindful-card p-4 text-center space-y-1 bg-[#F4F2EC] dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)]"
            >
              <span className="text-xl font-serif font-bold text-[#2E5A44] dark:text-[#528D6D]">
                {count}
              </span>
              <p className="text-xs font-semibold text-[#1C2420] dark:text-[#EDEDE8]">{label}</p>
              <p className="text-[11px] text-[#8E9E96]">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default CrisisSupportPage;
