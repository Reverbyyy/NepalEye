import assert from 'node:assert/strict';
import test from 'node:test';
import { createState } from './state.js';
import { createTrafficLayer } from './index.js';

test('a strict traffic source disables synthetic dots in its layer state', () => {
  const state = createState({
    source: { roadModes: ['tomtom'], allowSimulatedDots: false },
  });
  assert.deepEqual(state._roadModes, ['tomtom']);
  assert.equal(state._allowSimulatedDots, false);
  assert.equal(state._showDots, false);
});

test('strict traffic layer cannot restore or toggle synthetic moving dots', () => {
  const layer = createTrafficLayer({
    services: { credits: {}, render: {} },
    source: {
      roadModes: ['tomtom'],
      allowSimulatedDots: false,
      requestRoads: async () => {},
      getStatus: async () => ({}),
      fetchFlowForBounds: async () => ({}),
      getFlowSessionStats: () => ({}),
      resetFlowTileCache: () => {},
    },
  });
  layer.setParams({ dots: true });
  assert.equal(layer.getParams().dots, false);
  assert.equal(layer.getRowControls().chips.some(({ id }) => id === 'dots'), false);
  layer.destroy();
});
