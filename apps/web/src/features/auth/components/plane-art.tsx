export type PlaneTone = 'blue' | 'lime' | 'graphite';

function FlowArt() {
  return (
    <>
      <rect
        x="8"
        y="30"
        width="80"
        height="60"
        rx="4"
        className="fill-coconut"
      />
      <rect
        x="8"
        y="22"
        width="34"
        height="12"
        rx="3"
        className="fill-coconut"
      />
      <circle cx="48" cy="60" r="14" className="fill-primary" />
      <path
        d="M96 60h40M128 48l12 12-12 12"
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-coconut"
      />
      <rect
        x="148"
        y="30"
        width="64"
        height="60"
        rx="30"
        className="fill-graphite"
      />
      <rect
        x="166"
        y="48"
        width="28"
        height="24"
        rx="4"
        className="fill-warning"
      />
    </>
  );
}

function MailArt() {
  return (
    <>
      <rect
        x="40"
        y="26"
        width="140"
        height="80"
        rx="4"
        className="fill-success"
      />
      <path
        d="M40 30l70 46 70-46"
        fill="none"
        strokeWidth="6"
        strokeLinejoin="round"
        className="stroke-success-subtle"
      />
      <circle cx="176" cy="30" r="18" className="fill-coconut" />
      <path
        d="M168 30l6 6 11-12"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-success"
      />
    </>
  );
}

function ServicesArt() {
  return (
    <>
      <rect
        x="10"
        y="34"
        width="56"
        height="56"
        rx="4"
        className="fill-primary"
      />
      <rect
        x="82"
        y="34"
        width="56"
        height="56"
        rx="28"
        className="fill-coconut"
      />
      <rect
        x="154"
        y="34"
        width="56"
        height="56"
        rx="4"
        className="fill-warning"
      />
      <path
        d="M66 62h16M138 62h16"
        strokeWidth="5"
        className="stroke-coconut"
      />
    </>
  );
}

const ART = { blue: FlowArt, lime: MailArt, graphite: ServicesArt } as const;

export function PlaneArt({ tone }: { tone: PlaneTone }) {
  const Art = ART[tone];

  return (
    <svg
      viewBox="0 0 220 120"
      aria-hidden="true"
      className="hidden w-full max-w-sm md:block"
    >
      <Art />
    </svg>
  );
}
