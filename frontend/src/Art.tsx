export function Flight() {
  return (
    <svg
      className="flight"
      viewBox="0 0 640 200"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="far" x2=".8" y2="1">
          <stop stopColor="#dad7fc" />
          <stop offset="1" stopColor="#afaafa" />
        </linearGradient>
        <linearGradient id="middle" x2=".8" y2="1">
          <stop stopColor="#e0dbff" />
          <stop offset="1" stopColor="#9388f7" />
        </linearGradient>
        <linearGradient id="near" x2=".8" y2=".8">
          <stop stopColor="#e7e3ff" />
          <stop offset="1" stopColor="#7563ed" />
        </linearGradient>
        <linearGradient id="wing" x1="0" y1=".7" x2="1" y2=".4">
          <stop stopColor="#977bff" />
          <stop offset=".6" stopColor="#6748ee" />
          <stop offset="1" stopColor="#4525df" />
        </linearGradient>
        <linearGradient id="nose" x1="0" y1="1" x2=".7" y2="0">
          <stop stopColor="#8d79ff" />
          <stop offset="1" stopColor="#5835e8" />
        </linearGradient>
        <linearGradient id="crease" x1="0" y1="1" x2=".5" y2=".35">
          <stop stopColor="#371fb4" />
          <stop offset="1" stopColor="#3316b3" />
        </linearGradient>
        <filter id="shadow" width="160%" height="170%" x="-30%" y="-20%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="9"
            floodColor="#5744c0"
            floodOpacity=".26"
          />
        </filter>
        <g id="star">
          <path d="M0-9Q1-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9Z" />
        </g>
        <g id="cloud">
          <path d="M0 24Q0 14 15 14C16 1 35-4 42 11Q60 7 62 21Q77 20 80 24Z" />
        </g>
      </defs>
      <g className="sky">
        <circle cx="485" cy="119" r="93" fill="#fff" opacity=".23" />
        <circle
          cx="485"
          cy="119"
          r="116"
          stroke="#fff"
          strokeWidth="1.1"
          fill="none"
          opacity=".42"
        />
        <circle
          cx="485"
          cy="119"
          r="138"
          stroke="#fff"
          strokeWidth=".8"
          fill="none"
          opacity=".36"
        />
        <g fill="white">
          <use
            href="#cloud"
            transform="translate(203 54) scale(.78)"
            opacity=".8"
          />
          <use
            href="#cloud"
            transform="translate(300 112) scale(.53)"
            opacity=".8"
          />
          <use
            href="#cloud"
            transform="translate(558 69) scale(1.18)"
            opacity=".86"
          />
          <use
            href="#cloud"
            transform="translate(98 116) scale(.63)"
            opacity=".68"
          />
        </g>
        <g fill="#9688fa">
          <use href="#star" x="315" y="42" />
          <use href="#star" x="389" y="103" />
          <use href="#star" transform="translate(565 52) scale(.72)" />
          <circle cx="350" cy="73" r="2" />
          <circle cx="210" cy="97" r="2" />
        </g>
        <g fill="white">
          <use href="#star" x="258" y="113" />
          <use href="#star" x="551" y="109" />
          <use href="#star" x="380" y="28" />
        </g>
        <path
          d="M0 199 Q140 150 247 173T433 157Q506 128 540 145T640 111V200H0Z"
          fill="url(#far)"
          opacity=".68"
        />
        <path
          d="M147 200Q267 109 420 165T640 130V200"
          fill="url(#middle)"
          opacity=".56"
        />
        <path
          d="M149 200Q268 165 315 174T472 188Q504 189 560 154T640 139V200"
          fill="url(#middle)"
          opacity=".91"
        />
        <path
          d="M281 200Q343 166 430 176T572 179T640 155V201"
          fill="url(#near)"
        />
        <path
          d="M417 201Q499 196 556 173T642 180V201"
          fill="#6e5af1"
          opacity=".43"
        />
      </g>
      <path
        d="M62 187C160 174 218 133 204 112C188 88 149 145 219 151S334 132 366 96C395 59 324 61 352 106Q381 145 468 87"
        stroke="#8c74f7"
        strokeWidth="2.1"
        strokeDasharray="6 7"
        strokeLinecap="round"
        fill="none"
      />
      <g filter="url(#shadow)">
        <g className="plane">
          <path
            d="M379 62 543 25 491 145 450 104 428 124 426 83Z"
            fill="url(#wing)"
          />
          <path d="M426 83 543 25 428 124Z" fill="url(#crease)" />
          <path d="M428 124 445 94 543 25Z" fill="#b7a6ff" />
          <path d="M445 94 543 25 491 145Z" fill="url(#nose)" />
          <path d="M379 62 543 25 426 83Z" fill="#ac99ff" opacity=".4" />
          <path
            d="M379 62 543 25 426 83M445 94 543 25"
            stroke="#f8f6ff"
            strokeWidth="1.3"
            fill="none"
            opacity=".9"
          />
        </g>
      </g>
    </svg>
  );
}

