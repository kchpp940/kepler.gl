// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {Feature} from '@turf/helpers';
import {GeoJsonProperties, Geometry} from 'geojson';
import {notNullorUndefined} from '@kepler.gl/common-utils';

export const ANOMALY_TYPES = {
  INVALID_COORDINATE: 'invalid_coordinate' as const,
  TIME_OUT_OF_ORDER: 'time_out_of_order' as const,
  BROKEN_TRAJECTORY: 'broken_trajectory' as const,
  DENSE_CLUSTER: 'dense_cluster' as const,
  MISSING_FIELD_MAPPING: 'missing_field_mapping' as const
};

export const DENSITY_CONFIG = {
  GRID_SIZE: 0.01,
  MIN_POINTS: 100,
  DENSITY_RATIO: 10
};

export type AnomalyType = typeof ANOMALY_TYPES[keyof typeof ANOMALY_TYPES];

export type TrajectoryAnomaly = {
  type: AnomalyType;
  message: string;
  featureIndex?: number;
  pointIndex?: number;
  count?: number;
};

export type AnomalyPreviewResult = {
  hasAnomalies: boolean;
  anomalies: TrajectoryAnomaly[];
  stats: {
    invalidCoordinates: number;
    timeOutOfOrder: number;
    brokenTrajectories: number;
    denseClusters: number;
    missingFields: number;
  };
};

export type DetectAnomaliesOptions = {
  checkDenseClusters?: boolean;
  checkMissingFields?: boolean;
  columns?: {[key: string]: {value: string | null}};
  requiredFields?: string[];
};

export const isValidCoordinate = (lat: number, lng: number): boolean => {
  if (!notNullorUndefined(lat) || !notNullorUndefined(lng)) return false;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
};

const detectDenseClusters = (
  features: Array<Feature<Geometry, GeoJsonProperties>>
): TrajectoryAnomaly[] => {
  const anomalies: TrajectoryAnomaly[] = [];
  const grid: Record<string, {count: number; sampleCoord: [number, number]}> = {};
  let totalPoints = 0;
  let gridCount = 0;

  features.forEach((feature, featureIndex) => {
    const geom = feature.geometry;
    if (!geom || geom.type !== 'LineString' || !('coordinates' in geom)) return;

    const coords = geom.coordinates as number[][];
    coords.forEach(coord => {
      const lng = coord[0];
      const lat = coord[1];
      if (!isValidCoordinate(lat, lng)) return;

      const gridLng = Math.floor(lng / DENSITY_CONFIG.GRID_SIZE) * DENSITY_CONFIG.GRID_SIZE;
      const gridLat = Math.floor(lat / DENSITY_CONFIG.GRID_SIZE) * DENSITY_CONFIG.GRID_SIZE;
      const key = `${gridLat.toFixed(4)},${gridLng.toFixed(4)}`;

      if (!grid[key]) {
        grid[key] = {count: 0, sampleCoord: [lng, lat]};
        gridCount++;
      }
      grid[key].count++;
      totalPoints++;
    });
  });

  if (gridCount > 0 && totalPoints > 0) {
    const avgDensity = totalPoints / gridCount;
    const threshold = Math.max(avgDensity * DENSITY_CONFIG.DENSITY_RATIO, DENSITY_CONFIG.MIN_POINTS);

    Object.entries(grid).forEach(([key, gridData]) => {
      if (gridData.count > threshold) {
        anomalies.push({
          type: ANOMALY_TYPES.DENSE_CLUSTER,
          message: `Dense cluster detected at [${gridData.sampleCoord[0].toFixed(4)}, ${gridData.sampleCoord[1].toFixed(4)}] with ${gridData.count} points (avg: ${avgDensity.toFixed(1)})`,
          count: gridData.count
        });
      }
    });
  }

  return anomalies;
};

