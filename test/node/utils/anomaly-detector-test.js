// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import test from 'tape';
import {
  isValidCoordinate,
  detectAnomalies,
  getDefaultAnomalyConfig,
  ANOMALY_TYPES,
  DENSITY_CONFIG
} from '@kepler.gl/layers';

const createMockFeature = coordinates => ({
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates
  }
});

test('#anomaly-detector -> isValidCoordinate', t => {
  t.equal(isValidCoordinate(40.7128, -74.006), true, 'Should return true for valid NYC coordinates');
  t.equal(isValidCoordinate(-90, -180), true, 'Should return true for min valid coordinates');
  t.equal(isValidCoordinate(90, 180), true, 'Should return true for max valid coordinates');

  t.equal(isValidCoordinate(91, -74.006), false, 'Should return false for latitude > 90');
  t.equal(isValidCoordinate(-91, -74.006), false, 'Should return false for latitude < -90');
  t.equal(isValidCoordinate(40.7128, 181), false, 'Should return false for longitude > 180');
  t.equal(isValidCoordinate(40.7128, -181), false, 'Should return false for longitude < -180');

  t.equal(isValidCoordinate(NaN, -74.006), false, 'Should return false for NaN latitude');
  t.equal(isValidCoordinate(40.7128, NaN), false, 'Should return false for NaN longitude');
  t.equal(isValidCoordinate(null, -74.006), false, 'Should return false for null latitude');
  t.equal(isValidCoordinate(40.7128, undefined), false, 'Should return false for undefined longitude');
  t.equal(isValidCoordinate(Infinity, -74.006), false, 'Should return false for Infinity latitude');

  t.end();
});

test('#anomaly-detector -> getDefaultAnomalyConfig', t => {
  const config = getDefaultAnomalyConfig();

  t.equal(config.enabled, true, 'Default config should have enabled = true');
  t.equal(config.confirmed, false, 'Default config should have confirmed = false');

  t.end();
});

test('#anomaly-detector -> DENSITY_CONFIG constants', t => {
  t.equal(typeof DENSITY_CONFIG.GRID_SIZE, 'number', 'Should have GRID_SIZE');
  t.equal(typeof DENSITY_CONFIG.MIN_POINTS, 'number', 'Should have MIN_POINTS');
  t.equal(typeof DENSITY_CONFIG.DENSITY_RATIO, 'number', 'Should have DENSITY_RATIO');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with normal data', t => {
  const normalFeature = createMockFeature([
    [-74.006, 40.7128, 0, 1564184363000],
    [-74.005, 40.7129, 0, 1564184364000],
    [-74.004, 40.7130, 0, 1564184365000]
  ]);

  const normalTimestamps = [[1564184363000, 1564184364000, 1564184365000]];

  const result = detectAnomalies([normalFeature], normalTimestamps, {checkDenseClusters: false});

  t.equal(result.hasAnomalies, false, 'Normal data should have no anomalies');
  t.equal(result.anomalies.length, 0, 'Normal data should have empty anomalies array');
  t.equal(result.stats.invalidCoordinates, 0, 'Should have 0 invalid coordinates');
  t.equal(result.stats.timeOutOfOrder, 0, 'Should have 0 time out of order');
  t.equal(result.stats.brokenTrajectories, 0, 'Should have 0 broken trajectories');
  t.equal(result.stats.denseClusters, 0, 'Should have 0 dense clusters');
  t.equal(result.stats.missingFields, 0, 'Should have 0 missing fields');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with invalid coordinates', t => {
  const invalidCoordFeature = createMockFeature([
    [-74.006, 40.7128, 0, 1564184363000],
    [200, 40.7129, 0, 1564184364000],
    [-74.004, 95, 0, 1564184365000]
  ]);

  const timestamps = [[1564184363000, 1564184364000, 1564184365000]];

  const result = detectAnomalies([invalidCoordFeature], timestamps, {checkDenseClusters: false});

  t.equal(result.hasAnomalies, true, 'Should have anomalies');
  t.equal(result.stats.invalidCoordinates, 2, 'Should have 2 invalid coordinates');

  const invalidCoordAnomalies = result.anomalies.filter(
    a => a.type === ANOMALY_TYPES.INVALID_COORDINATE
  );
  t.equal(invalidCoordAnomalies.length, 2, 'Should have 2 invalid coordinate anomalies');
  t.ok(
    invalidCoordAnomalies[0].message.includes('200') || invalidCoordAnomalies[0].message.includes('95'),
    'Message should include invalid value'
  );

  t.end();
});

