/** Deslocamento e giro somados à pose da mão, igual em todas as câmeras. Não mexe no alcance nem no acerto. */
export const SWING_TIME = 0.28;

export interface Motion {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

type Style = 'corte' | 'machadada' | 'estocada' | 'soco' | 'tapa' | 'varrida';

const STYLES: Record<string, Style> = {
  marretinha: 'machadada', cutelo: 'machadada', frigideira: 'machadada', pa: 'machadada', guitarra: 'machadada', berimbau: 'machadada', placa: 'machadada',
  'taco-de-sinuca': 'estocada', rodo: 'estocada', 'guarda-chuva': 'estocada', motosserra: 'estocada',
  gemeas: 'soco', 'luva-de-boxe': 'soco',
  chinelo: 'tapa', bacalhau: 'tapa', rolo: 'tapa', linguica: 'tapa',
  foice: 'varrida', espadona: 'varrida', 'lanterna-laser': 'varrida',
};

const still = (): Motion => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });

/** Puxa pra trás (1), desce passando do ponto (-1) e volta. */
const windUp = (t: number) => (t < 0.3 ? t / 0.3 : t < 0.6 ? 1 - ((t - 0.3) / 0.3) * 2 : (t - 0.6) / 0.4 - 1);

/** t vai de 0 a 1 no golpe. side alterna o lado, -1 ou 1. */
export function strike(id: string, t: number, side: number): Motion {
  const reach = Math.sin(t * Math.PI);
  const wind = windUp(t);
  switch (STYLES[id] ?? 'corte') {
    case 'machadada':
      return { x: -0.08 * reach * side, y: 0.08 * wind, z: -0.1 * reach, rx: 0.85 * wind, ry: 0.25 * reach * side, rz: 0.2 * wind * side };
    case 'estocada':
      return { x: -0.07 * reach, y: 0.03 * reach, z: 0.06 * Math.max(0, wind) - 0.3 * reach, rx: -0.08 * reach, ry: 0.15 * reach, rz: 0 };
    case 'soco':
      return { x: -0.1 * reach * side, y: 0.06 * reach, z: -0.34 * reach, rx: 0.1 * reach, ry: 0.12 * reach * side, rz: -0.3 * reach * side };
    case 'tapa':
      return { x: -0.14 * reach * side, y: 0.03 * reach, z: -0.12 * reach, rx: -0.15 * reach, ry: 0.5 * reach * side, rz: 1.1 * wind * side };
    case 'varrida':
      return { x: (0.1 * wind - 0.08 * reach) * side, y: 0.02 * reach, z: -0.12 * reach, rx: -0.2 * reach, ry: -1.1 * wind * side, rz: 0.7 * reach * side };
    default:
      return { x: -0.16 * reach * side, y: 0.04 * reach, z: -0.14 * reach, rx: -0.3 * reach, ry: 0.9 * reach * side, rz: 0.5 * reach * side };
  }
}

/** Mexida parada da mão inteira. time em segundos. */
export function idle(id: string, time: number): Motion {
  const motion = still();
  if (id === 'berimbau') {
    const ginga = Math.sin(time * 2.6);
    Object.assign(motion, { x: ginga * 0.035, y: Math.abs(ginga) * -0.015, rz: ginga * 0.09 });
  } else if (id === 'motosserra') {
    Object.assign(motion, { x: Math.sin(time * 71) * 0.0025, y: Math.sin(time * 93) * 0.0025 });
  } else if (id === 'guitarra') {
    Object.assign(motion, { y: Math.sin(time * 5) * 0.006, rz: Math.sin(time * 2.5) * 0.04 });
  } else if (id === 'espadona' || id === 'foice' || id === 'pa') {
    Object.assign(motion, { y: Math.sin(time * 1.4) * 0.01, rx: Math.sin(time * 1.4 + 1) * 0.035 });
  }
  return motion;
}

/** Giro da própria arma na mão, sem levar o braço junto. */
export function twirl(id: string, time: number): Motion {
  const motion = still();
  if (id === 'chinelo') motion.rz = Math.max(0, Math.sin(time * 1.8)) ** 6 * 0.5;
  else if (id === 'frigideira') motion.rz = Math.max(0, Math.sin(time * 1.1)) ** 12 * 0.8;
  return motion;
}

/** Volta do gomo solto do nunchaku, na frente do punho. */
export const whirlAngle = (time: number) => (time * 14) % (Math.PI * 2);
