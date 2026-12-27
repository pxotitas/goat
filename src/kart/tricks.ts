type Body = { x: number; z: number; vx: number; vz: number; boost: number };
export type TrickId = 'berrante' | 'laco' | 'tosquia' | 'lama' | 'coice';

export interface Trick {
  self: { id: number; body: Body };
  racers: readonly { id: number; body: Body }[];
  ahead: readonly number[];
  behind: readonly number[];
  held: (id: number) => { item: number } | undefined;
  strike: (victim: number) => void;
  turbo: number;
}

const HORN_REACH = 9;
const KICK_REACH = 14;
const ROPE_PULL = 14;

export const TRICKS: Record<TrickId, (trick: Trick) => void> = {
  berrante: ({ self, racers, strike }) => {
    for (const { id, body } of racers) if (id !== self.id && Math.hypot(body.x - self.body.x, body.z - self.body.z) <= HORN_REACH) strike(id);
  },
  laco: ({ self, racers, ahead, turbo }) => {
    const target = racers.find(({ id }) => id === ahead.at(-1));
    if (!target) return;
    const [dx, dz] = [target.body.x - self.body.x, target.body.z - self.body.z];
    const gap = Math.hypot(dx, dz) || 1;
    self.body.vx += (dx / gap) * ROPE_PULL;
    self.body.vz += (dz / gap) * ROPE_PULL;
    self.body.boost = Math.max(self.body.boost, turbo);
  },
  tosquia: ({ self, ahead, held }) => {
    const victim = [...ahead].reverse().map(held).find((record) => record?.item);
    const own = held(self.id);
    if (!victim || !own) return;
    own.item = victim.item;
    victim.item = 0;
  },
  lama: ({ racers, ahead }) => {
    for (const { id, body } of racers) {
      if (!ahead.includes(id)) continue;
      body.boost = 0;
      body.vx *= 0.4;
      body.vz *= 0.4;
    }
  },
  coice: ({ self, racers, behind, strike, turbo }) => {
    const target = racers.find(({ id }) => id === behind[0]);
    if (target && Math.hypot(target.body.x - self.body.x, target.body.z - self.body.z) <= KICK_REACH) strike(target.id);
    self.body.boost = Math.max(self.body.boost, turbo);
  },
};
