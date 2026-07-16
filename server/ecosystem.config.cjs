module.exports = {
  apps: [{
    name: "xevos-backend",
    script: "./server.js",
    watch: false,
    env: {
      NODE_ENV: "development",
    },
    env_production: {
      NODE_ENV: "production",
    },
    instances: 1,
    exec_mode: "fork",
    max_memory_restart: '1G',
    autorestart: true,
    exp_backoff_restart_delay: 100
  }]
}
