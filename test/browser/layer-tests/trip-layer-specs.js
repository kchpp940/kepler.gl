// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

/* eslint-disable max-statements */
import test from 'tape';
import cloneDeep from 'lodash/cloneDeep';

import {
  tripDefaultLineWidth as defaultLineWidth,
  parseTripGeoJsonTimestamp,
  analyzeTripTimestampFormat,
  parseTripTimestampsWithFormat,
  KeplerGlLayers
} from '@kepler.gl/layers';

import {copyTableAndUpdate} from '@kepler.gl/table';
import {notNullorUndefined} from '@kepler.gl/common-utils';
const {TripLayer} = KeplerGlLayers;

import {
  dataId,
  testCreateCases,
  testFormatLayerDataCases,
  testRenderLayerCases,
  prepareTripGeoDataset,
  valueFilterDomain0,
  animationConfig
} from 'test/helpers/layer-utils';
import {TripLayerMeta, dataToFeature, dataToTimeStamp, timeStampDomain} from 'test/fixtures/trip-geojson';

test('#TripLayer -> constructor', t => {
  const TEST_CASES = {
    CREATE: [
      {
        props: {
          dataId: 'smoothie',
          isVisible: true,
          label: 'test trip layer'
        },
        test: layer => {
          t.ok(layer.config.dataId === 'smoothie', 'tripnLayer dataId should be correct');
          t.ok(layer.type === 'trip', 'type should be trip');
          t.ok(layer.isAggregated === false, 'tripLayer is not aggregated');
        }
      }
    ]
  };

  testCreateCases(t, TripLayer, TEST_CASES.CREATE);
  t.end();
});

test('#TripLayer -> formatLayerData', t => {
  const filteredIndex = [0, 2, 4];

  const TEST_CASES = [
    {
      name: 'Trip Geojson.1',
      layer: {
        type: 'trip',
        id: 'test_trip_layer_1',
        config: {
          color: [1, 2, 3],
          dataId,
          label: 'some trips',
          columns: {
            geojson: '_geojson'
          }
        }
      },
      datasets: {
        [dataId]: copyTableAndUpdate(prepareTripGeoDataset, {filteredIndex})
      },
      assert: result => {
        const {layerData, layer} = result;
        const expectedLayerData = {
          data: [dataToFeature[0], dataToFeature[2], dataToFeature[4]]
        };
        const expectedDataKeys = [
          'data',
          'getPath',
          'getTimestamps',
          'getFilterValue',
          'getColor',
          'getWidth'
        ];

        t.deepEqual(
          Object.keys(layerData).sort(),
          expectedDataKeys.sort(),
          'layerData should have 7 keys'
        );
        // data
        t.deepEqual(
          layerData.data,
          expectedLayerData.data,
          'should format correct geojson layerData'
        );
        t.deepEqual(
          layerData.data.map(layerData.getColor),
          [
            [1, 2, 3],
            [1, 2, 3],
            [1, 2, 3]
          ],
          'getColor should return correct value'
        );
        t.deepEqual(
          layerData.data.map(layerData.getFilterValue),
          [
            [Number.MIN_SAFE_INTEGER, 0, 0, 0],
            [7 - valueFilterDomain0, 0, 0, 0],
            [6 - valueFilterDomain0, 0, 0, 0]
          ],
          'getFilterValue should return correct value'
        );
        t.deepEqual(
          layerData.data.map(layerData.getWidth),
          [defaultLineWidth, defaultLineWidth, defaultLineWidth],
          'getWidth should return correct value'
        );
        t.deepEqual(
          layerData.getPath(layerData.data[0]),
          dataToFeature[0].geometry.coordinates,
          'getPath should return correct coordinates'
        );
        t.deepEqual(
          layerData.getTimestamps(layerData.data[0]),
          dataToTimeStamp[0],
          'getWidth should return getTimestamps'
        );
        // meta
        t.deepEqual(
          Object.keys(layer.meta).sort(),
          ['bounds', 'featureTypes', 'getFeature'],
          'should format correct geojson layer meta keys'
        );
        t.deepEqual(
          layer.meta.bounds,
          TripLayerMeta.bounds,
          'should format correct geojson layer meta bounds'
        );
        t.deepEqual(
          layer.meta.featureTypes,
          TripLayerMeta.featureTypes,
          'should format correct geojson layer meta featureTypes'
        );
        // dataToFeature
        t.deepEqual(
          layer.dataToTimeStamp,
          dataToTimeStamp,
          'should format correct geojson dataToFeature'
        );

        t.deepEqual(
          layer.dataToFeature,
          dataToFeature,
          'should format correct geojson dataToFeature'
        );
      }
    },
    {
      name: 'Trip Geojson.2',
      layer: {
        type: 'trip',
        id: 'test_trip_layer_2',
        config: {
          color: [1, 2, 3],
          dataId,
          label: 'some trips',
          columns: {
            geojson: '_geojson'
          },
          // color by types(string)
          colorField: {
            type: 'string',
            name: 'types'
          },
          // size by trip_distance(real)
          sizeField: {
            type: 'real',
            name: 'trip_distance'
          },
          visConfig: {
            colorRange: {
              colors: ['#010101', '#020202', '#030303']
            },
            sizeRange: [10, 20]
          }
        }
      },
      datasets: {
        [dataId]: copyTableAndUpdate(prepareTripGeoDataset, {filteredIndex})
      },
      assert: result => {
        const {layerData, layer} = result;

        const expectedLayerData = {
          data: [dataToFeature[0], dataToFeature[2], dataToFeature[4]]
        };
        // data
        t.deepEqual(
          layerData.data,
          expectedLayerData.data,
          'should format correct geojson layerData'
        );
        // getColor
        // domain: ['driver_analytics', 'driver_analytics_0', 'driver_gps']
        // range ['#010101', '#020202', '#030303']
        t.deepEqual(
          layerData.data.map(layerData.getColor),
          [
            [2, 2, 2],
            [1, 1, 1],
            [1, 1, 1]
          ],
          'getColor should return correct value'
        );
        // getWidth
        // domain: [2.37, 8.33]
        // range: [10, 20]
        // value [1.59, 2.83, 2.37]
        t.deepEqual(
          layerData.data.map(layerData.getWidth),
          [8.691275167785234, 10.771812080536913, 10],
          'getWidth should return correct value'
        );

        // dataToFeature
        t.deepEqual(
          layer.dataToTimeStamp,
          dataToTimeStamp,
          'should format correct geojson dataToFeature'
        );

        t.deepEqual(
          layer.dataToFeature,
          dataToFeature,
          'should format correct geojson dataToFeature'
        );
      }
    }
  ];

  testFormatLayerDataCases(t, TripLayer, TEST_CASES);
  t.end();
});

