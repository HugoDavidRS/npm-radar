import { logTicks, niceTicks } from './chart-scale';

describe('escalas', () => {
  it('niceTicks redondea el máximo hacia arriba con pasos legibles', () => {
    expect(niceTicks(57_500_000)).toEqual([0, 20_000_000, 40_000_000, 60_000_000]);
    expect(niceTicks(19)).toEqual([0, 5, 10, 15, 20]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });

  it('logTicks cubre el rango con potencias de 10', () => {
    expect(logTicks(1_200_000, 57_500_000)).toEqual([1_000_000, 10_000_000, 100_000_000]);
    expect(logTicks(Infinity, 0)).toEqual([1, 10]);
    expect(logTicks(10, 10)).toEqual([10, 100]);
  });
});
