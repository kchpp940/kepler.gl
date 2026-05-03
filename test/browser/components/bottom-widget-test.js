// SPDX-License-Identifier: MIT
// Copyright contributors to the kepler.gl project

import React from 'react';
import test from 'tape';
import {IntlWrapper, mountWithTheme} from 'test/helpers/component-utils';
import {
  BottomWidgetFactory,
  TimeWidgetFactory,
  AnimationControlFactory,
  appInjector
} from '@kepler.gl/components';
import {VisStateActions} from '@kepler.gl/actions';

const BottomWidget = appInjector.get(BottomWidgetFactory);
const TimeWidget = appInjector.get(TimeWidgetFactory);
const AnimationControl = appInjector.get(AnimationControlFactory);

// mock state
import {InitialState} from 'test/helpers/mock-state';

// default props from initial state
const defaultProps = {
  datasets: InitialState.visState.datasets,
  filters: InitialState.visState.filters,
  layers: InitialState.visState.layers,
  animationConfig: InitialState.visState.animationConfig,
  uiState: InitialState.uiState,
  containerW: 900,
  sidePanelWidth: 300,
  visStateActions: VisStateActions
};

test('Components -> BottomWidget.mount -> initial state', t => {
  let wrapper;
  t.doesNotThrow(() => {
    wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...defaultProps} />
      </IntlWrapper>
    );
  }, 'BottomWidget should not fail without props');

  t.equal(wrapper.find(TimeWidget).length, 0, 'should not render');
  t.equal(wrapper.find(AnimationControl).length, 0, 'should not render');

  t.end();
});

test('Components -> BottomWidget -> AnimationControl display conditions', t => {
  const animatableLayerConfig = {
    animation: {
      enabled: true,
      domain: [1000, 2000]
    },
    isVisible: true
  };

  const validAnimationConfig = {
    domain: [1000, 2000],
    currentTime: 1500,
    speed: 1,
    isAnimating: false,
    timeSteps: null,
    timeFormat: null,
    timezone: null,
    defaultTimeFormat: null,
    hideControl: false,
    duration: null
  };

  t.test('-> should NOT show AnimationControl when no animatable layers', t1 => {
    const props = {
      ...defaultProps,
      layers: [],
      animationConfig: validAnimationConfig
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> should NOT show AnimationControl when layers have animation.enabled=false', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          config: {
            animation: {
              enabled: false,
              domain: [1000, 2000]
            },
            isVisible: true
          }
        }
      ],
      animationConfig: validAnimationConfig
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> should NOT show AnimationControl when layers have isVisible=false', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          config: {
            animation: {
              enabled: true,
              domain: [1000, 2000]
            },
            isVisible: false
          }
        }
      ],
      animationConfig: validAnimationConfig
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> should NOT show AnimationControl when animationConfig.domain is null', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: {
        ...validAnimationConfig,
        domain: null
      }
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> should NOT show AnimationControl when animationConfig.currentTime is null', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: {
        ...validAnimationConfig,
        currentTime: null
      }
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> 关键契约：should NOT show AnimationControl when animationConfig.currentTime is NaN', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: {
        ...validAnimationConfig,
        currentTime: NaN
      }
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl when currentTime is NaN');
    t1.end();
  });

  t.test('-> 关键契约：should NOT show AnimationControl when animationConfig.domain contains NaN', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: {
        ...validAnimationConfig,
        domain: [NaN, 2000]
      }
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl when domain contains NaN');
    t1.end();
  });

  t.test('-> should NOT show AnimationControl when animationConfig.hideControl is true', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: {
        ...validAnimationConfig,
        hideControl: true
      }
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 0, 'should not render AnimationControl');
    t1.end();
  });

  t.test('-> SHOULD show AnimationControl when all conditions are met', t1 => {
    const props = {
      ...defaultProps,
      layers: [
        {
          id: 'trip-1',
          config: animatableLayerConfig
        }
      ],
      animationConfig: validAnimationConfig
    };

    const wrapper = mountWithTheme(
      <IntlWrapper>
        <BottomWidget {...props} />
      </IntlWrapper>
    );

    t1.equal(wrapper.find(AnimationControl).length, 1, 'should render AnimationControl');
    t1.end();
  });

  t.end();
});