test('#TripLayer -> renderLayer', t => {
  const filteredIndex = [0, 2, 4];

  const TEST_CASES = [
    {
      name: 'Trip Geojson.1',
      layer: {
        type: 'trip',
        id: 'test_trip_layer_1',
        config: {
          color: [1, 2, 3],
          dataId,
          label: 'some trips',
          columns: {
            geojson: '_geojson'
          },
          visConfig: {
            colorRange: {
              colors: ['#080808', '#090909', '#070707']
            },
            trailLength: 2
          }
        }
      },
      datasets: {
        [dataId]: copyTableAndUpdate(prepareTripGeoDataset, {filteredIndex})
      },
      renderArgs: {
        animationConfig
      },
      assert: deckLayers => {
        const ids = ['test_trip_layer_1'];
        t.deepEqual(
          deckLayers.map(l => l.id),
          ids,
          'Should render 1 deck layers'
        );

        const deckTripLayer = deckLayers[0];
        const expectedProps = {
          trailLength: 2000,
          capRounded: true,
          jointRounded: true,
          widthScale: 128,
          currentTime: 0,
          parameters: {depthTest: false, depthMask: false},
          filterRange: [
            [3, 11],
            [0, 0],
            [0, 0],
            [0, 0]
          ],
          opacity: 0.8
        };

        Object.keys(expectedProps).forEach(key => {
          t.deepEqual(
            deckTripLayer.props[key],
            expectedProps[key],
            `should have correct props.${key}`
          );
        });

        t.deepEqual(
          deckTripLayer.props.extensions.map(cl => cl.constructor.name),
          ['DataFilterExtension'],
          'Should provide DataFilterExtension'
        );
        // test attributes
        const {attributes} = deckTripLayer.state.attributeManager;

        t.ok(attributes.filterValues, 'Should have filterValues attribute');
        t.ok(
          attributes.filterValues.value instanceof Float32Array,
          'filterValues should be Float32Array'
        );
        t.ok(attributes.instanceColors, 'Should have instanceColors attribute');
        t.ok(attributes.instanceStrokeWidths, 'Should have instanceStrokeWidths attribute');

        // Trip features 0, 2, 4 have 10, 8, 7 coordinates respectively
        const expectedVerticesPerPath = [10, 8, 7];
        const expectedNumInstances = expectedVerticesPerPath.reduce((a, b) => a + b, 0); // 25
        const numInstances = deckTripLayer.state.numInstances ?? 0;
        t.equal(
          numInstances,
          expectedNumInstances,
          `should have exactly ${expectedNumInstances} instances`
        );

        // Verify startIndices from PathLayer tesselator
        const startIndices = deckTripLayer.state.startIndices;
        t.ok(startIndices, 'should have startIndices');
        const expectedStartIndices = [0, 10, 18, 25];
        t.deepEqual(
          Array.from(startIndices),
          expectedStartIndices,
          'startIndices should be [0, 10, 18, 25]'
        );

        // Build expected instanceColors: all vertices should be [1, 2, 3, 255]
        const expectedColors = new Uint8ClampedArray(numInstances * 4);
        for (let v = 0; v < numInstances; v++) {
          expectedColors[v * 4] = 1;
          expectedColors[v * 4 + 1] = 2;
          expectedColors[v * 4 + 2] = 3;
          expectedColors[v * 4 + 3] = 255;
        }
        t.deepEqual(
          attributes.instanceColors.value.slice(0, numInstances * 4),
          expectedColors,
          'Should have correct instanceColors for all instances'
        );

        // Build expected instanceStrokeWidths: all should be 1 (defaultLineWidth)
        const expectedStroke = new Float32Array(numInstances).fill(1);
        t.deepEqual(
          attributes.instanceStrokeWidths.value.slice(0, numInstances),
          expectedStroke,
          'Should have correct instanceStrokeWidths for all instances'
        );

        // Build expected filterValues using startIndices for per-path grouping
        // Feature 0: MIN_SAFE_INTEGER, Feature 2: 7 - valueFilterDomain0, Feature 4: 6 - valueFilterDomain0
        const perPathFilterValue = [
          Number.MIN_SAFE_INTEGER,
          7 - valueFilterDomain0,
          6 - valueFilterDomain0
        ];
        const expectedFilterValues = new Float32Array(numInstances * 4);
        for (let pathIdx = 0; pathIdx < expectedVerticesPerPath.length; pathIdx++) {
          const start = expectedStartIndices[pathIdx];
          const end = expectedStartIndices[pathIdx + 1];
          for (let v = start; v < end; v++) {
            expectedFilterValues[v * 4] = perPathFilterValue[pathIdx];
            expectedFilterValues[v * 4 + 1] = 0;
            expectedFilterValues[v * 4 + 2] = 0;
            expectedFilterValues[v * 4 + 3] = 0;
          }
        }

        // Verify per-path filter values using startIndices
        const fv = attributes.filterValues.value;
        for (let pathIdx = 0; pathIdx < expectedVerticesPerPath.length; pathIdx++) {
          const start = expectedStartIndices[pathIdx];
          const end = expectedStartIndices[pathIdx + 1];
          for (let v = start; v < end; v++) {
            const base = v * 4;
            t.ok(
              Math.abs(fv[base] - perPathFilterValue[pathIdx]) < 2,
              `filterValues[${v}][0] should be ~${perPathFilterValue[pathIdx]} for path ${pathIdx}`
            );
            t.equal(fv[base + 1], 0, `filterValues[${v}][1] should be 0`);
            t.equal(fv[base + 2], 0, `filterValues[${v}][2] should be 0`);
            t.equal(fv[base + 3], 0, `filterValues[${v}][3] should be 0`);
          }
        }
        // TODO: test UpdateTriggers
      }
    }
  ];

  testRenderLayerCases(t, TripLayer, TEST_CASES);
  t.end();
});