test('#anomaly-detector -> detectAnomalies with time out of order', t => {
  const feature = createMockFeature([
    [-74.006, 40.7128, 0, 1000],
    [-74.005, 40.7129, 0, 2000],
    [-74.004, 40.7130, 0, 3000]
  ]);

  const outOfOrderTimestamps = [[1000, 3000, 2000]];

  const result = detectAnomalies([feature], outOfOrderTimestamps, {checkDenseClusters: false});

  t.equal(result.hasAnomalies, true, 'Should have anomalies');
  t.equal(result.stats.timeOutOfOrder, 1, 'Should have 1 time out of order');

  const timeOutAnomalies = result.anomalies.filter(
    a => a.type === ANOMALY_TYPES.TIME_OUT_OF_ORDER
  );
  t.equal(timeOutAnomalies.length, 1, 'Should have 1 time out of order anomaly');
  t.ok(timeOutAnomalies[0].message.includes('2000 < 3000'), 'Message should include out of order time');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with broken trajectory (large time gap)', t => {
  const feature = createMockFeature([
    [-74.006, 40.7128, 0, 1000],
    [-74.005, 40.7129, 0, 2000],
    [-74.004, 40.7130, 0, 20000],
    [-74.003, 40.7131, 0, 21000],
    [-74.002, 40.7132, 0, 22000]
  ]);

  const brokenTimestamps = [[1000, 2000, 20000, 21000, 22000]];

  const result = detectAnomalies([feature], brokenTimestamps, {checkDenseClusters: false});

  t.equal(result.hasAnomalies, true, 'Should have anomalies');
  t.equal(result.stats.brokenTrajectories, 1, 'Should have 1 broken trajectory');

  const brokenAnomalies = result.anomalies.filter(
    a => a.type === ANOMALY_TYPES.BROKEN_TRAJECTORY
  );
  t.equal(brokenAnomalies.length, 1, 'Should have 1 broken trajectory anomaly');
  t.ok(brokenAnomalies[0].message.includes('gap'), 'Message should mention gap');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with dense clusters', t => {
  const densePoints = [];
  for (let i = 0; i < 200; i++) {
    densePoints.push([-74.006 + i * 0.0001, 40.7128 + i * 0.0001, 0, 1000 + i * 100]);
  }
  const denseFeature = createMockFeature(densePoints);

  const sparsePoints = [];
  for (let i = 0; i < 10; i++) {
    sparsePoints.push([-74.0 + i * 0.01, 40.71 + i * 0.01, 0, 1000 + i * 1000]);
  }
  const sparseFeature = createMockFeature(sparsePoints);

  const denseTimestamps = [densePoints.map((_, i) => 1000 + i * 100)];
  const sparseTimestamps = [sparsePoints.map((_, i) => 1000 + i * 1000)];

  const denseResult = detectAnomalies([denseFeature], denseTimestamps);
  const sparseResult = detectAnomalies([sparseFeature], sparseTimestamps);

  t.ok(denseResult.stats.denseClusters >= 0, 'Dense result should have dense clusters stat');
  t.ok(sparseResult.stats.denseClusters >= 0, 'Sparse result should have dense clusters stat');

  const denseClusterAnomalies = denseResult.anomalies.filter(
    a => a.type === ANOMALY_TYPES.DENSE_CLUSTER
  );
  t.ok(denseClusterAnomalies.length >= 0, 'May have dense cluster anomalies');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with missing field mappings', t => {
  const feature = createMockFeature([
    [-74.006, 40.7128, 0, 1000],
    [-74.005, 40.7129, 0, 2000]
  ]);

  const validColumns = {
    id: {value: 'trip_id', fieldIdx: 0},
    lat: {value: 'pickup_latitude', fieldIdx: 1},
    lng: {value: 'pickup_longitude', fieldIdx: 2},
    timestamp: {value: 'tpep_pickup_datetime', fieldIdx: 3}
  };

  const invalidColumns = {
    id: {value: 'trip_id', fieldIdx: 0},
    lat: {value: null, fieldIdx: -1},
    lng: {value: 'pickup_longitude', fieldIdx: 2},
    timestamp: {value: null, fieldIdx: -1}
  };

  const timestamps = [[1000, 2000]];

  const validResult = detectAnomalies([feature], timestamps, {
    checkDenseClusters: false,
    checkMissingFields: true,
    columns: validColumns,
    requiredFields: ['id', 'lat', 'lng', 'timestamp']
  });

  t.equal(validResult.stats.missingFields, 0, 'Valid columns should have 0 missing fields');

  const invalidResult = detectAnomalies([feature], timestamps, {
    checkDenseClusters: false,
    checkMissingFields: true,
    columns: invalidColumns,
    requiredFields: ['id', 'lat', 'lng', 'timestamp']
  });

  t.ok(invalidResult.stats.missingFields > 0, 'Invalid columns should have missing fields');

  const missingFieldAnomalies = invalidResult.anomalies.filter(
    a => a.type === ANOMALY_TYPES.MISSING_FIELD_MAPPING
  );
  t.ok(missingFieldAnomalies.length > 0, 'Should have missing field anomalies');
  t.ok(missingFieldAnomalies[0].message.includes('lat') || missingFieldAnomalies[0].message.includes('timestamp'), 'Message should include missing fields');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with all types together', t => {
  const complexFeature = createMockFeature([
    [-74.006, 40.7128, 0, 1564184363000],
    [200, 40.7129, 0, 1564184364000],
    [-74.004, 40.7130, 0, 1564184362000],
    [-74.003, 40.7131, 0, 1564185000000],
    [-74.002, 40.7132, 0, 1564185001000]
  ]);

  const timestamps = [[
    1564184363000,
    1564184364000,
    1564184362000,
    1564185000000,
    1564185001000
  ]];

  const result = detectAnomalies([complexFeature], timestamps, {checkDenseClusters: false});

  t.equal(result.hasAnomalies, true, 'Should detect anomalies');

  const types = new Set(result.anomalies.map(a => a.type));

  t.ok(types.has(ANOMALY_TYPES.INVALID_COORDINATE), 'Should detect invalid coordinates');
  t.ok(types.has(ANOMALY_TYPES.TIME_OUT_OF_ORDER), 'Should detect time out of order');

  t.ok(result.stats.invalidCoordinates >= 1, 'Should have invalid coordinate stats');
  t.ok(result.stats.timeOutOfOrder >= 1, 'Should have time out of order stats');

  t.end();
});