const detectMissingFields = (
  columns: {[key: string]: {value: string | null}},
  requiredFields: string[]
): TrajectoryAnomaly[] => {
  const anomalies: TrajectoryAnomaly[] = [];
  const missing: string[] = [];

  requiredFields.forEach(field => {
    const col = columns[field];
    if (!col || !col.value) {
      missing.push(field);
    }
  });

  if (missing.length > 0) {
    anomalies.push({
      type: ANOMALY_TYPES.MISSING_FIELD_MAPPING,
      message: `Missing field mappings: ${missing.join(', ')}`,
      count: missing.length
    });
  }

  return anomalies;
};

export const detectAnomalies = (
  features: Array<Feature<Geometry, GeoJsonProperties>>,
  timestamps: number[][],
  options: DetectAnomaliesOptions = {}
): AnomalyPreviewResult => {
  const anomalies: TrajectoryAnomaly[] = [];
  let invalidCount = 0;
  let timeOrderCount = 0;
  let brokenCount = 0;
  let denseClusterCount = 0;
  let missingFieldsCount = 0;

  features.forEach((feature, featureIndex) => {
    const geom = feature.geometry;
    if (!geom || geom.type !== 'LineString' || !('coordinates' in geom)) return;

    const coords = geom.coordinates as number[][];
    const ts = timestamps[featureIndex] || [];

    coords.forEach((coord, pointIndex) => {
      const lng = coord[0];
      const lat = coord[1];
      if (!isValidCoordinate(lat, lng)) {
        invalidCount++;
        anomalies.push({
          type: ANOMALY_TYPES.INVALID_COORDINATE,
          message: `Invalid coordinate [${lng}, ${lat}] at feature ${featureIndex}, point ${pointIndex}`,
          featureIndex,
          pointIndex
        });
      }
    });

    if (ts && ts.length >= 2) {
      let prevTs: number | null = null;
      const validTs = ts.filter(t => notNullorUndefined(t) && Number.isFinite(t) && !Number.isNaN(t));

      validTs.forEach((tsVal, pointIndex) => {
        if (prevTs !== null && tsVal < prevTs) {
          timeOrderCount++;
          anomalies.push({
            type: ANOMALY_TYPES.TIME_OUT_OF_ORDER,
            message: `Time out of order: ${tsVal} < ${prevTs} at feature ${featureIndex}, point ${pointIndex}`,
            featureIndex,
            pointIndex
          });
        }
        prevTs = tsVal;
      });

      if (validTs.length >= 2) {
        validTs.sort((a, b) => a - b);
        const intervals: number[] = [];
        for (let i = 1; i < validTs.length; i++) {
          intervals.push(validTs[i] - validTs[i - 1]);
        }
        if (intervals.length > 0) {
          const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
          const threshold = avgInterval * 10;
          intervals.forEach((gap, i) => {
            if (gap > threshold) {
              brokenCount++;
              anomalies.push({
                type: ANOMALY_TYPES.BROKEN_TRAJECTORY,
                message: `Possible broken trajectory: gap ${gap}ms > threshold ${threshold}ms at feature ${featureIndex}`,
                featureIndex
              });
            }
          });
        }
      }
    }
  });

  if (options.checkDenseClusters !== false) {
    const denseAnomalies = detectDenseClusters(features);
    denseClusterCount = denseAnomalies.length;
    anomalies.push(...denseAnomalies);
  }

  if (options.checkMissingFields && options.columns && options.requiredFields) {
    const missingAnomalies = detectMissingFields(options.columns, options.requiredFields);
    missingFieldsCount = missingAnomalies.reduce((sum, a) => sum + (a.count || 0), 0);
    anomalies.push(...missingAnomalies);
  }

  return {
    hasAnomalies: anomalies.length > 0,
    anomalies,
    stats: {
      invalidCoordinates: invalidCount,
      timeOutOfOrder: timeOrderCount,
      brokenTrajectories: brokenCount,
      denseClusters: denseClusterCount,
      missingFields: missingFieldsCount
    }
  };
};

export const getDefaultAnomalyConfig = () => ({
  enabled: true,
  confirmed: false
});

export type AnomalyPreviewConfig = ReturnType<typeof getDefaultAnomalyConfig>;