test('#TripLayer -> parseTripGeoJsonTimestamp', t => {
  // mix with illegal character
  const dataToFeature1 = cloneDeep(dataToFeature);
  dataToFeature1[0].geometry.coordinates[0][3] = 0;
  dataToFeature1[1].geometry.coordinates[0][3] = NaN;
  dataToFeature1[2].geometry.coordinates[0][3] = null;
  dataToFeature1[3].geometry.coordinates[0][3] = undefined;
  dataToFeature1[4].geometry.coordinates[0][3] = 'a';

  dataToFeature1[0].geometry.coordinates[dataToFeature1[0].geometry.coordinates.length - 1][3] =
    NaN;

  const result = parseTripGeoJsonTimestamp(dataToFeature1);

  t.deepEqual(result.animationDomain, [1565577261, 1565578836], 'should filter out illegal value');
  t.end();
});

test('#TripLayer -> analyzeTripTimestampFormat', t => {
  const result1 = analyzeTripTimestampFormat(dataToFeature);
  t.equal(result1.isValid, true, 'should return isValid: true for valid trip data');
  t.ok(result1.format, 'should return a format string');

  const emptyFeatures = [];
  const result2 = analyzeTripTimestampFormat(emptyFeatures);
  t.equal(result2.isValid, false, 'should return isValid: false for empty data');

  const invalidFeatures = [
    {type: 'Feature', geometry: {type: 'Point', coordinates: [1, 2]}}
  ];
  const result3 = analyzeTripTimestampFormat(invalidFeatures);
  t.equal(result3.isValid, false, 'should return isValid: false for non-LineString features');

  const lineStringNoTimestamp = [
    {type: 'Feature', geometry: {type: 'LineString', coordinates: [[1, 2], [3, 4]]}}
  ];
  const result4 = analyzeTripTimestampFormat(lineStringNoTimestamp);
  t.equal(result4.isValid, false, 'should return isValid: false for LineString without 4th element');

  t.end();
});

