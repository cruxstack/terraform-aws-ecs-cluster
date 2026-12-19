# ------------------------------------------------------------------- base ---

FROM node:26 AS base

RUN mkdir -p /opt/app
WORKDIR /opt/app

ENV NODE_ENV=development

ADD package*.json /opt/
RUN npm ci

ADD ./ ./

# -------------------------------------------------------------------- test ---

FROM base AS test

RUN npm run typecheck

# -------------------------------------------------------------------- build ---

FROM test AS build

RUN npm run build

# ----------------------------------------------------------------- package ---

FROM alpine:latest AS package

COPY --from=build /opt/app/dist /opt/app/dist
COPY --from=build /opt/package-lock.json /opt/app/dist/

RUN apk add zip \
    && cd /opt/app/dist \
    && zip -r /tmp/package.zip .