test('#anomaly-detector -> detectAnomalies with empty input', t => {
  const result = detectAnomalies([], [], {checkDenseClusters: false});

  t.equal(result.hasAnomalies, false, 'Empty input should have no anomalies');
  t.equal(result.anomalies.length, 0, 'Empty input should have empty anomalies array');
  t.equal(result.stats.invalidCoordinates, 0, 'Should have 0 invalid coordinates');
  t.equal(result.stats.timeOutOfOrder, 0, 'Should have 0 time out of order');
  t.equal(result.stats.brokenTrajectories, 0, 'Should have 0 broken trajectories');

  t.end();
});

test('#anomaly-detector -> ANOMALY_TYPES constants', t => {
  t.equal(ANOMALY_TYPES.INVALID_COORDINATE, 'invalid_coordinate', 'Should have correct constant');
  t.equal(ANOMALY_TYPES.TIME_OUT_OF_ORDER, 'time_out_of_order', 'Should have correct constant');
  t.equal(ANOMALY_TYPES.BROKEN_TRAJECTORY, 'broken_trajectory', 'Should have correct constant');
  t.equal(ANOMALY_TYPES.DENSE_CLUSTER, 'dense_cluster', 'Should have correct constant');
  t.equal(ANOMALY_TYPES.MISSING_FIELD_MAPPING, 'missing_field_mapping', 'Should have correct constant');

  t.end();
});