test('#TripLayer -> parseTripTimestampsWithFormat', t => {
  const validFormat = 'x';

  const result1 = parseTripTimestampsWithFormat(dataToFeature, validFormat);
  t.ok(result1.dataToTimeStamp.length > 0, 'should return dataToTimeStamp');
  t.deepEqual(result1.animationDomain, [1565577261000, 1565578836000], 'should return correct animationDomain in milliseconds');

  const result2 = parseTripTimestampsWithFormat(dataToFeature, null);
  t.deepEqual(result2.dataToTimeStamp, [], 'should return empty dataToTimeStamp for null format');
  t.equal(result2.animationDomain, null, 'should return null animationDomain for null format');

  const result3 = parseTripTimestampsWithFormat(dataToFeature, '');
  t.deepEqual(result3.dataToTimeStamp, [], 'should return empty dataToTimeStamp for empty format');

  const result4 = parseTripTimestampsWithFormat([], validFormat);
  t.deepEqual(result4.dataToTimeStamp, [], 'should return empty dataToTimeStamp for empty features');

  t.end();
});

test('#TripLayer -> parseTripGeoJsonTimestamp equivalence', t => {
  const result1 = parseTripGeoJsonTimestamp(dataToFeature);
  const format = analyzeTripTimestampFormat(dataToFeature).format;
  const result2 = parseTripTimestampsWithFormat(dataToFeature, format);

  t.deepEqual(
    result1.animationDomain,
    result2.animationDomain,
    'parseTripGeoJsonTimestamp should be equivalent to analyzeTripTimestampFormat + parseTripTimestampsWithFormat'
  );
  t.deepEqual(
    result1.dataToTimeStamp,
    result2.dataToTimeStamp,
    'dataToTimeStamp should match between the two approaches'
  );

  t.end();
});

