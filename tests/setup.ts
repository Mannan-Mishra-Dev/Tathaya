Object.assign(process.env, {
  NODE_ENV: "test",
  PROVIDER_MODE: "mock",
  JWT_SECRET: "test-jwt-secret-minimum-32-characters-long",
});