export function Company({ name }: { name: string }) {
  const logo: Record<string, React.ReactNode> = {
    google: (
      <>
        <path
          fill="#4285F4"
          d="M22.6 12.25c0-.8-.07-1.57-.2-2.3H12v4.35h5.94a5.08 5.08 0 0 1-2.2 3.3l3.57 2.78c2.1-1.94 3.29-4.8 3.29-8.13Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.31-2.62l-3.57-2.78C14.76 18.25 13.5 18.64 12 18.64a6.61 6.61 0 0 1-6.22-4.58l-3.69 2.86A11.02 11.02 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.78 14.06A6.6 6.6 0 0 1 5.44 12c0-.72.12-1.42.34-2.06L2.09 7.08a11.02 11.02 0 0 0 0 9.84Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.36c1.62 0 3.06.56 4.2 1.65l3.15-3.16A10.54 10.54 0 0 0 12 1a11.02 11.02 0 0 0-9.91 6.08l3.69 2.86A6.61 6.61 0 0 1 12 5.36Z"
        />
      </>
    ),
    microsoft: ["#f25022", "#7fba00", "#00a4ef", "#ffb900"].map((fill, i) => (
      <rect
        key={fill}
        width="9.5"
        height="9.5"
        fill={fill}
        x={2 + (i % 2) * 10.5}
        y={2 + Math.floor(i / 2) * 10.5}
      />
    )),
    figma: (
      <>
        <path fill="#f24e1e" d="M12 0H8a4 4 0 0 0 0 8h4Z" />
        <path fill="#ff7262" d="M12 0h4a4 4 0 0 1 0 8h-4Z" />
        <path fill="#a259ff" d="M12 8H8a4 4 0 0 0 0 8h4Z" />
        <circle fill="#1abcfe" cx="16" cy="12" r="4" />
        <path fill="#0acf83" d="M12 16H8a4 4 0 1 0 4 4Z" />
      </>
    ),
    stripe: (
      <>
        <rect width="24" height="24" rx="5" fill="#645bff" />
        <path
          fill="#fff"
          d="M16.8 6v3.45c-1.35-.72-2.89-1.11-4.13-1.11-.9 0-1.4.25-1.4.82 0 1.64 6.05 1.03 6.05 5.47 0 2.66-2.11 4.16-5.16 4.16-1.37 0-2.97-.26-4.54-.96v-3.5c1.4.8 3.16 1.36 4.54 1.36.93 0 1.53-.23 1.53-.9 0-1.76-6.03-1.1-6.03-5.4 0-2.63 2-4.13 4.96-4.13 1.35 0 2.72.18 4.18.74Z"
        />
      </>
    ),
    spotify: (
      <>
        <circle cx="12" cy="12" r="11.6" fill="#1ed760" />
        <path
          d="M5 8Q12 6 19 9M6 12Q12 10 18 13M7 15.5Q12 14 17 16.5"
          fill="none"
          stroke="#111"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </>
    ),
  };
  const art = logo[name.toLowerCase()];
  return (
    <span className={"company " + (art ? "brand-tile" : "")} aria-hidden>
      {art ? (
        <svg viewBox="0 0 24 24">{art}</svg>
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
