// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

/* eslint-disable complexity */
import {FormattedMessage} from '@kepler.gl/localization';
import React, {Component, Fragment} from 'react';
import styled from 'styled-components';

import ItemSelector from '../../common/item-selector/item-selector';
import {Input, PanelLabel, SidePanelSection, Button, Switch} from '../../common/styled-components';

import SourceDataSelectorFactory from '../common/source-data-selector';
import AggrScaleSelectorFactory from './aggr-scale-selector';
import ChannelByValueSelectorFactory from './channel-by-value-selector';
import HowToButton from './how-to-button';
import {
  ArcLayerColorSelectorFactory,
  LayerColorRangeSelectorFactory,
  LayerColorSelectorFactory
} from './layer-color-selector';
import LayerColumnModeConfigFactory from './layer-column-mode-config';
import LayerConfigGroupFactory, {ConfigGroupCollapsibleContent} from './layer-config-group';
import LayerErrorMessage from './layer-error-message';
import LayerTypeSelectorFactory from './layer-type-selector';
import TextLabelPanelFactory from './text-label-panel';
import VisConfigSliderFactory from './vis-config-slider';
import VisConfigSwitchFactory from './vis-config-switch';

import RasterTileLayerConfiguratorFactory from './raster-tile-layer-configurator';
import VectorTileLayerConfiguratorFactory from './vector-tile-layer-configurator';

import {ActionHandler, toggleModal} from '@kepler.gl/actions';
import {AGGREGATION_TYPE_OPTIONS, LAYER_TYPES} from '@kepler.gl/constants';
import {AggregationLayer, Layer, LayerBaseConfig, VisualChannel} from '@kepler.gl/layers';
import {AnomalyPreviewConfig, AnomalyPreviewResult} from '@kepler.gl/layers';

import {matchDatasetType, Datasets} from '@kepler.gl/table';
import {ColorUI, LayerVisConfig, NestedPartial} from '@kepler.gl/types';
import {capitalizeFirstLetter} from '@kepler.gl/utils';

const FLOW_RENDERING_MODE_LABELS: Record<string, string> = {
  straight: 'Straight',
  curved: 'Curved',
  'animated-straight': 'Animated'
};

const AnomalyPreviewSection = styled.div`
  background: ${props => props.theme.panelBackground};
  border-radius: 4px;
  padding: 12px;
  margin: 8px 0;
  border: 1px solid ${props => props.theme.borderColor};
`;

const AnomalyPreviewHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
`;

const AnomalyPreviewTitle = styled.div`
  font-size: 12px;
  font-weight: 500;
  color: ${props => props.theme.titleColor};
  display: flex;
  align-items: center;
  gap: 8px;
`;

const AnomalyWarningBadge = styled.span`
  background: #ff9800;
  color: white;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
`;

const AnomalyToggleRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed ${props => props.theme.borderColor};
`;

const AnomalyToggleLabel = styled.span`
  font-size: 11px;
  color: ${props => props.theme.subtextColor};
`;

type LayerConfiguratorProps = {
  layer: Layer;
  datasets: Datasets;
  layerTypeOptions: {
    id: string;
    label: string;
    icon: React.ElementType;
    requireData: boolean;
  }[];
  openModal: ActionHandler<typeof toggleModal>;
  updateLayerConfig: (newConfig: Partial<LayerBaseConfig>) => void;
  updateLayerType: (newType: string) => void;
  updateLayerVisConfig: (newVisConfig: Partial<LayerVisConfig>) => void;
  updateLayerVisualChannelConfig: (
    newConfig: Partial<LayerBaseConfig>,
    channel: string,
    newVisConfig?: Partial<LayerVisConfig>
  ) => void;
  updateLayerColorUI: (prop: string, newConfig: NestedPartial<ColorUI>) => void;
  updateLayerTextLabel: (idx: number | 'all', prop: string, value: any) => void;
  disableTypeSelect?: boolean;
};

type AggregationSelectorProps = {
  channel: VisualChannel;
  layer: AggregationLayer;
  onChange: (
    val: Record<
      string,
      string | number | boolean | object | readonly (string | number | boolean | object)[] | null
    >,
    key: string
  ) => void;
};

const StyledLayerConfigurator = styled.div.attrs({
  className: 'layer-panel__config'
})`
  position: relative;
  margin-top: ${props => props.theme.layerConfiguratorMargin};
  padding: ${props => props.theme.layerConfiguratorPadding};
  border-left: ${props => props.theme.layerConfiguratorBorder} dashed
    ${props => props.theme.layerConfiguratorBorderColor};
`;

const StyledLayerVisualConfigurator = styled.div.attrs({
  className: 'layer-panel__config__visualC-config'
})`
  margin-top: 12px;
`;

export const getLayerFields = (datasets: Datasets, layer: Layer) =>
  datasets[layer.config?.dataId || ''] ? datasets[layer.config.dataId].fields : [];

/** Return any to be able to customize the Dataset entity */
export const getLayerDataset = (datasets: Datasets, layer: Layer): any =>
  datasets[layer.config?.dataId || ''];

export const getLayerConfiguratorProps = (props: LayerConfiguratorProps) => ({
  layer: props.layer,
  fields: getLayerFields(props.datasets, props.layer),
  onChange: props.updateLayerConfig,
  setColorUI: props.updateLayerColorUI
});

export const getVisConfiguratorProps = (props: LayerConfiguratorProps) => ({
  layer: props.layer,
  fields: getLayerFields(props.datasets, props.layer),
  onChange: props.updateLayerVisConfig,
  setColorUI: props.updateLayerColorUI
});

export const getLayerChannelConfigProps = (props: LayerConfiguratorProps) => ({
  layer: props.layer,
  dataset: getLayerDataset(props.datasets, props.layer),
  fields: getLayerFields(props.datasets, props.layer),
  onChange: props.updateLayerVisualChannelConfig,
  setColorUI: props.updateLayerColorUI
});

