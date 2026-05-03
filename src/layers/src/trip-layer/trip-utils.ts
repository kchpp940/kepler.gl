// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import {parseGeoJsonRawFeature, getGeojsonFeatureTypes} from '../geojson-layer/geojson-utils';
import {DataContainerInterface, getSampleContainerData, timeToUnixMilli} from '@kepler.gl/utils';
import {containValidTime, notNullorUndefined} from '@kepler.gl/common-utils';
import {Feature} from '@turf/helpers';
import {GeoJsonProperties, Geometry} from 'geojson';

export type TripTimestampResult = {
  dataToTimeStamp: number[][];
  animationDomain: [number, number] | null;
};

export type TripTimestampAnalysis = {
  isValid: boolean;
  format?: string | null;
};

const EMPTY_RESULT: TripTimestampResult = {
  dataToTimeStamp: [],
  animationDomain: null
};

function isValidLineStringGeometry(feature: any): boolean {
  return (
    feature?.geometry?.type === 'LineString' &&
    Array.isArray(feature?.geometry?.coordinates) &&
    feature.geometry.coordinates.length > 0
  );
}

function findSampleTrip(dataToFeature: any[]): any {
  return dataToFeature.find(f => isValidLineStringGeometry(f) && f.geometry.coordinates[0]?.length > 3);
}

function extractTimestampValues(feature: any): any[] {
  if (!isValidLineStringGeometry(feature)) {
    return [];
  }
  return feature.geometry.coordinates.map((coord: any[]) => coord[3]);
}

export function analyzeTripTimestampFormat(dataToFeature: any[]): TripTimestampAnalysis {
  const sampleTrip = findSampleTrip(dataToFeature);

  if (!sampleTrip) {
    return {isValid: false};
  }

  const timestampValues = extractTimestampValues(sampleTrip);
  const analyzedType = containValidTime(timestampValues.map(String));

  if (!analyzedType) {
    return {isValid: false};
  }

  return {
    isValid: true,
    format: analyzedType.format
  };
}

export function parseTripTimestampsWithFormat(
  dataToFeature: any[],
  format: string | null
): TripTimestampResult {
  if (!format) {
    return EMPTY_RESULT;
  }

  const getTimeValue = (coord: any[]) =>
    coord && notNullorUndefined(coord[3]) ? timeToUnixMilli(coord[3], format) : null;

  const dataToTimeStamp: number[][] = dataToFeature.map(f =>
    isValidLineStringGeometry(f) ? f.geometry.coordinates.map(getTimeValue) : null
  );

  const animationDomain = getAnimationDomainFromTimestamps(dataToTimeStamp);

  return {dataToTimeStamp, animationDomain};
}

/**
 * Parse geojson from string
 * @param {array} samples feature object values
 * @returns whether the geometry coordinates has length of 4
 */
export function coordHasLength4(samples): boolean {
  let hasLength4 = true;
  for (let i = 0; i < samples.length; i += 1) {
    hasLength4 =
      Array.isArray(samples[i]?.geometry?.coordinates) &&
      !samples[i].geometry.coordinates.find(c => c.length < 4);

    if (!hasLength4) {
      break;
    }
  }
  return hasLength4;
}

/**
 * Check if geojson features are trip layer animatable by meeting 3 conditions
 * @param dataContainer geojson feature objects container
 * @param {object} field array of geojson feature objects
 * @returns whether it is trip layer animatable
 */
export function isTripGeoJsonField(dataContainer: DataContainerInterface, field): boolean {
  if (dataContainer.numRows() < 1) {
    return false;
  }

  const maxCount = 10000;
  const sampleRawFeatures =
    dataContainer.numRows() > maxCount
      ? getSampleContainerData(dataContainer, maxCount)
      : dataContainer;

  const features: Feature<Geometry, GeoJsonProperties>[] = sampleRawFeatures
    .mapIndex(field.valueAccessor)
    .map(parseGeoJsonRawFeature)
    .filter(notNullorUndefined);
  const featureTypes = getGeojsonFeatureTypes(features);

  if (!featureTypes.line) {
    return false;
  }

  if (!coordHasLength4(features)) {
    return false;
  }

  const analysis = analyzeTripTimestampFormat(features);
  return analysis.isValid;
}

/**
 * Get unix timestamp from animatable geojson for deck.gl trip layer
 * @param dataToFeature array of geojson feature objects, can be null
 * @returns
 */
export function parseTripGeoJsonTimestamp(dataToFeature: any[]): TripTimestampResult {
  const analysis = analyzeTripTimestampFormat(dataToFeature);

  if (!analysis.isValid || !analysis.format) {
    return EMPTY_RESULT;
  }

  return parseTripTimestampsWithFormat(dataToFeature, analysis.format);
}

function findMinFromSorted(list: number[]) {
  // check if list is null since the default value [] will only be applied when the param is undefined
  return list?.find(d => notNullorUndefined(d) && Number.isFinite(d)) || null;
}

function findMaxFromSorted(list: number[] = []) {
  let i = list.length - 1;
  while (i > 0) {
    if (notNullorUndefined(list[i]) && Number.isFinite(list[i])) {
      return list[i];
    }
    i--;
  }
  return null;
}

export function getAnimationDomainFromTimestamps(dataToTimeStamp: number[][] = []) {
  return dataToTimeStamp.reduce(
    (accu: [number, number], tss) => {
      const tsMin = findMinFromSorted(tss);
      const tsMax = findMaxFromSorted(tss);
      if (
        notNullorUndefined(tsMin) &&
        notNullorUndefined(tsMax) &&
        Number.isFinite(tsMin) &&
        Number.isFinite(tsMax)
      ) {
        accu[0] = Math.min(accu[0], tsMin);
        accu[1] = Math.max(accu[1], tsMax);
      }
      return accu;
    },
    [Infinity, -Infinity]
  );
}
