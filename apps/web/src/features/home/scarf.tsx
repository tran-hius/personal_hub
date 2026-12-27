import { LONG_TAIL, SHORT_TAIL, type ScarfTail } from './scarf-paths.ts';

type ClothProps = { poses: readonly string[]; className: string; seconds: number | null };

/** Một lớp vải. Có `seconds` thì lần lượt đổi qua các dáng, hết một vòng trong chừng ấy giây. */
const Cloth = ({ poses, className, seconds }: ClothProps) => (
  <path className={className} d={poses[0]}>
    {seconds !== null && (
      <animate
        attributeName="d"
        dur={`${seconds}s`}
        repeatCount="indefinite"
        values={[...poses, poses[0]].join(';')}
      />
    )}
  </path>
);

type TailProps = { tail: ScarfTail; tone: string; shade: string; seconds: number | null };

const Tail = ({ tail, tone, shade, seconds }: TailProps) => (
  <g>
    <Cloth poses={tail.fringe} className="scarf-fold" seconds={seconds} />
    <Cloth poses={tail.cloth} className={tone} seconds={seconds} />
    <Cloth poses={tail.underside} className={shade} seconds={seconds} />
    <Cloth poses={tail.folds} className="scarf-fold" seconds={seconds} />
    <Cloth poses={tail.highlights} className="scarf-light" seconds={seconds} />
  </g>
);

/** Khăn len đỏ: hai vòng quấn quanh cổ, hai đuôi bay ngược chiều gió. */
export const Scarf = ({ isWindy }: { isWindy: boolean }) => (
  <g className="red-scarf">
    <Tail tail={SHORT_TAIL} tone="scarf-back" shade="scarf-fold" seconds={isWindy ? 2.7 : null} />
    <Tail tail={LONG_TAIL} tone="scarf-base" shade="scarf-low" seconds={isWindy ? 3.3 : null} />
    <g>
      <path
        className="scarf-low"
        d="M1165.2 78.2C1164.6 84.6 1170 91.2 1178.6 91.8C1187.4 92.4 1195 88.4 1196 81.4C1196.4 77.6 1193.6 75.4 1190.6 76.8C1185.4 80.6 1175.4 80.8 1170 76.6C1167.8 74.8 1165.4 75.4 1165.2 78.2Z"
      />
      <path
        className="scarf-shade"
        d="M1166.8 81.4C1170.4 86 1175.4 87.4 1181 86.8C1187 86.2 1191.8 83.6 1194.6 79.4C1194 84.6 1188 88.6 1181 88.8C1174.6 89 1168.8 86.4 1166.8 81.4Z"
      />
      <path
        className="scarf-base"
        d="M1166.6 72.8C1166.4 78.8 1172.6 83.4 1180 83.4C1187.4 83.4 1193.6 79.6 1194.2 74C1194.4 70.8 1191.6 69.2 1189 70.6C1184.4 73.8 1175.8 73.8 1171.4 70.4C1169.2 68.8 1166.8 69.8 1166.6 72.8Z"
      />
      <path
        className="scarf-shade"
        d="M1172 79.6C1177 81.4 1184.6 80.8 1189 77.6C1186 81.4 1177.6 83.4 1172 79.6ZM1183.6 73.6C1187.2 74 1190.6 72.8 1192.6 71.4C1191.4 74.6 1187 76 1183.6 73.6Z"
      />
      <path
        className="scarf-light"
        d="M1168.2 73C1171 76.4 1176.4 78 1182 77.4C1177 79.4 1169.6 78 1168.2 73ZM1167 80.4C1169.4 83.6 1173.4 85 1177 85C1172.6 86.4 1167.6 84.4 1167 80.4Z"
      />
    </g>
  </g>
);
