import React from 'react';
import { Composition } from 'remotion';
import { Amazon } from './Amazon';
export const FPS = 60, DUR = 12;
export const Root: React.FC = () => (
  <Composition id="Amazon" component={Amazon} width={1080} height={1920} fps={FPS} durationInFrames={FPS * DUR} />
);
