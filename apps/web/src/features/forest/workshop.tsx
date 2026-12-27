/** Mái che, vách gỗ ghim bản đồ và vài bản phác. */
const Shelter = () => (
  <>
    <path className="wood-dark" d="M-176 -262L168 -318V-34H-176Z" />
    <path
      className="wood-seam"
      d="M-176 -214L168 -262V-259L-176 -211ZM-176 -166L168 -206V-203L-176 -163ZM-176 -118L168 -150V-147L-176 -115ZM-176 -74L168 -96V-93L-176 -71Z"
    />
    <use href="#glow-warm" x="0" y="0" transform="translate(34 -190) scale(1.9 1.35)" />
    <g transform="rotate(-4 -92 -170)">
      <path
        className="map-paper"
        d="M-146 -208C-120 -212 -74 -206 -40 -210L-38 -138C-72 -134 -116 -140 -144 -136Z"
      />
      <path
        className="map-ink"
        d="M-134 -152C-118 -176 -104 -160 -92 -178C-82 -192 -64 -188 -52 -196M-126 -196L-114 -190M-74 -156L-60 -150"
      />
      <path className="map-cross" d="M-56 -200L-48 -192M-48 -200L-56 -192" />
    </g>
    <g transform="rotate(5 110 -196)">
      <path className="map-paper" d="M88 -226H130V-168H88Z" />
      <path className="map-ink" d="M96 -178L108 -202L122 -180M100 -214H120M108 -202V-176" />
    </g>
    <path className="map-paper" transform="rotate(-7 66 -216)" d="M48 -240H80V-196H48Z" />
    <path
      className="map-ink"
      transform="rotate(-7 66 -216)"
      d="M54 -230L62 -222L72 -232M62 -222L66 -206"
    />
    <path d="M-194 -270H-178L-176 4H-196ZM166 -330H182L186 4H166Z" />
    <path d="M-236 -262L-214 -290C-90 -306 60 -330 204 -362L238 -322C90 -292 -70 -268 -236 -240Z" />
    <path
      className="roof-rim"
      d="M-214 -290C-90 -306 60 -330 204 -362L207 -358C62 -326 -90 -302 -217 -286Z"
    />
  </>
);

/** Bàn gỗ với cuốn sổ đang mở, chồng sách và ống bút. */
const Desk = () => (
  <>
    <path className="wood-warm" d="M-150 -108L142 -112L148 -98L-156 -94Z" />
    <path className="wood-lit" d="M-150 -108L142 -112L143 -109L-151 -105Z" />
    <path className="wood-dark" d="M-156 -94L148 -98V-90L-156 -86Z" />
    <path d="M-128 -88H-116L-132 4H-146ZM-116 -88H-104L-88 4H-102ZM104 -92H116L100 4H86ZM116 -92H128L144 4H130ZM-128 -44H-104V-38H-130ZM102 -46H130V-40H100Z" />
    <path className="book-navy" d="M-140 -120H-84V-108H-140Z" />
    <path className="book-red" d="M-134 -131H-88V-120H-134Z" />
    <path className="wood-warm" d="M-138 -141H-92V-131H-138Z" />
    <path
      className="page-lit"
      d="M-10 -112C-24 -122 -44 -122 -62 -116L-54 -128C-38 -133 -20 -132 -8 -124C6 -133 26 -134 42 -130L52 -118C32 -123 6 -122 -10 -112Z"
    />
    <path
      className="map-ink"
      d="M-46 -124C-36 -127 -26 -127 -18 -123M4 -125C14 -129 26 -129 36 -126"
    />
    <path className="book-navy" d="M80 -140H104L101 -111H83Z" />
    <path
      className="wood-lit"
      d="M86 -140L80 -168L84 -169L90 -140ZM93 -140L95 -176H99L97 -140ZM98 -140L108 -164L112 -162L102 -140Z"
    />
  </>
);

/** Ghế đẩu vắt chiếc khăn đỏ: cậu bé vừa rời khỏi đây. */
const StoolWithScarf = () => (
  <>
    <path className="wood-warm" d="M2 -58H64L66 -49H0Z" />
    <path d="M6 -49H14L6 4H-3ZM52 -49H60L69 4H60ZM8 -26H58V-21H7Z" />
    <path
      className="scarf-cloth"
      d="M20 -63C32 -67 48 -66 56 -61C60 -44 57 -28 62 -10L45 -7C43 -22 45 -38 40 -51C33 -53 26 -53 20 -51C17 -55 17 -59 20 -63Z"
    />
    <path
      className="scarf-crease"
      d="M40 -51C45 -38 43 -22 45 -7L49 -8C48 -24 50 -40 45 -53ZM45 -7L46 -1L48 -7L50 -1L52 -8L55 -2L56 -9L60 -3L62 -10Z"
    />
  </>
);

const Telescope = () => (
  <g transform="translate(262 0)">
    <path d="M-3 -96H4L34 4H27ZM-3 -96H4L-28 4H-35ZM-2 -96H3V2H-2Z" />
    <path className="book-navy" d="M-46 -146L42 -92L34 -79L-54 -130Z" />
    <path className="roof-rim" d="M-46 -146L42 -92L40 -89L-48 -143Z" />
    <path d="M-58 -138L-44 -152L-52 -126ZM40 -96L56 -87L50 -76L33 -84Z" />
  </g>
);

const HangingLamp = () => (
  <>
    <path d="M32.5 -330H34.500V-250H32.500ZM20 -238C22 -248 28 -251 33.5 -251C39 -251 45 -248 47 -238ZM19 -202H48L46 -195H21Z" />
    <path className="lamp-pane" d="M22 -237H45L47 -203H20Z" />
    <path
      className="lamp-flame"
      d="M33.5 -229C38 -221 39 -216 37 -210C36 -207 31 -207 30 -210C28 -216 30 -222 33.5 -229Z"
    />
  </>
);

/** Xưởng nhỏ dưới mái che giữa rừng, chân cột ở (0, 0). */
export const Workshop = () => (
  <g id="workshop">
    <Shelter />
    <Telescope />
    <Desk />
    <HangingLamp />
    <StoolWithScarf />
  </g>
);