LayerConfiguratorFactory.deps = [
  SourceDataSelectorFactory,
  VisConfigSliderFactory,
  TextLabelPanelFactory,
  LayerConfigGroupFactory,
  ChannelByValueSelectorFactory,
  LayerColumnModeConfigFactory,
  LayerTypeSelectorFactory,
  VisConfigSwitchFactory,
  LayerColorSelectorFactory,
  LayerColorRangeSelectorFactory,
  ArcLayerColorSelectorFactory,
  AggrScaleSelectorFactory,
  VectorTileLayerConfiguratorFactory,
  RasterTileLayerConfiguratorFactory
];

export default function LayerConfiguratorFactory(
  SourceDataSelector: ReturnType<typeof SourceDataSelectorFactory>,
  VisConfigSlider: ReturnType<typeof VisConfigSliderFactory>,
  TextLabelPanel: ReturnType<typeof TextLabelPanelFactory>,
  LayerConfigGroup: ReturnType<typeof LayerConfigGroupFactory>,
  ChannelByValueSelector: ReturnType<typeof ChannelByValueSelectorFactory>,
  LayerColumnModeConfig: ReturnType<typeof LayerColumnModeConfigFactory>,
  LayerTypeSelector: ReturnType<typeof LayerTypeSelectorFactory>,
  VisConfigSwitch: ReturnType<typeof VisConfigSwitchFactory>,
  LayerColorSelector: ReturnType<typeof LayerColorSelectorFactory>,
  LayerColorRangeSelector: ReturnType<typeof LayerColorRangeSelectorFactory>,
  ArcLayerColorSelector: ReturnType<typeof ArcLayerColorSelectorFactory>,
  AggrScaleSelector: ReturnType<typeof AggrScaleSelectorFactory>,
  VectorTileLayerConfigurator: ReturnType<typeof VectorTileLayerConfiguratorFactory>,
  RasterTileLayerConfigurator: ReturnType<typeof RasterTileLayerConfiguratorFactory>
): React.ComponentType<LayerConfiguratorProps> {
  class LayerConfigurator extends Component<LayerConfiguratorProps> {
    _renderPointLayerConfig(props) {
      return this._renderScatterplotLayerConfig(props, true);
    }

    _renderIconLayerConfig(props) {
      return this._renderScatterplotLayerConfig(props, false);
    }

    _renderVectorTileLayerConfig(props) {
      return <VectorTileLayerConfigurator {...props} />;
    }

    _renderRasterTileLayerConfig(props) {
      return <RasterTileLayerConfigurator {...props} />;
    }

    _renderScatterplotLayerConfig(
      {layer, visConfiguratorProps, layerChannelConfigProps, layerConfiguratorProps},
      showInteractionControls
    ) {
      return (
        <StyledLayerVisualConfigurator>
          {/* Fill Color */}
          <LayerConfigGroup
            {...(layer.visConfigSettings.filled || {label: 'layer.color'})}
            {...visConfiguratorProps}
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            {layer.config.colorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} />
            ) : (
              <LayerColorSelector {...layerConfiguratorProps} />
            )}

            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* outline color */}
          {layer.type === LAYER_TYPES.point ? (
            <LayerConfigGroup
              {...layer.visConfigSettings.outline}
              {...visConfiguratorProps}
              collapsible
            >
              <ChannelByValueSelector
                channel={layer.visualChannels.strokeColor}
                {...layerChannelConfigProps}
              />
              {layer.config.strokeColorField ? (
                <LayerColorRangeSelector {...visConfiguratorProps} property="strokeColorRange" />
              ) : (
                <LayerColorSelector
                  {...visConfiguratorProps}
                  selectedColor={layer.config.visConfig.strokeColor}
                  property="strokeColor"
                />
              )}
              <ConfigGroupCollapsibleContent>
                <VisConfigSlider
                  {...layer.visConfigSettings.thickness}
                  {...visConfiguratorProps}
                  disabled={!layer.config.visConfig.outline}
                />
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}

          {/* Radius */}
          <LayerConfigGroup label={'layer.radius'} collapsible>
            {!layer.config.sizeField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.radius}
                {...visConfiguratorProps}
                label={false}
                disabled={Boolean(layer.config.sizeField)}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.radiusRange}
                {...visConfiguratorProps}
                label={false}
                disabled={!layer.config.sizeField || layer.config.visConfig.fixedRadius}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <ChannelByValueSelector
                channel={layer.visualChannels.size}
                {...layerChannelConfigProps}
              />
              {layer.config.sizeField ? (
                <VisConfigSwitch
                  {...layer.visConfigSettings.fixedRadius}
                  {...visConfiguratorProps}
                />
              ) : null}
              <VisConfigSwitch {...layer.visConfigSettings.billboard} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* text label */}
          <TextLabelPanel
            id={layer.id}
            fields={visConfiguratorProps.fields}
            updateLayerTextLabel={this.props.updateLayerTextLabel}
            textLabel={layer.config.textLabel}
          />

          {/* Interaction */}
          {showInteractionControls ? (
            <LayerConfigGroup label={'layer.interaction'} collapsible>
              <VisConfigSwitch {...layer.visConfigSettings.allowHover} {...visConfiguratorProps} />
              <ConfigGroupCollapsibleContent>
                <VisConfigSwitch
                  {...layer.visConfigSettings.showNeighborOnHover}
                  {...visConfiguratorProps}
                />
                <VisConfigSwitch
                  {...layer.visConfigSettings.showHighlightColor}
                  {...visConfiguratorProps}
                />
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}
        </StyledLayerVisualConfigurator>
      );
    }

    _renderClusterLayerConfig({layer, visConfiguratorProps, layerChannelConfigProps}) {
      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup label={'layer.color'} collapsible>
            <LayerColorRangeSelector {...visConfiguratorProps} />
            <AggrScaleSelector {...layerChannelConfigProps} channel={layer.visualChannels.color} />
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            <ConfigGroupCollapsibleContent>
              {layer.visConfigSettings.colorAggregation.condition(layer.config) ? (
                <AggregationTypeSelector
                  {...layer.visConfigSettings.colorAggregation}
                  {...layerChannelConfigProps}
                  channel={layer.visualChannels.color}
                />
              ) : null}
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Cluster Radius */}
          <LayerConfigGroup label={'layer.radius'} collapsible>
            <VisConfigSlider {...layer.visConfigSettings.clusterRadius} {...visConfiguratorProps} />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.radiusRange} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    _renderHeatmapLayerConfig({layer, visConfiguratorProps, layerChannelConfigProps}) {
      const {visConfig} = layer.config;
      const aggregationOptions = (layer.visConfigSettings.aggregation?.options || []).map(key => ({
        id: key,
        label: key.charAt(0) + key.slice(1).toLowerCase()
      }));
      const selectedAggregation = aggregationOptions.find(({id}) => id === visConfig.aggregation);

      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup label={'layer.color'} collapsible>
            <LayerColorRangeSelector {...visConfiguratorProps} />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>
          {/* Radius */}
          <LayerConfigGroup label={'layer.radius'}>
            <VisConfigSlider
              {...layer.visConfigSettings.radius}
              {...visConfiguratorProps}
              label={false}
            />
          </LayerConfigGroup>
          {/* Intensity & Threshold */}
          <LayerConfigGroup label={'layer.heatmap'}>
            <VisConfigSlider {...layer.visConfigSettings.intensity} {...visConfiguratorProps} />
            <VisConfigSlider {...layer.visConfigSettings.threshold} {...visConfiguratorProps} />
          </LayerConfigGroup>
          {/* Weight */}
          <LayerConfigGroup label={'layer.weight'}>
            <ChannelByValueSelector
              channel={layer.visualChannels.weight}
              {...layerChannelConfigProps}
            />
          </LayerConfigGroup>
          {/* Aggregation */}
          <LayerConfigGroup label={'layer.aggregation'}>
            <SidePanelSection>
              <PanelLabel>
                <FormattedMessage id={'layerVisConfigs.weightAggregation'} />
              </PanelLabel>
              <ItemSelector
                selectedItems={selectedAggregation}
                options={aggregationOptions}
                displayOption="label"
                getOptionValue="id"
                multiSelect={false}
                searchable={false}
                onChange={value => visConfiguratorProps.onChange({aggregation: value})}
              />
            </SidePanelSection>
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    _renderGridLayerConfig(props) {
      return this._renderAggregationLayerConfig(props);
    }

    _renderHexagonLayerConfig(props) {
      return this._renderAggregationLayerConfig(props);
    }

    _renderAggregationLayerConfig({layer, visConfiguratorProps, layerChannelConfigProps}) {
      const {config} = layer;
      const {
        visConfig: {enable3d, fixedHeight}
      } = config;
      const elevationByDescription = 'layer.elevationByDescription';
      const colorByDescription = 'layer.colorByDescription';

      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup label={'layer.color'} collapsible>
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            <AggrScaleSelector {...layerChannelConfigProps} channel={layer.visualChannels.color} />
            <LayerColorRangeSelector {...visConfiguratorProps} />

            <ConfigGroupCollapsibleContent>
              {layer.visConfigSettings.colorAggregation.condition(layer.config) ? (
                <AggregationTypeSelector
                  {...layer.visConfigSettings.colorAggregation}
                  {...layerChannelConfigProps}
                  description={colorByDescription}
                  channel={layer.visualChannels.color}
                />
              ) : null}
              {layer.visConfigSettings.percentile &&
              layer.visConfigSettings.percentile.condition(layer.config) ? (
                <VisConfigSlider
                  {...layer.visConfigSettings.percentile}
                  {...visConfiguratorProps}
                />
              ) : null}
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Cell size */}
          <LayerConfigGroup label={'layer.radius'} collapsible>
            <VisConfigSlider {...layer.visConfigSettings.worldUnitSize} {...visConfiguratorProps} />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.coverage} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Elevation */}
          {layer.visConfigSettings.enable3d ? (
            <LayerConfigGroup
              {...layer.visConfigSettings.enable3d}
              {...visConfiguratorProps}
              collapsible
            >
              <VisConfigSlider
                {...layer.visConfigSettings.elevationScale}
                {...visConfiguratorProps}
                label={'layerVisConfigs.heightMultiplier'}
              />
              <ConfigGroupCollapsibleContent>
                <ChannelByValueSelector
                  {...layerChannelConfigProps}
                  channel={layer.visualChannels.size}
                  description={elevationByDescription}
                  disabled={!enable3d}
                />
                {layer.visConfigSettings.sizeAggregation.condition(layer.config) ? (
                  <AggregationTypeSelector
                    {...layer.visConfigSettings.sizeAggregation}
                    {...layerChannelConfigProps}
                    channel={layer.visualChannels.size}
                  />
                ) : null}
                <AggrScaleSelector
                  {...layerChannelConfigProps}
                  channel={layer.visualChannels.size}
                  label={'Height Scale'}
                />
                <VisConfigSlider
                  {...layer.visConfigSettings.sizeRange}
                  {...visConfiguratorProps}
                  label={'layerVisConfigs.heightRange'}
                  disabled={fixedHeight}
                />
                <VisConfigSwitch
                  {...layer.visConfigSettings.fixedHeight}
                  {...visConfiguratorProps}
                />
                {layer.visConfigSettings.elevationPercentile.condition(layer.config) ? (
                  <VisConfigSlider
                    {...layer.visConfigSettings.elevationPercentile}
                    {...visConfiguratorProps}
                  />
                ) : null}
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}
        </StyledLayerVisualConfigurator>
      );
    }

    // TODO: Shan move these into layer class
    _renderHexagonIdLayerConfig({
      layer,
      visConfiguratorProps,
      layerConfiguratorProps,
      layerChannelConfigProps
    }) {
      return (
        <StyledLayerVisualConfigurator>
          {/* Fill */}
          <LayerConfigGroup
            {...layer.visConfigSettings.filled}
            {...visConfiguratorProps}
            label={'layer.fillColor'}
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            {layer.config.colorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} />
            ) : (
              <LayerColorSelector {...layerConfiguratorProps} />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider
                {...layer.visConfigSettings.opacity}
                {...visConfiguratorProps}
                disabled={!layer.config.visConfig.filled}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Outline */}
          <LayerConfigGroup
            {...layer.visConfigSettings.outline}
            {...visConfiguratorProps}
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.strokeColor}
              {...layerChannelConfigProps}
            />
            {layer.config.strokeColorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} property="strokeColorRange" />
            ) : (
              <LayerColorSelector
                {...visConfiguratorProps}
                selectedColor={layer.config.visConfig.strokeColor}
                property="strokeColor"
              />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider
                {...layer.visConfigSettings.strokeOpacity}
                {...visConfiguratorProps}
                disabled={!layer.config.visConfig.outline}
              />
              <VisConfigSlider
                {...layer.visConfigSettings.thickness}
                {...visConfiguratorProps}
                disabled={!layer.config.visConfig.outline}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Coverage */}
          <LayerConfigGroup label={'layer.coverage'} collapsible>
            {!layer.config.coverageField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.coverage}
                {...visConfiguratorProps}
                label={false}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.coverageRange}
                {...visConfiguratorProps}
                label={false}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <ChannelByValueSelector
                channel={layer.visualChannels.coverage}
                {...layerChannelConfigProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* height */}
          <LayerConfigGroup
            {...layer.visConfigSettings.enable3d}
            {...visConfiguratorProps}
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.size}
              {...layerChannelConfigProps}
            />
            <VisConfigSlider
              {...layer.visConfigSettings.elevationScale}
              {...visConfiguratorProps}
              label={'layerVisConfigs.heightMultiplier'}
            />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider
                {...layer.visConfigSettings.sizeRange}
                {...visConfiguratorProps}
                label="layerVisConfigs.heightRange"
              />
              <VisConfigSwitch {...layer.visConfigSettings.fixedHeight} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* text label */}
          <TextLabelPanel
            id={layer.id}
            fields={visConfiguratorProps.fields}
            updateLayerTextLabel={this.props.updateLayerTextLabel}
            textLabel={layer.config.textLabel}
          />
        </StyledLayerVisualConfigurator>
      );
    }

    _renderArcLayerConfig(args) {
      return this._renderLineLayerConfig(args);
    }

    _renderLineLayerConfig({
      layer,
      visConfiguratorProps,
      layerConfiguratorProps,
      layerChannelConfigProps
    }) {
      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup label={'layer.color'} collapsible>
            <ChannelByValueSelector
              channel={layer.visualChannels.sourceColor}
              {...layerChannelConfigProps}
            />
            {layer.config.colorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} />
            ) : (
              <ArcLayerColorSelector
                layer={layer}
                setColorUI={layerConfiguratorProps.setColorUI}
                onChangeConfig={layerConfiguratorProps.onChange}
                onChangeVisConfig={visConfiguratorProps.onChange}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* thickness */}
          <LayerConfigGroup label={'layer.stroke'} collapsible>
            {layer.config.sizeField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.sizeRange}
                {...visConfiguratorProps}
                disabled={!layer.config.sizeField}
                label={false}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.thickness}
                {...visConfiguratorProps}
                label={false}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <ChannelByValueSelector
                channel={layer.visualChannels.size}
                {...layerChannelConfigProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* elevation scale */}
          {layer.visConfigSettings.elevationScale ? (
            <LayerConfigGroup label="layerVisConfigs.elevationScale" collapsible>
              <VisConfigSlider
                {...layer.visConfigSettings.elevationScale}
                {...visConfiguratorProps}
              />
            </LayerConfigGroup>
          ) : null}
        </StyledLayerVisualConfigurator>
      );
    }

    _renderTripLayerConfig({
      layer,
      visConfiguratorProps,
      layerConfiguratorProps,
      layerChannelConfigProps
    }) {
      const {
        meta: {featureTypes = {}}
      } = layer;

      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup label={'layer.color'} collapsible>
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            {layer.config.colorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} />
            ) : (
              <LayerColorSelector {...layerConfiguratorProps} />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Stroke Width */}
          <LayerConfigGroup {...visConfiguratorProps} label="layer.strokeWidth" collapsible>
            {layer.config.sizeField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.sizeRange}
                {...visConfiguratorProps}
                label={false}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.thickness}
                {...visConfiguratorProps}
                label={false}
              />
            )}

            <ConfigGroupCollapsibleContent>
              <VisConfigSwitch {...layer.visConfigSettings.billboard} {...visConfiguratorProps} />
              <ChannelByValueSelector
                channel={layer.visualChannels.size}
                {...layerChannelConfigProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Trail Length*/}
          <LayerConfigGroup
            {...visConfiguratorProps}
            {...(featureTypes.polygon ? layer.visConfigSettings.stroked : {})}
            label="layer.trailLength"
            description="layer.trailLengthDescription"
            collapsible
          >
            <VisConfigSlider
              {...layer.visConfigSettings.trailLength}
              {...visConfiguratorProps}
              label={false}
            />
            <ConfigGroupCollapsibleContent>
              <VisConfigSwitch {...layer.visConfigSettings.fadeTrail} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Trajectory Anomaly Preview */}
          {this._renderAnomalyPreview(layer, layerConfiguratorProps.onChange)}
        </StyledLayerVisualConfigurator>
      );
    }

    _renderAnomalyPreview(
      layer: Layer,
      updateLayerConfig: (newConfig: Partial<LayerBaseConfig>) => void
    ) {
      const anomalyPreview = layer.meta?.anomalyPreview as AnomalyPreviewResult | undefined;
      const anomalyConfig = layer.config?.anomalyConfig as AnomalyPreviewConfig | undefined;

      const enabled = anomalyConfig?.enabled ?? true;
      const confirmed = anomalyConfig?.confirmed ?? false;

      const handleToggle = () => {
        updateLayerConfig({
          anomalyConfig: {...anomalyConfig, enabled: !enabled, confirmed: false}
        } as Partial<LayerBaseConfig>);
      };

      const handleConfirm = () => {
        updateLayerConfig({
          anomalyConfig: {...anomalyConfig, confirmed: true}
        } as Partial<LayerBaseConfig>);
      };

      if (!enabled) {
        return (
          <AnomalyPreviewSection>
            <AnomalyToggleRow>
              <AnomalyToggleLabel>
                <FormattedMessage id="layer.anomalyPreview.enable" defaultMessage="Anomaly Preview" />
              </AnomalyToggleLabel>
              <Switch checked={false} onChange={handleToggle} secondary />
            </AnomalyToggleRow>
          </AnomalyPreviewSection>
        );
      }

      const hasAnomalies = anomalyPreview?.hasAnomalies ?? false;
      const stats = anomalyPreview?.stats;
      const anomalies = anomalyPreview?.anomalies ?? [];

      if (!hasAnomalies || confirmed) {
        return (
          <AnomalyPreviewSection>
            <AnomalyPreviewHeader>
              <AnomalyPreviewTitle>
                <FormattedMessage id="layer.anomalyPreview.title" defaultMessage="Trajectory Anomaly Preview" />
                <span style={{color: '#4caf50', fontSize: '10px'}}>
                  {confirmed ? '(Confirmed)' : '(No issues detected)'}
                </span>
              </AnomalyPreviewTitle>
            </AnomalyPreviewHeader>
            <AnomalyToggleRow>
              <AnomalyToggleLabel>
                <FormattedMessage id="layer.anomalyPreview.enable" defaultMessage="Enable Preview" />
              </AnomalyToggleLabel>
              <Switch checked={enabled} onChange={handleToggle} secondary />
            </AnomalyToggleRow>
          </AnomalyPreviewSection>
        );
      }

      return (
        <AnomalyPreviewSection>
          <AnomalyPreviewHeader>
            <AnomalyPreviewTitle>
              <FormattedMessage id="layer.anomalyPreview.title" defaultMessage="Trajectory Anomaly Preview" />
              <AnomalyWarningBadge>{anomalies.length} issues</AnomalyWarningBadge>
            </AnomalyPreviewTitle>
          </AnomalyPreviewHeader>

          <div style={{display: 'flex', gap: '12px', fontSize: '11px', margin: '8px 0'}}>
            {stats?.invalidCoordinates ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                <span style={{fontWeight: 600, color: '#ff9800'}}>{stats.invalidCoordinates}</span>
                <FormattedMessage id="layer.anomalyPreview.invalidCoordinates" defaultMessage="invalid coords" />
              </div>
            ) : null}
            {stats?.timeOutOfOrder ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                <span style={{fontWeight: 600, color: '#ff9800'}}>{stats.timeOutOfOrder}</span>
                <FormattedMessage id="layer.anomalyPreview.timeOutOfOrder" defaultMessage="time order" />
              </div>
            ) : null}
            {stats?.brokenTrajectories ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                <span style={{fontWeight: 600, color: '#ff9800'}}>{stats.brokenTrajectories}</span>
                <FormattedMessage id="layer.anomalyPreview.brokenTrajectories" defaultMessage="broken" />
              </div>
            ) : null}
            {stats?.denseClusters ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                <span style={{fontWeight: 600, color: '#ff9800'}}>{stats.denseClusters}</span>
                <FormattedMessage id="layer.anomalyPreview.denseClusters" defaultMessage="dense" />
              </div>
            ) : null}
            {stats?.missingFields ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
                <span style={{fontWeight: 600, color: '#ff9800'}}>{stats.missingFields}</span>
                <FormattedMessage id="layer.anomalyPreview.missingFields" defaultMessage="missing fields" />
              </div>
            ) : null}
          </div>

          {anomalies.length > 0 && (
            <div
              style={{
                maxHeight: '120px',
                overflowY: 'auto',
                margin: '8px 0',
                padding: '4px',
                background: 'rgba(0, 0, 0, 0.03)',
                borderRadius: '4px'
              }}
            >
              {anomalies.slice(0, 5).map((a, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: '10px',
                    padding: '6px 8px',
                    margin: '2px 0',
                    borderRadius: '3px',
                    background:
                      a.type === 'invalid_coordinate' ? '#fff3e0' : 'transparent',
                    color: 'inherit',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    console.log('Jump to anomaly:', {
                      layerId: layer.id,
                      featureIndex: a.featureIndex,
                      pointIndex: a.pointIndex
                    });
                  }}
                >
                  <span style={{fontWeight: 600}}>[{a.type}]</span> {a.message}
                </div>
              ))}
              {anomalies.length > 5 && (
                <div style={{fontStyle: 'italic', color: '#888', fontSize: '10px', padding: '4px 8px'}}>
                  + {anomalies.length - 5} more anomalies...
                </div>
              )}
            </div>
          )}

          <div style={{display: 'flex', gap: '8px', marginTop: '12px'}}>
            <Button
              className="secondary"
              onClick={handleConfirm}
              style={{
                flex: 1,
                fontSize: '11px',
                padding: '6px 12px',
                minHeight: '28px',
                background: 'inherit',
                border: '1px solid #ddd'
              }}
            >
              <FormattedMessage id="layer.anomalyPreview.dismiss" defaultMessage="Dismiss" />
            </Button>
            <Button
              className="primary"
              onClick={handleConfirm}
              style={{flex: 1, fontSize: '11px', padding: '6px 12px', minHeight: '28px'}}
            >
              <FormattedMessage id="layer.anomalyPreview.confirm" defaultMessage="Confirm & Continue" />
            </Button>
          </div>

          <AnomalyToggleRow>
            <AnomalyToggleLabel>
              <FormattedMessage id="layer.anomalyPreview.enable" defaultMessage="Enable Preview" />
            </AnomalyToggleLabel>
            <Switch checked={enabled} onChange={handleToggle} secondary />
          </AnomalyToggleRow>
        </AnomalyPreviewSection>
      );
    }

    _renderGeojsonLayerConfig({
      layer,
      visConfiguratorProps,
      layerConfiguratorProps,
      layerChannelConfigProps
    }) {
      const {
        meta: {featureTypes = {}},
        config: {visConfig}
      } = layer;

      return (
        <StyledLayerVisualConfigurator>
          {/* Fill Color */}
          {featureTypes.polygon || featureTypes.point ? (
            <LayerConfigGroup
              {...layer.visConfigSettings.filled}
              {...visConfiguratorProps}
              label="layer.fillColor"
              collapsible
            >
              <ChannelByValueSelector
                channel={layer.visualChannels.color}
                {...layerChannelConfigProps}
              />
              {layer.config.colorField ? (
                <LayerColorRangeSelector {...visConfiguratorProps} />
              ) : (
                <LayerColorSelector {...layerConfiguratorProps} />
              )}
              <ConfigGroupCollapsibleContent>
                <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}

          {/* stroke color */}
          <LayerConfigGroup
            {...layer.visConfigSettings.stroked}
            {...visConfiguratorProps}
            label="layer.strokeColor"
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.strokeColor}
              {...layerChannelConfigProps}
            />
            {layer.config.strokeColorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} property="strokeColorRange" />
            ) : (
              <LayerColorSelector
                {...visConfiguratorProps}
                selectedColor={layer.config.visConfig.strokeColor}
                property="strokeColor"
              />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider
                {...layer.visConfigSettings.strokeOpacity}
                {...visConfiguratorProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Stroke Width */}
          <LayerConfigGroup
            {...visConfiguratorProps}
            {...(featureTypes.polygon ? layer.visConfigSettings.stroked : {})}
            label="layer.strokeWidth"
            collapsible
          >
            {layer.config.sizeField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.sizeRange}
                {...visConfiguratorProps}
                label={false}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.thickness}
                {...visConfiguratorProps}
                label={false}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <ChannelByValueSelector
                channel={layer.visualChannels.size}
                {...layerChannelConfigProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Elevation */}
          {featureTypes.polygon ? (
            <LayerConfigGroup
              {...visConfiguratorProps}
              {...layer.visConfigSettings.enable3d}
              disabled={!visConfig.filled}
              collapsible
            >
              <VisConfigSlider
                {...layer.visConfigSettings.elevationScale}
                {...visConfiguratorProps}
                label={false}
              />
              <ConfigGroupCollapsibleContent>
                <ChannelByValueSelector
                  channel={layer.visualChannels.height}
                  {...layerChannelConfigProps}
                />
                <VisConfigSwitch
                  {...layer.visConfigSettings.fixedHeight}
                  {...visConfiguratorProps}
                />
                <VisConfigSwitch {...visConfiguratorProps} {...layer.visConfigSettings.wireframe} />
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}

          {/* Radius */}
          {featureTypes.point ? (
            <LayerConfigGroup label={'layer.radius'} collapsible>
              {!layer.config.radiusField ? (
                <VisConfigSlider
                  {...layer.visConfigSettings.radius}
                  {...visConfiguratorProps}
                  label={false}
                  disabled={Boolean(layer.config.radiusField)}
                />
              ) : (
                <VisConfigSlider
                  {...layer.visConfigSettings.radiusRange}
                  {...visConfiguratorProps}
                  label={false}
                  disabled={!layer.config.radiusField}
                />
              )}
              <ConfigGroupCollapsibleContent>
                <ChannelByValueSelector
                  channel={layer.visualChannels.radius}
                  {...layerChannelConfigProps}
                />
              </ConfigGroupCollapsibleContent>
            </LayerConfigGroup>
          ) : null}

          {/* Interaction */}
          {'allowHover' in layer.visConfigSettings ? (
            <LayerConfigGroup label={'layer.interaction'} collapsible>
              <VisConfigSwitch {...layer.visConfigSettings.allowHover} {...visConfiguratorProps} />
            </LayerConfigGroup>
          ) : null}
        </StyledLayerVisualConfigurator>
      );
    }

    _render3DLayerConfig({layer, visConfiguratorProps}) {
      return (
        <Fragment>
          <LayerConfigGroup label={'layer.3DModel'} collapsible>
            <Input
              type="file"
              accept=".glb,.gltf"
              onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  const url = URL.createObjectURL(e.target.files[0]);
                  visConfiguratorProps.onChange({scenegraph: url});
                }
              }}
            />
          </LayerConfigGroup>
          <LayerConfigGroup label={'layer.3DModelOptions'} collapsible>
            <VisConfigSlider
              {...layer.visConfigSettings.sizeScale}
              {...visConfiguratorProps}
              disabled={false}
            />
            <VisConfigSlider
              {...layer.visConfigSettings.angleX}
              {...visConfiguratorProps}
              disabled={false}
            />
            <VisConfigSlider
              {...layer.visConfigSettings.angleY}
              {...visConfiguratorProps}
              disabled={false}
            />
            <VisConfigSlider
              {...layer.visConfigSettings.angleZ}
              {...visConfiguratorProps}
              disabled={false}
            />
          </LayerConfigGroup>
        </Fragment>
      );
    }

    _renderS2LayerConfig({
      layer,
      visConfiguratorProps,
      layerConfiguratorProps,
      layerChannelConfigProps
    }) {
      const {
        config: {visConfig}
      } = layer;

      return (
        <StyledLayerVisualConfigurator>
          {/* Color */}
          <LayerConfigGroup
            {...layer.visConfigSettings.filled}
            {...visConfiguratorProps}
            label="layer.fillColor"
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.color}
              {...layerChannelConfigProps}
            />
            {layer.config.colorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} />
            ) : (
              <LayerColorSelector {...layerConfiguratorProps} />
            )}
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Stroke */}
          <LayerConfigGroup
            {...layer.visConfigSettings.stroked}
            {...visConfiguratorProps}
            label="layer.strokeColor"
            collapsible
          >
            {layer.config.strokeColorField ? (
              <LayerColorRangeSelector {...visConfiguratorProps} property="strokeColorRange" />
            ) : (
              <LayerColorSelector
                {...visConfiguratorProps}
                selectedColor={layer.config.visConfig.strokeColor}
                property="strokeColor"
              />
            )}
            <ChannelByValueSelector
              channel={layer.visualChannels.strokeColor}
              {...layerChannelConfigProps}
            />
          </LayerConfigGroup>

          {/* Stroke Width */}
          <LayerConfigGroup {...visConfiguratorProps} label="layer.strokeWidth" collapsible>
            {layer.config.sizeField ? (
              <VisConfigSlider
                {...layer.visConfigSettings.sizeRange}
                {...visConfiguratorProps}
                label={false}
              />
            ) : (
              <VisConfigSlider
                {...layer.visConfigSettings.thickness}
                {...visConfiguratorProps}
                label={false}
              />
            )}
            <ConfigGroupCollapsibleContent>
              <ChannelByValueSelector
                channel={layer.visualChannels.size}
                {...layerChannelConfigProps}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>

          {/* Elevation */}
          <LayerConfigGroup
            {...visConfiguratorProps}
            {...layer.visConfigSettings.enable3d}
            disabled={!visConfig.filled}
            collapsible
          >
            <ChannelByValueSelector
              channel={layer.visualChannels.height}
              {...layerChannelConfigProps}
            />
            <VisConfigSlider
              {...layer.visConfigSettings.elevationScale}
              {...visConfiguratorProps}
              label={'layerVisConfigs.heightMultiplier'}
            />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider
                {...layer.visConfigSettings.heightRange}
                {...visConfiguratorProps}
                label="layerVisConfigs.heightRange"
              />
              <VisConfigSwitch {...layer.visConfigSettings.fixedHeight} {...visConfiguratorProps} />
              <VisConfigSwitch {...visConfiguratorProps} {...layer.visConfigSettings.wireframe} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    _renderTile3dLayerConfig({layer, visConfiguratorProps, layerConfiguratorProps}) {
      return (
        <StyledLayerVisualConfigurator>
          <LayerConfigGroup label={'layer.appearance'}>
            <LayerColorSelector {...layerConfiguratorProps} />
            <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            <VisConfigSlider {...layer.visConfigSettings.pointSize} {...visConfiguratorProps} />
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    _renderWmsLayerConfig({
      layer,
      visConfiguratorProps,
      layerChannelConfigProps,
      layerConfiguratorProps
    }) {
      return (
        <StyledLayerVisualConfigurator>
          <LayerConfigGroup label={'layer.service'}>
            <PanelLabel>
              <FormattedMessage id={'layer.layer'} />
            </PanelLabel>
            <ItemSelector
              selectedItems={layer.config.visConfig.wmsLayer}
              options={layerChannelConfigProps.dataset.metadata.layers}
              displayOption="title"
              getOptionValue="name"
              multiSelect={false}
              searchable={false}
              onChange={value => {
                if (!value) {
                  return;
                }
                const selectedLayer = layerChannelConfigProps.dataset.metadata.layers.find(
                  l => l.name === value
                );
                if (!selectedLayer) {
                  return;
                }

                layerConfiguratorProps.onChange({
                  visConfig: {
                    ...layer.config.visConfig,
                    wmsLayer: selectedLayer
                  }
                });
              }}
            />
          </LayerConfigGroup>
          <LayerConfigGroup label={'layer.appearance'}>
            <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            <VisConfigSwitch
              label={'layerVisConfigs.transparentBackground'}
              {...layer.visConfigSettings.transparent}
              {...visConfiguratorProps}
              property="transparent"
            />
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    _renderFlowLayerConfig({layer, visConfiguratorProps}) {
      const {visConfig} = layer.config;
      const renderingModeOptions = (
        layer.visConfigSettings.flowLinesRenderingMode?.options || []
      ).map(mode => ({
        id: mode,
        label: FLOW_RENDERING_MODE_LABELS[mode] || mode
      }));
      const selectedRenderingMode = renderingModeOptions.find(
        ({id}) => id === visConfig.flowLinesRenderingMode
      );

      return (
        <StyledLayerVisualConfigurator>
          <LayerConfigGroup label={'layer.color'} collapsible>
            <LayerColorRangeSelector {...visConfiguratorProps} property="colorRange" />
            <VisConfigSwitch
              {...layer.visConfigSettings.darkBaseMapEnabled}
              {...visConfiguratorProps}
            />
            <ConfigGroupCollapsibleContent>
              <VisConfigSlider {...layer.visConfigSettings.opacity} {...visConfiguratorProps} />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>
          <LayerConfigGroup
            {...visConfiguratorProps}
            label={'layerVisConfigs.flow.fade'}
            collapsible={false}
            property="flowFadeEnabled"
          >
            <VisConfigSlider
              {...layer.visConfigSettings.flowFadeAmount}
              {...visConfiguratorProps}
              disabled={!layer.config.visConfig.flowFadeEnabled}
              label={false}
            />
          </LayerConfigGroup>
          <LayerConfigGroup label={'layerVisConfigs.flow.display'} collapsible>
            <SidePanelSection>
              <PanelLabel>
                <FormattedMessage id={'layerVisConfigs.flow.renderingMode'} />
              </PanelLabel>
              <ItemSelector
                selectedItems={selectedRenderingMode}
                options={renderingModeOptions}
                displayOption="label"
                getOptionValue="id"
                multiSelect={false}
                searchable={false}
                onChange={value => visConfiguratorProps.onChange({flowLinesRenderingMode: value})}
              />
            </SidePanelSection>
            <VisConfigSlider
              {...layer.visConfigSettings.flowLineThicknessScale}
              {...visConfiguratorProps}
            />
            {visConfig.flowLinesRenderingMode === 'curved' ? (
              <VisConfigSlider
                {...layer.visConfigSettings.flowLineCurviness}
                {...visConfiguratorProps}
              />
            ) : null}
            <VisConfigSwitch
              {...layer.visConfigSettings.flowClusteringEnabled}
              {...visConfiguratorProps}
            />
            <ConfigGroupCollapsibleContent>
              <VisConfigSwitch
                {...layer.visConfigSettings.flowLocationTotalsEnabled}
                {...visConfiguratorProps}
              />
              <VisConfigSwitch
                {...layer.visConfigSettings.flowAdaptiveScalesEnabled}
                {...visConfiguratorProps}
              />
              <VisConfigSlider
                {...layer.visConfigSettings.maxTopFlowsDisplayNum}
                {...visConfiguratorProps}
                label={'layerVisConfigs.flow.maxTopFlowsDisplayNum'}
              />
            </ConfigGroupCollapsibleContent>
          </LayerConfigGroup>
        </StyledLayerVisualConfigurator>
      );
    }

    handleSelectColumnMode = (key: string) => {
      const {updateLayerConfig} = this.props;
      updateLayerConfig({columnMode: key});
    };

    render() {
      const {
        layer,
        datasets,
        openModal,
        updateLayerConfig,
        layerTypeOptions,
        updateLayerType,
        disableTypeSelect = false
      } = this.props;
      const {fields = [], fieldPairs = undefined} = layer.config.dataId
        ? datasets[layer.config.dataId]
        : {};
      const {config} = layer;

      const visConfiguratorProps = getVisConfiguratorProps(this.props);
      const layerConfiguratorProps = getLayerConfiguratorProps(this.props);
      const layerChannelConfigProps = getLayerChannelConfigProps(this.props);
      const dataset = getLayerDataset(datasets, layer);
      const renderTemplate = layer.type && `_render${capitalizeFirstLetter(layer.type)}LayerConfig`;

      // show only datasets that can be used by the layer
      const sourceDataSelectorOptions = Object.keys(datasets).reduce(
        (acc, id) => (matchDatasetType(datasets[id], layer) ? {...acc, [id]: datasets[id]} : acc),
        {}
      );

      return (
        <StyledLayerConfigurator>
          {layer.layerInfoModal && !layer.supportedColumnModes ? (
            // TODO figure out handler type. String or return type of layer.layerInfoModal ?
            <HowToButton onClick={() => openModal(layer.layerInfoModal as any)} />
          ) : null}
          <LayerConfigGroup label={'layer.basic'} collapsible expanded={!layer.hasAllColumns()}>
            <LayerTypeSelector
              selected={layer.type}
              disabled={disableTypeSelect}
              options={layerTypeOptions}
              // @ts-ignore
              onSelect={updateLayerType}
            />
            <ConfigGroupCollapsibleContent>
              <SourceDataSelector
                datasets={sourceDataSelectorOptions}
                id={layer.id}
                dataId={config.dataId}
                // @ts-ignore
                onSelect={(value: string) => updateLayerConfig({dataId: value})}
              />
              <LayerColumnModeConfig
                layer={layer}
                supportedColumnModes={layer.supportedColumnModes}
                id={layer.id}
                layerConfig={layer.config}
                // TODO figure out handler type. String or return type of layer.layerInfoModal ?
                openModal={openModal as any}
                updateLayerConfig={updateLayerConfig}
                updateLayerType={updateLayerType}
                fields={fields}
                fieldPairs={fieldPairs}
              />
            </ConfigGroupCollapsibleContent>
            {layer.errorMessage ? <LayerErrorMessage errorMessage={layer.errorMessage} /> : null}
          </LayerConfigGroup>
          {renderTemplate &&
            this[renderTemplate] &&
            this[renderTemplate]({
              layer,
              dataset,
              visConfiguratorProps,
              layerChannelConfigProps,
              layerConfiguratorProps
            })}
        </StyledLayerConfigurator>
      );
    }
  }

  return LayerConfigurator;
}

export const AggregationTypeSelector = ({channel, layer, onChange}: AggregationSelectorProps) => {
  const {field, aggregation, key} = channel;
  const selectedField = layer.config[field];
  const {visConfig} = layer.config;

  // aggregation should only be selectable when field is selected
  const layerAggregationTypes = layer.getAggregationOptions(key);

  const aggregationOptions = AGGREGATION_TYPE_OPTIONS.filter(({id}) =>
    layerAggregationTypes.includes(id)
  );

  const selectedAggregation = aggregation
    ? aggregationOptions.find(({id}) => id === visConfig[aggregation])
    : [];

  return (
    <SidePanelSection>
      <PanelLabel>
        <FormattedMessage
          id={'layer.aggregateBy'}
          values={{
            field: selectedField.displayName
          }}
        />
      </PanelLabel>
      <ItemSelector
        selectedItems={selectedAggregation}
        options={aggregationOptions}
        displayOption="label"
        getOptionValue="id"
        multiSelect={false}
        searchable={false}
        onChange={value =>
          onChange(
            {
              visConfig: {
                ...layer.config.visConfig,
                [aggregation as string]: value
              }
            },
            channel.key
          )
        }
      />
    </SidePanelSection>
  );
};
/* eslint-enable max-params */
