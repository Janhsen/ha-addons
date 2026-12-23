# The upstream version is pinned on purpose. The update workflow changes this line.
FROM ghcr.io/rmyndharis/openwa:0.40.0

COPY bridge /opt/ha-bridge

EXPOSE 8098 8099

# The upstream entrypoint fixes the ownership of /app/data and then drops to the user openwa.
CMD ["node", "/opt/ha-bridge/main.mjs"]
