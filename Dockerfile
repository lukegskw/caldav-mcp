FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS builder

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN npm install -g corepack && corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.build.json ./
COPY src ./src

RUN pnpm install --frozen-lockfile
RUN pnpm build
RUN pnpm prune --prod

FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c

ENV NODE_ENV=production

LABEL io.modelcontextprotocol.server.name="io.github.lukegskw/caldav-mcp"

RUN groupadd --gid 10001 caldav \
    && useradd --create-home --uid 10001 --gid 10001 caldav
WORKDIR /app

COPY --from=builder --chown=caldav:caldav /app/node_modules ./node_modules
COPY --from=builder --chown=caldav:caldav /app/dist ./dist
COPY --from=builder --chown=caldav:caldav /app/package.json ./package.json

USER caldav
EXPOSE 8100

HEALTHCHECK --interval=30s --timeout=3s --retries=3 --start-period=10s \
  CMD ["node", "-e", "const net=require('node:net');const socket=net.createConnection({host:'127.0.0.1',port:8100},()=>{socket.end();process.exit(0)});socket.setTimeout(2000,()=>{socket.destroy();process.exit(1)});socket.on('error',()=>process.exit(1))"]

ENTRYPOINT ["node", "dist/main.js"]
