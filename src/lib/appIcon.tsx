/** App-Symbol: aufgeschlagenes Buch mit Haken auf Indigo-Verlauf (für Icon, Apple-Icon und Startbild) */
export function AppSymbol({ groesse, rund = 0 }: { groesse: number; rund?: number }) {
  const s = groesse;
  return (
    <div
      style={{
        width: s,
        height: s,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(140deg, #818cf8 0%, #6366f1 45%, #4338ca 100%)",
        borderRadius: rund,
      }}
    >
      <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 64 64" fill="none">
        {/* Buch */}
        <path d="M32 18c-6-4.5-14-6-22-5v34c8-1 16 .5 22 5V18z" fill="white" fillOpacity="0.95" />
        <path d="M32 18c6-4.5 14-6 22-5v34c-8-1-16 .5-22 5V18z" fill="white" fillOpacity="0.75" />
        <path d="M32 18v34" stroke="#4338ca" strokeOpacity="0.35" strokeWidth="1.5" />
        {/* Haken */}
        <circle cx="47" cy="45" r="11" fill="#10b981" stroke="white" strokeWidth="3" />
        <path d="M42 45.5l3.5 3.5 6.5-7" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
