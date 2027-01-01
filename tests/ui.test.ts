import { cleanCrosshair, DEFAULT_CROSSHAIR, fromCode, toCode } from '../src/ui/crosshair';
import { describe, expect, it } from 'vitest';
import { cleanMix, defaultMix, groupOf } from '../src/audio/mix';
import { ShuffleBag } from '../src/audio/shuffleBag';
import { assign, cleanBindings, defaultBindings } from '../src/input/bindings';
import { nightAt } from '../src/sim/daylight';

describe('teclas', () => {
  it('troca só o espaço escolhido, e avisa de quem a tecla saiu', () => {
    const { bindings, stolen } = assign(defaultBindings(), 'reload', 0, 'KeyC')!;
    expect(bindings.reload).toEqual(['KeyC']);
    expect(bindings.crouch).toEqual([]);
    expect(stolen).toEqual(['crouch']);
  });

  it('põe reserva, apaga e não repete a mesma tecla', () => {
    const two = assign(defaultBindings(), 'use', 1, 'KeyV')!.bindings;
    expect(two.use).toEqual(['KeyE', 'KeyV']);
    expect(assign(two, 'use', 0, null)!.bindings.use).toEqual(['KeyV']);
    expect(assign(two, 'use', 1, 'KeyE')!.bindings.use).toEqual(['KeyE']);
  });

  it('não deixa usar tecla do navegador, roda em ação de segurar nem lixo salvo', () => {
    expect(assign(defaultBindings(), 'jump', 0, 'Escape')).toBeNull();
    expect(assign(defaultBindings(), 'crouch', 0, 'wheel')).toBeNull();
    expect(cleanBindings({ jump: ['Escape'], fire: 3, crouch: ['KeyV'] })).toEqual({ ...defaultBindings(), crouch: ['KeyV'] });
  });
});

it('sons de sequência não repetem até todos tocarem', () => {
  const bag = new ShuffleBag([1, 2, 3, 4, 5]);
  for (let round = 0; round < 20; round++) {
    bag.restart();
    expect(new Set([1, 2, 3, 4, 5].map(() => bag.next())).size).toBe(5);
  }
});

it('cinco minutos de dia e cinco de noite', () => {
  const at = (minutes: number) => nightAt(minutes * 60_000);
  expect([at(0), at(4), at(5), at(9), at(10)]).toEqual([0, 0, 1, 1, 0]);
});

describe('volume dos sons', () => {
  it('cada som cai no grupo certo', () => {
    expect((['rifle', 'step_wood_1', 'kill_4', 'break_glass', 'round_tie', 'kart_go', 'night', 'motor_kart', 'ui_key', 'headshot'] as const).map(groupOf))
      .toEqual(['tiros', 'passos', 'mortes', 'objetos', 'vinhetas', 'vinhetas', 'ambiente', 'motores', 'menu', 'acertos']);
  });

  it('lixo salvo vira o padrão, e número fora fica no limite', () => {
    expect(cleanMix({ tiros: 9, passos: -1, menu: 'alto', nada: 1 })).toEqual({ ...defaultMix(), tiros: 1.5, passos: 0 });
  });
});

describe('mira', () => {
  it('o código leva e traz a mesma mira', () => {
    const mine = { ...DEFAULT_CROSSHAIR, shape: 'círculo' as const, color: '#ff00aa', size: 14, dot: true, dynamic: false };
    expect(fromCode(toCode(mine))).toEqual(mine);
  });

  it('recusa código torto e segura os números no limite', () => {
    for (const bad of ['', 'oi', '9-5dff4f-9-2-4-100-6', '0-zzzzzz-9-2-4-100-6']) expect(fromCode(bad)).toBeNull();
    expect(cleanCrosshair({ size: 900, color: 'url(x)' })).toEqual({ ...DEFAULT_CROSSHAIR, size: 30 });
  });
});