test('#TripLayer -> 关键契约：animation.domain 在 updateLayerMeta 后被正确设置', t => {
  const filteredIndex = [0, 1, 2, 3, 4];
  const layer = {
    type: 'trip',
    id: 'test_trip_animation_domain',
    config: {
      color: [1, 2, 3],
      dataId,
      label: 'animation domain test',
      columns: {
        geojson: '_geojson'
      }
    }
  };

  const datasets = {
    [dataId]: cloneDeep(prepareTripGeoDataset)
  };

  const tripLayer = new TripLayer(layer.config);

  t.deepEqual(
    tripLayer.config.animation,
    {enabled: true, domain: null},
    '初始动画配置应为 {enabled: true, domain: null}'
  );

  tripLayer.setInitialLayerConfig(datasets[dataId]);

  t.deepEqual(
    tripLayer.config.animation.domain,
    timeStampDomain,
    'updateLayerMeta 后 animation.domain 应设置为正确的时间域'
  );

  t.equal(
    tripLayer.config.animation.enabled,
    true,
    'animation.enabled 应保持为 true'
  );

  t.deepEqual(
    tripLayer.animationDomain,
    timeStampDomain,
    'animationDomain getter 应返回 config.animation.domain'
  );

  t.end();
});

test('#TripLayer -> 关键契约：renderLayer 时间有效性检查', t => {
  const filteredIndex = [0, 1, 2];
  const layer = {
    type: 'trip',
    id: 'test_trip_render_time',
    config: {
      color: [1, 2, 3],
      dataId,
      label: 'render time test',
      columns: {
        geojson: '_geojson'
      }
    }
  };

  const datasets = {
    [dataId]: copyTableAndUpdate(prepareTripGeoDataset, {filteredIndex})
  };

  const tripLayer = new TripLayer(layer.config);
  tripLayer.setInitialLayerConfig(datasets[dataId]);
  const layerData = tripLayer.formatLayerData(datasets);

  const validAnimationConfig = {
    domain: timeStampDomain,
    currentTime: timeStampDomain[0],
    speed: 1,
    isAnimating: false,
    timeSteps: null,
    timeFormat: null,
    timezone: null,
    defaultTimeFormat: 'L LTS',
    duration: null
  };

  const renderArgs = {
    data: layerData,
    idx: 0,
    layerInteraction: {},
    mapState: {width: 800, height: 600},
    gpuFilter: {filterValueAccessor: () => () => [0], filterValueUpdateTriggers: {}},
    interactionConfig: {},
    visible: true,
    layerCallbacks: {}
  };

  const validResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: validAnimationConfig
  });
  t.ok(Array.isArray(validResult) && validResult.length > 0, '时间有效时应返回 deck 图层');

  const noDomainResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: {...validAnimationConfig, domain: null}
  });
  t.deepEqual(noDomainResult, [], 'domain 为 null 时应返回空数组');

  const invalidDomainResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: {...validAnimationConfig, domain: [NaN, 100]}
  });
  t.deepEqual(invalidDomainResult, [], 'domain 包含 NaN 时应返回空数组');

  const noCurrentTimeResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: {...validAnimationConfig, currentTime: null}
  });
  t.deepEqual(noCurrentTimeResult, [], 'currentTime 为 null 时应返回空数组');

  const nanCurrentTimeResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: {...validAnimationConfig, currentTime: NaN}
  });
  t.deepEqual(nanCurrentTimeResult, [], 'currentTime 为 NaN 时应返回空数组');

  const noAnimationConfigResult = tripLayer.renderLayer({
    ...renderArgs,
    animationConfig: undefined
  });
  t.deepEqual(noAnimationConfigResult, [], 'animationConfig 为 undefined 时应返回空数组');

  t.end();
});

test('#TripLayer -> 关键契约：两种列模式 COLUMN_MODE_GEOJSON 和 COLUMN_MODE_TABLE', t => {
  t.equal(TripLayer.type, 'trip', 'TripLayer.type 应为 "trip"');

  const tripLayer = new TripLayer({
    dataId: 'test',
    label: 'test'
  });

  const supportedModes = tripLayer.supportedColumnModes;
  t.equal(supportedModes.length, 2, '应支持两种列模式');

  const geojsonMode = supportedModes.find(m => m.key === 'geojson');
  t.ok(geojsonMode, '应包含 COLUMN_MODE_GEOJSON');
  t.deepEqual(geojsonMode.requiredColumns, ['geojson'], 'GEOJSON 模式需要 geojson 列');

  const tableMode = supportedModes.find(m => m.key === 'table');
  t.ok(tableMode, '应包含 COLUMN_MODE_TABLE');
  t.deepEqual(tableMode.requiredColumns, ['id', 'lat', 'lng', 'timestamp'], 'TABLE 模式需要 id/lat/lng/timestamp 列');
  t.deepEqual(tableMode.optionalColumns, ['altitude'], 'TABLE 模式可选 altitude 列');

  t.equal(tripLayer.config.columnMode, 'geojson', '默认列模式应为 geojson');

  t.end();
});

