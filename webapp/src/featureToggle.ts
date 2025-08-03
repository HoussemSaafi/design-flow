type FeatureTogglesProps = Record<string, Record<string, boolean>>;

const featureToggles: FeatureTogglesProps = {
  production: {
    agentsPage: false
  },
  development: {
    agentsPage: true
  }
};

const featureToggle = featureToggles[process.env.NODE_ENV];

export default featureToggle;
