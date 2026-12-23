# Libraries of the bridge, installed exactly as locked.
FROM node:22-bookworm-slim AS deps
WORKDIR /opt/ha-bridge
COPY bridge/package.json bridge/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

# The upstream version is pinned on purpose. The update workflow changes this line.
FROM ghcr.io/rmyndharis/openwa:0.40.0

COPY bridge /opt/ha-bridge
COPY --from=deps /opt/ha-bridge/node_modules /opt/ha-bridge/node_modules

EXPOSE 8098 8099

# The upstream entrypoint fixes the ownership of /app/data and then drops to the user openwa.
CMD ["node", "/opt/ha-bridge/main.mjs"]