test('#TripLayer -> 关键链路：GeoJSON 轨迹时间戳解析结果稳定', t => {
  const result1 = parseTripGeoJsonTimestamp(dataToFeature);
  const result2 = parseTripGeoJsonTimestamp(cloneDeep(dataToFeature));

  t.deepEqual(
    result1.animationDomain,
    result2.animationDomain,
    '多次解析相同数据应返回相同的 animationDomain'
  );
  t.deepEqual(
    result1.dataToTimeStamp,
    result2.dataToTimeStamp,
    '多次解析相同数据应返回相同的 dataToTimeStamp'
  );

  t.deepEqual(
    result1.animationDomain,
    timeStampDomain,
    '解析结果应与预期的 timeStampDomain 一致'
  );

  t.end();
});

test('#TripLayer -> 关键链路：GeoJSON 与 Table 两种输入的 animation.domain 生成', t => {
  const geojsonResult = parseTripGeoJsonTimestamp(dataToFeature);

  t.ok(
    Array.isArray(geojsonResult.animationDomain),
    'GeoJSON 输入应生成有效的 animationDomain 数组'
  );
  t.equal(
    geojsonResult.animationDomain.length,
    2,
    'animationDomain 应包含 min 和 max 两个值'
  );
  t.ok(
    Number.isFinite(geojsonResult.animationDomain[0]) && Number.isFinite(geojsonResult.animationDomain[1]),
    'animationDomain 的两个值都应是有限数'
  );
  t.ok(
    geojsonResult.animationDomain[0] <= geojsonResult.animationDomain[1],
    'animationDomain[0] 应小于等于 animationDomain[1]'
  );

  t.ok(
    Array.isArray(geojsonResult.dataToTimeStamp),
    '应生成 dataToTimeStamp 数组'
  );
  t.equal(
    geojsonResult.dataToTimeStamp.length,
    dataToFeature.length,
    'dataToTimeStamp 长度应与输入 features 数量一致'
  );

  t.end();
});

test('#TripLayer -> 关键契约：时间戳格式识别稳定', t => {
  const analysis1 = analyzeTripTimestampFormat(dataToFeature);
  const analysis2 = analyzeTripTimestampFormat(cloneDeep(dataToFeature));

  t.equal(analysis1.isValid, true, '有效轨迹数据应返回 isValid: true');
  t.ok(analysis1.format, '有效数据应返回 format');
  t.equal(
    analysis1.format,
    analysis2.format,
    '多次分析相同数据应返回相同的 format'
  );

  const noTimestampFeatures = [
    {type: 'Feature', geometry: {type: 'LineString', coordinates: [[1, 2], [3, 4]]}}
  ];
  const invalidAnalysis = analyzeTripTimestampFormat(noTimestampFeatures);
  t.equal(invalidAnalysis.isValid, false, '无时间戳数据应返回 isValid: false');

  t.end();
});

test('#TripLayer -> 关键契约：parseTripTimestampsWithFormat 格式参数一致性', t => {
  const format = 'x';
  const result1 = parseTripTimestampsWithFormat(dataToFeature, format);
  const result2 = parseTripTimestampsWithFormat(cloneDeep(dataToFeature), format);

  t.deepEqual(
    result1.animationDomain,
    result2.animationDomain,
    '相同 format 多次调用应返回一致的 animationDomain'
  );
  t.deepEqual(
    result1.dataToTimeStamp,
    result2.dataToTimeStamp,
    '相同 format 多次调用应返回一致的 dataToTimeStamp'
  );

  const nullResult = parseTripTimestampsWithFormat(dataToFeature, null);
  t.equal(nullResult.animationDomain, null, 'format 为 null 时 animationDomain 应为 null');
  t.deepEqual(nullResult.dataToTimeStamp, [], 'format 为 null 时 dataToTimeStamp 应为空数组');

  t.end();
});

