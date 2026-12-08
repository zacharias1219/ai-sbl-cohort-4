# Run a command with a minimal environment so sandbox-injected GIT_CONFIG_* settings don't leak into labs
exec env -i HOME=/home/claude/labhome PATH=/usr/local/bin:/usr/bin:/bin TERM=dumb LANG=C.UTF-8 "$@"
