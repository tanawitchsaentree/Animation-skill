import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('png');
Config.setChromiumOpenGlRenderer('angle');
Config.setOverwriteOutput(true);
Config.setDelayRenderTimeoutInMilliseconds(180000);