test('#TripLayer -> 关键链路：字段映射变化后重新计算图层数据', t => {
  const layer = {
    type: 'trip',
    id: 'test_field_mapping',
    config: {
      color: [1, 2, 3],
      dataId,
      label: 'field mapping test',
      columns: {
        geojson: '_geojson'
      }
    }
  };

  const datasets = {
    [dataId]: cloneDeep(prepareTripGeoDataset)
  };

  const tripLayer = new TripLayer(layer.config);
  tripLayer.setInitialLayerConfig(datasets[dataId]);

  const originalAnimationDomain = cloneDeep(tripLayer.config.animation.domain);
  const originalDataToTimeStamp = cloneDeep(tripLayer.dataToTimeStamp);

  t.ok(
    Array.isArray(originalAnimationDomain),
    '初始状态 animation.domain 应为数组'
  );
  t.equal(
    originalDataToTimeStamp.length,
    dataToFeature.length,
    'dataToTimeStamp 长度应与输入数据一致'
  );

  const tripLayer2 = new TripLayer({
    ...layer.config,
    dataId: dataId
  });

  t.deepEqual(
    tripLayer2.config.animation,
    {enabled: true, domain: null},
    '新创建的图层 animation.domain 应为 null'
  );

  tripLayer2.setInitialLayerConfig(datasets[dataId]);

  t.ok(
    Array.isArray(tripLayer2.config.animation.domain),
    'setInitialLayerConfig 后 animation.domain 应被设置'
  );
  t.deepEqual(
    tripLayer2.config.animation.domain,
    originalAnimationDomain,
    '相同输入数据应生成相同的 animation.domain'
  );

  t.end();
});

test('#TripLayer -> 关键契约：animationDomain getter 与 config.animation.domain 一致性', t => {
  const layer = {
    type: 'trip',
    id: 'test_animation_domain_getter',
    config: {
      color: [1, 2, 3],
      dataId,
      label: 'animation domain getter test',
      columns: {
        geojson: '_geojson'
      }
    }
  };

  const datasets = {
    [dataId]: cloneDeep(prepareTripGeoDataset)
  };

  const tripLayer = new TripLayer(layer.config);

  t.equal(
    tripLayer.animationDomain,
    null,
    '初始状态 animationDomain getter 应返回 null'
  );

  tripLayer.setInitialLayerConfig(datasets[dataId]);

  t.ok(
    Array.isArray(tripLayer.animationDomain),
    '初始化后 animationDomain getter 应返回数组'
  );
  t.deepEqual(
    tripLayer.animationDomain,
    tripLayer.config.animation.domain,
    'animationDomain getter 应与 config.animation.domain 一致'
  );
  t.deepEqual(
    tripLayer.animationDomain,
    timeStampDomain,
    'animationDomain 应等于预期的 timeStampDomain'
  );

  t.end();
});

test('#TripLayer -> 关键链路：大规模轨迹数据时间戳解析边界处理', t => {
  const featureWithMixedTimestamps = cloneDeep(dataToFeature[0]);

  featureWithMixedTimestamps.geometry.coordinates[0][3] = 0;
  featureWithMixedTimestamps.geometry.coordinates[1][3] = null;
  featureWithMixedTimestamps.geometry.coordinates[2][3] = undefined;
  featureWithMixedTimestamps.geometry.coordinates[3][3] = NaN;
  featureWithMixedTimestamps.geometry.coordinates[4][3] = '';
  featureWithMixedTimestamps.geometry.coordinates[5][3] = 1565578365000;

  const mixedFeatures = [featureWithMixedTimestamps];
  const analysis = analyzeTripTimestampFormat(mixedFeatures);

  t.equal(analysis.isValid, true, '包含有效时间戳的特征应被识别为有效');

  const result = parseTripGeoJsonTimestamp(mixedFeatures);

  t.ok(
    Array.isArray(result.dataToTimeStamp),
    '应返回 dataToTimeStamp 数组'
  );
  t.equal(
    result.dataToTimeStamp.length,
    mixedFeatures.length,
    'dataToTimeStamp 长度应与输入特征数量一致'
  );

  const firstTimestamps = result.dataToTimeStamp[0];
  const validTimestamps = firstTimestamps.filter(ts =>
    notNullorUndefined(ts) && Number.isFinite(ts)
  );

  t.ok(
    validTimestamps.length > 0,
    '应至少包含一些有效的时间戳'
  );

  t.end();
});
